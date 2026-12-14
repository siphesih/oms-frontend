import { Link, useLocation, useParams } from 'react-router-dom';
import { ApiError } from '../api/client';
import { deliveryApi } from '../api/deliveryApi';
import { orderApi } from '../api/orderApi';
import { ORDER_STATUSES } from '../api/types';
import type { Delivery, Order } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { IconChevronLeft, IconMail, IconMapPin, IconPhone, IconRefresh, IconTruck } from '../components/Icons';
import { ProductThumb } from '../components/ProductThumb';
import { StatusBadge } from '../components/StatusBadge';
import { ErrorState, LoadingState, SuccessBanner, errorText } from '../components/States';
import { formatDate, formatDateTime, formatMoney, initials, statusLabel } from '../utils/format';
import { parseId } from '../utils/params';
import { useApi } from '../utils/useApi';
import type { OrderPlacedState } from './CheckoutPage';
import type { DeliveryCreatedState } from './DeliveryFormPage';
import styles from './OrderDetailPage.module.css';
import ui from '../styles/ui.module.css';

export function OrderDetailPage() {
  const orderId = parseId(useParams().orderId);
  const location = useLocation();
  const flash = (location.state ?? {}) as OrderPlacedState & DeliveryCreatedState;

  const orderState = useApi((signal) => {
    if (orderId === null) return Promise.reject(new ApiError(404, 'Order not found.'));
    return orderApi.get(orderId, signal);
  }, [orderId]);
  const order = orderState.data;

  // Only orders placed with delivery can have one; a 404 means none has been added yet
  const deliveryNeeded = order?.deliveryNeeded ?? false;
  const deliveryState = useApi<Delivery | null>(
    async (signal) => {
      if (!deliveryNeeded || orderId === null) return null;
      try {
        return await deliveryApi.getByOrderId(orderId, signal);
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) return null;
        throw err;
      }
    },
    [orderId, deliveryNeeded],
  );

  const backLink = (
    <Link to="/orders" className={ui.backLink}>
      <IconChevronLeft size={16} /> My Orders
    </Link>
  );

  if (orderState.loading && !order) {
    return (
      <div className={ui.page}>
        <div>{backLink}</div>
        <div className={ui.card}>
          <LoadingState label="Loading the order…" />
        </div>
      </div>
    );
  }

  if (orderState.error || !order) {
    const err = orderState.error;
    // 403 "You do not have access to this order." / 404 "Order not found." straight from the Order Service
    const forbidden = err instanceof ApiError && err.status === 403;
    const notFound = err instanceof ApiError && err.status === 404;
    return (
      <div className={ui.page}>
        <div>{backLink}</div>
        <div className={ui.card}>
          {forbidden ? (
            <ErrorState error={err} title="This isn't your order" />
          ) : notFound ? (
            <ErrorState error={err} title="Order not found" />
          ) : (
            <ErrorState error={err} title="Couldn't load this order" onRetry={orderState.reload} />
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={ui.page}>
      <div className={ui.pageHeader}>
        <div>
          {backLink}
          <div className={styles.titleRow}>
            <h1 className={ui.pageTitle}>Order #{order.orderId}</h1>
            <StatusBadge status={order.status} />
          </div>
          <p className={ui.pageSubtitle}>Placed {formatDateTime(order.orderDate)}</p>
        </div>
        <button type="button" className={ui.btn} onClick={() => { orderState.reload(); deliveryState.reload(); }}>
          <IconRefresh size={16} /> Refresh
        </button>
      </div>

      {flash.deliveryMessage && <SuccessBanner>{flash.deliveryMessage}. We'll deliver to the address below.</SuccessBanner>}
      {flash.placedMessage && !flash.deliveryMessage && <SuccessBanner>{flash.placedMessage}</SuccessBanner>}

      <div className={styles.layout}>
        <div className={styles.mainCol}>
          <ItemsCard order={order} />
          <section className={`${ui.card} ${styles.summary}`}>
            <h2 className={ui.cardTitle}>Order Summary</h2>
            <div className={styles.totalRow}>
              <span>Total</span>
              <strong>{formatMoney(order.totalAmount)}</strong>
            </div>
          </section>
        </div>

        <div className={styles.sideCol}>
          <CustomerCard order={order} />
          <DeliveryCard
            order={order}
            delivery={deliveryState.data}
            loading={deliveryState.loading}
            error={deliveryState.error}
            onRetry={deliveryState.reload}
          />
          <HistoryCard order={order} delivery={deliveryState.data} />
        </div>
      </div>
    </div>
  );
}

function ItemsCard({ order }: { order: Order }) {
  return (
    <section className={ui.cardFlush}>
      <div className={ui.cardHeader}>
        <h2 className={ui.cardTitle}>Items</h2>
        <span className={ui.muted + ' ' + ui.small}>
          {order.items.length} {order.items.length === 1 ? 'product' : 'products'}
        </span>
      </div>
      {/* Four columns on wide screens; on phones qty and unit price move under the name */}
      <div className={styles.items} role="table" aria-label="Items in this order">
        <div className={styles.itemsHead} role="row">
          <span role="columnheader">Product</span>
          <span role="columnheader" className={styles.right}>Qty</span>
          <span role="columnheader" className={styles.right}>Unit price</span>
          <span role="columnheader" className={styles.right}>Line total</span>
        </div>
        {order.items.map((item) => (
          <div key={item.orderItemId} className={styles.item} role="row">
            <div className={styles.product} role="cell">
              <ProductThumb size="sm" />
              <div>
                <div className={styles.productName}>{item.itemName}</div>
                <div className={ui.small + ' ' + ui.muted}>Item #{item.itemId}</div>
              </div>
            </div>
            <span className={`${styles.qty} ${styles.right}`} role="cell">
              {item.quantity}
            </span>
            <span className={`${styles.unit} ${styles.right}`} role="cell">
              <span className={styles.qtyInline}>{item.quantity} × </span>
              {formatMoney(item.unitPriceAtPurchase)}
              <span className={styles.atPurchase}> at purchase</span>
            </span>
            <strong className={`${styles.lineTotal} ${styles.right}`} role="cell">
              {formatMoney(item.subtotal)}
            </strong>
          </div>
        ))}
      </div>
    </section>
  );
}

// The Order Service only returns the customerId. Name and email come from the logged-in session,
// which is always this order's owner (the service refuses anyone else's order with a 403).
function CustomerCard({ order }: { order: Order }) {
  const { user } = useAuth();
  const isOwner = user?.customerId === order.customerId;
  const name = isOwner ? (user?.firstName ?? user?.email ?? '') : `Customer ${order.customerId}`;

  return (
    <section className={ui.card}>
      <div className={ui.cardHeader}>
        <h2 className={ui.cardTitle}>Customer</h2>
      </div>
      <div className={styles.customer}>
        <span className={styles.avatar}>{initials(name || '?')}</span>
        <div>
          <div className={styles.customerName}>{name}</div>
          <div className={ui.small + ' ' + ui.muted}>Customer ID {order.customerId}</div>
        </div>
      </div>
      {isOwner && user && (
        <ul className={styles.contactList}>
          <li>
            <IconMail size={16} /> {user.email}
          </li>
        </ul>
      )}
    </section>
  );
}

interface DeliveryCardProps {
  order: Order;
  delivery: Delivery | null;
  loading: boolean;
  error: unknown;
  onRetry(): void;
}

function DeliveryCard({ order, delivery, loading, error, onRetry }: DeliveryCardProps) {
  let body;
  if (!order.deliveryNeeded) {
    body = <p className={ui.muted}>This order was placed without delivery.</p>;
  } else if (loading && !delivery) {
    body = <p className={ui.muted}>Loading delivery details…</p>;
  } else if (error) {
    body = (
      <div className={styles.inlineError}>
        <p>{errorText(error)}</p>
        <button type="button" className={`${ui.btn} ${ui.btnSm}`} onClick={onRetry}>
          Try again
        </button>
      </div>
    );
  } else if (!delivery) {
    body = (
      <div className={styles.noDelivery}>
        <p className={ui.muted}>No delivery address has been added yet.</p>
        <Link to={`/orders/${order.orderId}/delivery`} className={`${ui.btnPrimary} ${ui.btnSm}`}>
          Add delivery details
        </Link>
      </div>
    );
  } else {
    body = (
      <>
        <div className={styles.address}>
          <span className={styles.addressIcon}>
            <IconMapPin size={18} />
          </span>
          <address>
            <strong>{delivery.recipientName}</strong>
            <br />
            {delivery.addressLine}
            <br />
            {delivery.city}, {delivery.postalCode}
          </address>
        </div>
        <ul className={styles.contactList}>
          <li>
            <IconPhone size={16} /> {delivery.contactNumber}
          </li>
        </ul>
        <dl className={`${ui.dl} ${styles.deliveryMeta}`}>
          <dt>Delivery status</dt>
          <dd>
            <StatusBadge status={delivery.status} />
          </dd>
          {delivery.scheduledDate && (
            <>
              <dt>Scheduled</dt>
              <dd>{formatDate(delivery.scheduledDate)}</dd>
            </>
          )}
          {delivery.completedDate && (
            <>
              <dt>Delivered</dt>
              <dd>{formatDateTime(delivery.completedDate)}</dd>
            </>
          )}
        </dl>
      </>
    );
  }

  return (
    <section className={ui.card}>
      <div className={ui.cardHeader}>
        <h2 className={ui.cardTitle}>Delivery Address</h2>
        <IconTruck size={18} className={ui.muted} />
      </div>
      {body}
    </section>
  );
}

// Steps follow the Order Service's OrderStatus enum. Only the PLACED step has a timestamp in the
// API (orderDate); nothing in the backend moves an order past PLACED today.
function HistoryCard({ order, delivery }: { order: Order; delivery: Delivery | null }) {
  const reached = ORDER_STATUSES.indexOf(order.status);
  const deliveryAhead = delivery && delivery.status !== 'PENDING' && order.status === 'PLACED';

  return (
    <section className={ui.card}>
      <div className={ui.cardHeader}>
        <h2 className={ui.cardTitle}>Order History</h2>
      </div>
      <ol className={styles.timeline}>
        {ORDER_STATUSES.map((status, index) => {
          const state = index < reached ? styles.done : index === reached ? styles.current : styles.upcoming;
          return (
            <li key={status} className={`${styles.step} ${state}`}>
              <span className={styles.dot} aria-hidden="true" />
              <div className={styles.stepText}>
                <span className={styles.stepLabel}>{statusLabel(status)}</span>
                <span className={ui.small + ' ' + ui.muted}>
                  {status === 'PLACED'
                    ? formatDateTime(order.orderDate)
                    : index <= reached
                      ? 'Reached'
                      : 'Not yet'}
                </span>
              </div>
            </li>
          );
        })}
      </ol>
      {deliveryAhead && (
        <p className={styles.note}>
          The Delivery Service reports this delivery as <strong>{statusLabel(delivery.status).toLowerCase()}</strong>. The
          order's own status isn't updated from deliveries yet.
        </p>
      )}
    </section>
  );
}
