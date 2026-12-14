import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { orderApi } from '../api/orderApi';
import type { Order } from '../api/types';
import { IconBox, IconReceipt, IconRefresh } from '../components/Icons';
import { ListRow } from '../components/ListRow';
import { PillMenu } from '../components/PillMenu';
import type { PillOption } from '../components/PillMenu';
import { StatusBadge } from '../components/StatusBadge';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { formatDateTime, formatMoney, parseServerDate } from '../utils/format';
import { useApi } from '../utils/useApi';
import styles from './OrdersPage.module.css';
import ui from '../styles/ui.module.css';

// Every order is PLACED today (nothing moves it on), so filtering by status would do nothing.
// What does vary is whether the order was placed with delivery, its date and its total.
type Kind = 'all' | 'delivery' | 'collection';
type Sort = 'newest' | 'oldest' | 'total';

const KINDS: PillOption<Kind>[] = [
  { value: 'all', label: 'All orders' },
  { value: 'delivery', label: 'With delivery' },
  { value: 'collection', label: 'Without delivery' },
];

const SORTS: PillOption<Sort>[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'total', label: 'Highest total' },
];

const time = (o: Order) => parseServerDate(o.orderDate)?.getTime() ?? 0;

export function OrdersPage() {
  const { data: orders, error, loading, reload } = useApi((signal) => orderApi.listMine(signal), []);
  const [kind, setKind] = useState<Kind>('all');
  const [sort, setSort] = useState<Sort>('newest');

  const visible = useMemo(() => {
    const list = (orders ?? []).filter(
      (o) => kind === 'all' || (kind === 'delivery' ? o.deliveryNeeded : !o.deliveryNeeded),
    );
    return list.sort((a, b) => {
      if (sort === 'oldest') return time(a) - time(b) || a.orderId - b.orderId;
      if (sort === 'total') return b.totalAmount - a.totalAmount || b.orderId - a.orderId;
      return time(b) - time(a) || b.orderId - a.orderId;
    });
  }, [orders, kind, sort]);

  const hasOrders = Boolean(orders && orders.length > 0);

  return (
    <div className={ui.page}>
      <div className={ui.pageHeader}>
        <div>
          <h1 className={ui.pageTitle}>My Orders</h1>
          {orders && (
            <p className={ui.pageSubtitle}>
              {kind === 'all' ? orders.length : `${visible.length} of ${orders.length}`} {orders.length === 1 ? 'order' : 'orders'}
            </p>
          )}
        </div>
        <button type="button" className={ui.btnGhost} onClick={reload} disabled={loading}>
          <IconRefresh size={16} /> Refresh
        </button>
      </div>

      {hasOrders && (
        <div className={ui.pillRow}>
          <PillMenu<Kind> label="Filter" icon="sliders" options={KINDS} value={kind} onChange={setKind} active={kind !== 'all'} />
          <PillMenu<Sort> label="Sort" icon="caret" options={SORTS} value={sort} onChange={setSort} active={sort !== 'newest'} />
        </div>
      )}

      {loading && !orders ? (
        <LoadingState label="Loading your orders…" />
      ) : error ? (
        <div className={ui.card}>
          <ErrorState error={error} title="Couldn't load your orders" onRetry={reload} />
        </div>
      ) : !hasOrders ? (
        <EmptyState
          icon={<IconReceipt size={26} />}
          title="No orders yet"
          action={
            <Link to="/inventory" className={ui.btnPrimary}>
              Go to the shop
            </Link>
          }
        >
          Orders you place will show up here.
        </EmptyState>
      ) : visible.length === 0 ? (
        <EmptyState icon={<IconReceipt size={26} />} title="No orders match this filter" />
      ) : (
        <div className={styles.list}>
          {visible.map((order) => {
            const itemCount = order.items.reduce((sum, i) => sum + i.quantity, 0);
            return (
              <ListRow
                key={order.orderId}
                to={`/orders/${order.orderId}`}
                icon={<IconBox size={26} />}
                title={
                  <span className={styles.titleLine}>
                    Order #{order.orderId} <StatusBadge status={order.status} />
                  </span>
                }
                subtitle={`${formatDateTime(order.orderDate)} · ${itemCount} ${itemCount === 1 ? 'item' : 'items'} · ${order.deliveryNeeded ? 'Delivery' : 'No delivery'}`}
                trailing={<strong className={styles.total}>{formatMoney(order.totalAmount)}</strong>}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
