import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { inventoryApi } from '../api/inventoryApi';
import type { InventoryItem } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { useCart } from '../cart/CartContext';
import { IconBox, IconCartPlus, IconRefresh, IconSearch } from '../components/Icons';
import { PillMenu } from '../components/PillMenu';
import type { PillOption } from '../components/PillMenu';
import { ProductThumb } from '../components/ProductThumb';
import { QuantityStepper } from '../components/QuantityStepper';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { formatMoney } from '../utils/format';
import { useApi } from '../utils/useApi';
import styles from './InventoryPage.module.css';
import ui from '../styles/ui.module.css';

const LOW_STOCK = 5;

// Products only carry name, description, price and stock, so those are the only things
// to filter and sort by (there is no category field to offer a Category pill for)
type Availability = 'all' | 'in' | 'low' | 'out';
type Sort = 'name' | 'price-asc' | 'price-desc';

const AVAILABILITY: PillOption<Availability>[] = [
  { value: 'all', label: 'All products' },
  { value: 'in', label: 'In stock' },
  { value: 'low', label: `Low stock (${LOW_STOCK} or fewer)` },
  { value: 'out', label: 'Out of stock' },
];

const SORTS: PillOption<Sort>[] = [
  { value: 'name', label: 'Name A to Z' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
];

function matchesAvailability(item: InventoryItem, a: Availability): boolean {
  switch (a) {
    case 'in':
      return item.stockQuantity > 0;
    case 'low':
      return item.stockQuantity > 0 && item.stockQuantity <= LOW_STOCK;
    case 'out':
      return item.stockQuantity <= 0;
    default:
      return true;
  }
}

export function InventoryPage() {
  const { isAdmin } = useAuth();
  const cart = useCart();
  const { data: items, error, loading, reload } = useApi((signal) => inventoryApi.list(signal), []);
  const [query, setQuery] = useState('');
  const [availability, setAvailability] = useState<Availability>('all');
  const [sort, setSort] = useState<Sort>('name');

  // Keep the cart's stock and price copies in line with what the catalogue just returned
  const { syncWithInventory } = cart;
  useEffect(() => {
    if (items) syncWithInventory(items);
  }, [items, syncWithInventory]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = (items ?? []).filter(
      (i) =>
        matchesAvailability(i, availability) &&
        (!q || i.itemName.toLowerCase().includes(q) || (i.description ?? '').toLowerCase().includes(q)),
    );
    return list.sort((a, b) => {
      if (sort === 'price-asc') return a.price - b.price || a.itemName.localeCompare(b.itemName);
      if (sort === 'price-desc') return b.price - a.price || a.itemName.localeCompare(b.itemName);
      return a.itemName.localeCompare(b.itemName);
    });
  }, [items, query, availability, sort]);

  const filtering = availability !== 'all' || query.trim() !== '';
  const hasItems = Boolean(items && items.length > 0);

  return (
    <div className={ui.page}>
      <div className={ui.pageHeader}>
        <h1 className={ui.pageTitle}>Shop</h1>
        <button type="button" className={ui.btnGhost} onClick={reload} disabled={loading} aria-label="Refresh">
          <IconRefresh size={16} /> Refresh
        </button>
      </div>

      {hasItems && (
        <div className={styles.toolbar}>
          <label className={styles.search}>
            <IconSearch size={18} />
            <input
              type="search"
              placeholder="Search products"
              aria-label="Search products"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <div className={ui.pillRow}>
            <PillMenu<Availability>
              label="Filter"
              icon="sliders"
              options={AVAILABILITY}
              value={availability}
              onChange={setAvailability}
              active={availability !== 'all'}
            />
            <PillMenu<Sort> label="Sort" icon="caret" options={SORTS} value={sort} onChange={setSort} active={sort !== 'name'} />
          </div>
        </div>
      )}

      {hasItems && (
        <div className={styles.countRow}>
          <span className={styles.countChip}>
            <strong>{visible.length}</strong> of {items!.length} items
          </span>
          {filtering && (
            <button
              type="button"
              className={styles.clear}
              onClick={() => {
                setQuery('');
                setAvailability('all');
              }}
            >
              Clear filters
            </button>
          )}
        </div>
      )}

      {loading && !items ? (
        <LoadingState label="Loading the shop…" />
      ) : error ? (
        <div className={ui.card}>
          <ErrorState error={error} title="Couldn't load the shop" onRetry={reload} />
        </div>
      ) : !hasItems ? (
        <div className={ui.card}>
          <EmptyState icon={<IconBox size={26} />} title="No products yet">
            {isAdmin
              ? 'The catalogue is empty. Items are added with POST /api/inventory (ADMIN); this app has no screen for that yet.'
              : 'The shop is empty right now. Please check back later.'}
          </EmptyState>
        </div>
      ) : visible.length === 0 ? (
        <EmptyState icon={<IconBox size={26} />} title="No matches">
          Nothing matches these filters.
        </EmptyState>
      ) : (
        <div className={styles.grid}>
          {visible.map((item) => (
            <ProductCard key={item.itemId} item={item} />
          ))}
        </div>
      )}

      {cart.count > 0 && (
        <div className={styles.cartBar} role="region" aria-label="Cart summary">
          <span>
            <strong>
              {cart.count} {cart.count === 1 ? 'item' : 'items'}
            </strong>{' '}
            · {formatMoney(cart.total)}
          </span>
          <Link to="/checkout" className={`${ui.btnPrimary} ${ui.btnSm}`}>
            View cart
          </Link>
        </div>
      )}
    </div>
  );
}

function ProductCard({ item }: { item: InventoryItem }) {
  const cart = useCart();
  const inCart = cart.quantityOf(item.itemId);
  const soldOut = item.stockQuantity <= 0;
  const low = !soldOut && item.stockQuantity <= LOW_STOCK;

  // The line under the name (where a shop would show the brand or category) shows stock
  const stockLine = soldOut ? 'Out of stock' : low ? `Only ${item.stockQuantity} left` : `${item.stockQuantity} in stock`;

  return (
    <article className={styles.card} title={item.description ?? undefined}>
      <div className={soldOut ? `${styles.media} ${styles.soldOut}` : styles.media}>
        <ProductThumb size="lg" />
        {soldOut ? (
          <span className={styles.tag}>Sold out</span>
        ) : inCart > 0 ? (
          <div className={styles.stepper}>
            <QuantityStepper
              value={inCart}
              max={item.stockQuantity}
              label={item.itemName}
              onChange={(q) => cart.setQuantity(item.itemId, q)}
            />
          </div>
        ) : null}
        <button
          type="button"
          className={styles.add}
          disabled={soldOut || inCart >= item.stockQuantity}
          onClick={() => cart.add(item)}
          aria-label={soldOut ? `${item.itemName} is out of stock` : `Add ${item.itemName} to cart`}
          title={soldOut ? 'Out of stock' : 'Add to cart'}
        >
          <IconCartPlus size={20} />
        </button>
      </div>
      <h3 className={styles.name}>{item.itemName}</h3>
      <p className={low ? `${styles.meta} ${styles.metaLow}` : styles.meta}>{stockLine}</p>
      <p className={styles.price}>{formatMoney(item.price)}</p>
    </article>
  );
}
