import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { inventoryApi } from '../api/inventoryApi';
import { orderApi } from '../api/orderApi';
import { useCart } from '../cart/CartContext';
import { IconCart, IconTrash, IconTruck } from '../components/Icons';
import { ProductThumb } from '../components/ProductThumb';
import { QuantityStepper } from '../components/QuantityStepper';
import { EmptyState, ErrorBanner } from '../components/States';
import { formatMoney } from '../utils/format';
import styles from './CheckoutPage.module.css';
import ui from '../styles/ui.module.css';

export interface OrderPlacedState {
  placedMessage?: string;
}

export function CheckoutPage() {
  const cart = useCart();
  const navigate = useNavigate();
  const [deliveryNeeded, setDeliveryNeeded] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [stockRefreshed, setStockRefreshed] = useState(false);

  async function placeOrder() {
    setError(null);
    setStockRefreshed(false);
    setSubmitting(true);
    try {
      const order = await orderApi.create({
        deliveryNeeded,
        items: cart.lines.map((l) => ({ itemId: l.itemId, quantity: l.quantity })),
      });
      cart.clear();
      const state: OrderPlacedState = { placedMessage: order.message ?? 'Order placed successfully.' };
      // An order that needs delivery goes straight to the address form
      navigate(deliveryNeeded ? `/orders/${order.orderId}/delivery` : `/orders/${order.orderId}`, { replace: true, state });
    } catch (err) {
      setError(err);
      setSubmitting(false);
      // 409 "Not enough stock for: X" or "Stock changed while placing your order": pull fresh
      // stock so the steppers show what's actually available now
      if (err instanceof ApiError && err.status === 409) {
        try {
          cart.syncWithInventory(await inventoryApi.list());
          setStockRefreshed(true);
        } catch {
          // the original error is already on screen
        }
      }
    }
  }

  if (cart.lines.length === 0) {
    return (
      <div className={ui.page}>
        <h1 className={ui.pageTitle}>Cart</h1>
        <EmptyState
          icon={<IconCart size={26} />}
          title="Your cart is empty"
          action={
            <Link to="/inventory" className={ui.btnPrimary}>
              Go to the shop
            </Link>
          }
        >
          Add products to your cart before placing an order.
        </EmptyState>
      </div>
    );
  }

  return (
    <div className={ui.page}>
      <div>
        <h1 className={ui.pageTitle}>Cart</h1>
        <p className={ui.pageSubtitle}>
          {cart.count} {cart.count === 1 ? 'item' : 'items'}
        </p>
      </div>

      {error ? <ErrorBanner error={error} onDismiss={() => setError(null)} /> : null}
      {error && stockRefreshed ? (
        <p className={ui.small + ' ' + ui.muted}>Stock levels in your cart were refreshed. Adjust the quantities and try again.</p>
      ) : null}

      <div className={styles.layout}>
        <div className={styles.mainCol}>
          <ul className={styles.lines} aria-label="Items in your cart">
            {cart.lines.map((line) => (
              <li key={line.itemId} className={styles.line}>
                <ProductThumb size="md" />
                <div className={styles.lineMain}>
                  <span className={styles.lineName}>{line.itemName}</span>
                  <span className={ui.small + ' ' + ui.muted}>
                    {formatMoney(line.price)} each · {line.stockQuantity} available
                  </span>
                  <div className={styles.lineControls}>
                    <QuantityStepper
                      value={line.quantity}
                      max={line.stockQuantity}
                      label={line.itemName}
                      onChange={(q) => cart.setQuantity(line.itemId, q)}
                    />
                    <button
                      type="button"
                      className={styles.remove}
                      onClick={() => cart.remove(line.itemId)}
                      aria-label={`Remove ${line.itemName}`}
                    >
                      <IconTrash size={18} />
                    </button>
                  </div>
                </div>
                <strong className={styles.lineTotal}>{formatMoney(line.price * line.quantity)}</strong>
              </li>
            ))}
          </ul>

          <label className={styles.toggleRow}>
            <span className={styles.toggleIcon}>
              <IconTruck size={24} />
            </span>
            <span className={styles.toggleText}>
              <span className={styles.toggleTitle}>Deliver this order</span>
              <span className={ui.small + ' ' + ui.muted}>
                {deliveryNeeded
                  ? "You'll enter the recipient and address on the next step."
                  : 'Off: the order is placed without a delivery address.'}
              </span>
            </span>
            <input
              type="checkbox"
              role="switch"
              className={styles.switch}
              checked={deliveryNeeded}
              onChange={(e) => setDeliveryNeeded(e.target.checked)}
            />
          </label>
        </div>

        <aside className={styles.summary}>
          <h2 className={ui.cardTitle}>Order summary</h2>
          <div className={styles.totalRow}>
            <span>Total</span>
            <strong>{formatMoney(cart.total)}</strong>
          </div>
          <p className={ui.small + ' ' + ui.muted}>
            The final total uses the price of each item at the moment the order is placed.
          </p>
          <div className={styles.placeBar}>
            <button type="button" className={`${ui.btnPrimary} ${ui.btnBlock}`} onClick={placeOrder} disabled={submitting}>
              {submitting ? 'Placing order…' : deliveryNeeded ? 'Place order & add delivery' : 'Place order'}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
