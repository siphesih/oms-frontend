import { Link } from 'react-router-dom';
import { useCart } from '../cart/CartContext';
import { formatMoney } from '../utils/format';
import { IconCart, IconTrash } from './Icons';
import { ProductThumb } from './ProductThumb';
import { QuantityStepper } from './QuantityStepper';
import styles from './CartPanel.module.css';
import ui from '../styles/ui.module.css';

// The cart summary shown beside the catalogue
export function CartPanel() {
  const cart = useCart();

  return (
    <aside className={`${ui.card} ${styles.panel}`} aria-label="Cart">
      <div className={ui.cardHeader}>
        <h2 className={ui.cardTitle}>Your cart</h2>
        <span className={ui.muted}>
          {cart.count} {cart.count === 1 ? 'item' : 'items'}
        </span>
      </div>

      {cart.lines.length === 0 ? (
        <div className={styles.empty}>
          <IconCart size={26} />
          <p>Your cart is empty.</p>
          <p className={ui.small}>Add products from the catalogue to start an order.</p>
        </div>
      ) : (
        <>
          <ul className={styles.lines}>
            {cart.lines.map((line) => (
              <li key={line.itemId} className={styles.line}>
                <ProductThumb size="sm" />
                <div className={styles.lineMain}>
                  <span className={styles.lineName}>{line.itemName}</span>
                  <span className={ui.small + ' ' + ui.muted}>{formatMoney(line.price)} each</span>
                  <div className={styles.lineControls}>
                    <QuantityStepper
                      value={line.quantity}
                      max={line.stockQuantity}
                      label={line.itemName}
                      onChange={(q) => cart.setQuantity(line.itemId, q)}
                    />
                    <button
                      type="button"
                      className={ui.iconBtn + ' ' + styles.remove}
                      onClick={() => cart.remove(line.itemId)}
                      aria-label={`Remove ${line.itemName}`}
                    >
                      <IconTrash size={16} />
                    </button>
                  </div>
                </div>
                <span className={styles.lineTotal}>{formatMoney(line.price * line.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className={styles.total}>
            <span>Estimated total</span>
            <strong>{formatMoney(cart.total)}</strong>
          </div>
          <Link to="/checkout" className={`${ui.btnPrimary} ${ui.btnBlock}`}>
            Review &amp; place order
          </Link>
        </>
      )}
    </aside>
  );
}
