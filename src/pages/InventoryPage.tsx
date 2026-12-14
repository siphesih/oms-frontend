import { useEffect, useMemo, useState } from 'react';
import { inventoryApi } from '../api/inventoryApi';
import type { InventoryItem } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { useCart } from '../cart/CartContext';
import { CartPanel } from '../components/CartPanel';
import { IconBox, IconCart, IconRefresh } from '../components/Icons';
import { ProductThumb } from '../components/ProductThumb';
import { QuantityStepper } from '../components/QuantityStepper';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { formatMoney } from '../utils/format';
import { useApi } from '../utils/useApi';
import styles from './InventoryPage.module.css';
import ui from '../styles/ui.module.css';

const LOW_STOCK = 5;

export function InventoryPage() {
  const { isAdmin } = useAuth();
  const cart = useCart();
  const { data: items, error, loading, reload } = useApi((signal) => inventoryApi.list(signal), []);
  const [query, setQuery] = useState('');

  // Keep the cart's stock/price copies in line with what the catalogue just returned
  const { syncWithInventory } = cart;
  useEffect(() => {
    if (items) syncWithInventory(items);
  }, [items, syncWithInventory]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const sorted = [...(items ?? [])].sort((a, b) => a.itemName.localeCompare(b.itemName));
    if (!q) return sorted;
    return sorted.filter((i) => i.itemName.toLowerCase().includes(q) || (i.description ?? '').toLowerCase().includes(q));
  }, [items, query]);

  return (
    <div className={ui.page}>
      <div className={ui.pageHeader}>
        <div>
          <h1 className={ui.pageTitle}>Catalogue</h1>
          <p className={ui.pageSubtitle}>
            {items ? `${items.length} ${items.length === 1 ? 'product' : 'products'} · live stock levels` : 'Products and live stock levels'}
          </p>
        </div>
        <div className={styles.toolbar}>
          <input
            type="search"
            className={`${ui.input} ${styles.search}`}
            placeholder="Search products"
            aria-label="Search products"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            disabled={!items || items.length === 0}
          />
          <button type="button" className={ui.btn} onClick={reload} disabled={loading}>
            <IconRefresh size={16} /> Refresh
          </button>
        </div>
      </div>

      <div className={styles.layout}>
        <section className={styles.catalogue} aria-label="Products">
          {loading && !items ? (
            <div className={ui.card}>
              <LoadingState label="Loading the catalogue…" />
            </div>
          ) : error ? (
            <div className={ui.card}>
              <ErrorState error={error} title="Couldn't load the catalogue" onRetry={reload} />
            </div>
          ) : items && items.length === 0 ? (
            <div className={ui.card}>
              <EmptyState icon={<IconBox size={26} />} title="No products yet">
                {isAdmin
                  ? 'The catalogue is empty. Items are added with POST /api/inventory (ADMIN); this app has no screen for that yet.'
                  : 'The catalogue is empty right now. Please check back later.'}
              </EmptyState>
            </div>
          ) : visible.length === 0 ? (
            <div className={ui.card}>
              <EmptyState icon={<IconBox size={26} />} title="No matches">
                Nothing matches “{query}”.
              </EmptyState>
            </div>
          ) : (
            <div className={styles.grid}>
              {visible.map((item) => (
                <ProductCard key={item.itemId} item={item} />
              ))}
            </div>
          )}
        </section>

        <CartPanel />
      </div>
    </div>
  );
}

function ProductCard({ item }: { item: InventoryItem }) {
  const cart = useCart();
  const inCart = cart.quantityOf(item.itemId);
  const outOfStock = item.stockQuantity <= 0;

  let stockClass = styles.inStock;
  let stockText = `${item.stockQuantity} in stock`;
  if (outOfStock) {
    stockClass = styles.noStock;
    stockText = 'Out of stock';
  } else if (item.stockQuantity <= LOW_STOCK) {
    stockClass = styles.lowStock;
    stockText = `Only ${item.stockQuantity} left`;
  }

  return (
    <article className={`${ui.card} ${styles.product}`}>
      <ProductThumb size="lg" />
      <div className={styles.productBody}>
        <h3 className={styles.productName}>{item.itemName}</h3>
        {item.description && <p className={styles.description}>{item.description}</p>}
      </div>
      <div className={styles.productMeta}>
        <span className={styles.price}>{formatMoney(item.price)}</span>
        <span className={`${styles.stock} ${stockClass}`}>{stockText}</span>
      </div>
      {inCart > 0 ? (
        <div className={styles.inCartRow}>
          <span className={ui.small + ' ' + ui.muted}>In cart</span>
          <QuantityStepper
            value={inCart}
            max={item.stockQuantity}
            label={item.itemName}
            onChange={(q) => cart.setQuantity(item.itemId, q)}
          />
        </div>
      ) : (
        <button type="button" className={`${ui.btnSoft} ${ui.btnBlock}`} disabled={outOfStock} onClick={() => cart.add(item)}>
          <IconCart size={16} /> {outOfStock ? 'Unavailable' : 'Add to cart'}
        </button>
      )}
    </article>
  );
}
