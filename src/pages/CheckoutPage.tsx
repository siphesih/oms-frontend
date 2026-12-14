import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { inventoryApi } from '../api/inventoryApi';
import { orderApi } from '../api/orderApi';
import { useCart } from '../cart/CartContext';
import { IconCart, IconChevronLeft, IconTrash, IconTruck } from '../components/Icons';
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

  const header = (
    <div className={ui.pageHeader}>
      <div>
        <Link to="/inventory" className={ui.backLink}>
          <IconChevronLeft size={16} /> Back to catalogue
        </Link>
        <h1 className={ui.pageTitle}>Place order</h1>
        <p className={ui.pageSubtitle}>Check your items and choose whether you need delivery.</p>
      </div>
    </div>
  );

  if (cart.lines.length === 0) {
    return (
      <div className={ui.page}>
        {header}
        <div className={ui.card}>
          <EmptyState
            icon={<IconCart size={26} />}
            title="Your cart is empty"
            action={
              <Link to="/inventory" className={ui.btnPrimary}>
                Browse the catalogue
              </Link>
            }
          >
            Add products to your cart before placing an order.
          </EmptyState>
        </div>
      </div>
    );
  }

  return (
    <div className={ui.page}>
      {header}

      {error ? (
        <ErrorBanner error={error} onDismiss={() => setError(null)} />
      ) : null}
      {error && stockRefreshed ? (
        <p className={ui.small + ' ' + ui.muted}>Stock levels in your cart were refreshed. Adjust the quantities and try again.</p>
      ) : null}

      <div className={styles.layout}>
        <div className={styles.mainCol}>
          <section className={ui.cardFlush}>
            <div className={ui.cardHeader}>
              <h2 className={ui.cardTitle}>Items</h2>
            </div>
            <div className={ui.tableWrap}>
              <table className={ui.table}>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Quantity</th>
                    <th className={ui.num}>Unit price</th>
                    <th className={ui.num}>Line total</th>
                    <th aria-label="Remove" />
                  </tr>
                </thead>
                <tbody>
                  {cart.lines.map((line) => (
                    <tr key={line.itemId}>
                      <td>
                        <div className={styles.product}>
                          <ProductThumb size="sm" />
                          <div>
                            <div className={styles.productName}>{line.itemName}</div>
                            <div className={ui.small + ' ' + ui.muted}>{line.stockQuantity} available</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <QuantityStepper
                          value={line.quantity}
                          max={line.stockQuantity}
                          label={line.itemName}
                          onChange={(q) => cart.setQuantity(line.itemId, q)}
                        />
                      </td>
                      <td className={ui.num}>{formatMoney(line.price)}</td>
                      <td className={ui.num}>
                        <strong>{formatMoney(line.price * line.quantity)}</strong>
                      </td>
                      <td>
                        <button
                          type="button"
                          className={ui.iconBtn}
                          onClick={() => cart.remove(line.itemId)}
                          aria-label={`Remove ${line.itemName}`}
                        >
                          <IconTrash size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className={ui.card}>
            <div className={ui.cardHeader}>
              <h2 className={ui.cardTitle}>Delivery</h2>
            </div>
            <label className={deliveryNeeded ? ui.checkboxChecked : ui.checkbox}>
              <input type="checkbox" checked={deliveryNeeded} onChange={(e) => setDeliveryNeeded(e.target.checked)} />
              <span>
                <strong className={styles.optionTitle}>
                  <IconTruck size={18} /> Deliver this order
                </strong>
                <span className={ui.small + ' ' + ui.muted}>
                  {deliveryNeeded
                    ? "You'll enter the recipient and address on the next step."
                    : 'No delivery: the order is placed without a delivery address.'}
                </span>
              </span>
            </label>
          </section>
        </div>

        <aside className={`${ui.card} ${styles.summary}`}>
          <h2 className={ui.cardTitle}>Order summary</h2>
          <div className={styles.totalRow}>
            <span>Total</span>
            <strong>{formatMoney(cart.total)}</strong>
          </div>
          <p className={ui.small + ' ' + ui.muted}>
            The final total uses the price of each item at the moment the order is placed.
          </p>
          <button type="button" className={`${ui.btnPrimary} ${ui.btnBlock}`} onClick={placeOrder} disabled={submitting}>
            {submitting ? 'Placing order…' : deliveryNeeded ? 'Place order & add delivery' : 'Place order'}
          </button>
        </aside>
      </div>
    </div>
  );
}
