import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { orderApi } from '../api/orderApi';
import { IconChevronRight, IconReceipt, IconRefresh } from '../components/Icons';
import { StatusBadge } from '../components/StatusBadge';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { formatDateTime, formatMoney, parseServerDate } from '../utils/format';
import { useApi } from '../utils/useApi';
import styles from './OrdersPage.module.css';
import ui from '../styles/ui.module.css';

export function OrdersPage() {
  const navigate = useNavigate();
  const { data: orders, error, loading, reload } = useApi((signal) => orderApi.listMine(signal), []);

  // The backend returns them in database order; newest first reads better
  const sorted = useMemo(
    () =>
      [...(orders ?? [])].sort(
        (a, b) => (parseServerDate(b.orderDate)?.getTime() ?? 0) - (parseServerDate(a.orderDate)?.getTime() ?? 0) || b.orderId - a.orderId,
      ),
    [orders],
  );

  return (
    <div className={ui.page}>
      <div className={ui.pageHeader}>
        <div>
          <h1 className={ui.pageTitle}>My Orders</h1>
          <p className={ui.pageSubtitle}>
            {orders ? `${orders.length} ${orders.length === 1 ? 'order' : 'orders'}` : 'Everything you have ordered'}
          </p>
        </div>
        <button type="button" className={ui.btn} onClick={reload} disabled={loading}>
          <IconRefresh size={16} /> Refresh
        </button>
      </div>

      <section className={ui.cardFlush}>
        {loading && !orders ? (
          <LoadingState label="Loading your orders…" />
        ) : error ? (
          <ErrorState error={error} title="Couldn't load your orders" onRetry={reload} />
        ) : sorted.length === 0 ? (
          <EmptyState
            icon={<IconReceipt size={26} />}
            title="No orders yet"
            action={
              <Link to="/inventory" className={ui.btnPrimary}>
                Browse the catalogue
              </Link>
            }
          >
            Orders you place will show up here.
          </EmptyState>
        ) : (
          <div className={ui.tableWrap}>
            <table className={ui.table}>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Placed</th>
                  <th className={ui.num}>Items</th>
                  <th>Delivery</th>
                  <th>Status</th>
                  <th className={ui.num}>Total</th>
                  <th aria-label="Open" />
                </tr>
              </thead>
              <tbody>
                {sorted.map((order) => {
                  const itemCount = order.items.reduce((sum, i) => sum + i.quantity, 0);
                  return (
                    <tr key={order.orderId} className={styles.row} onClick={() => navigate(`/orders/${order.orderId}`)}>
                      <td>
                        <Link to={`/orders/${order.orderId}`} className={styles.orderLink} onClick={(e) => e.stopPropagation()}>
                          #{order.orderId}
                        </Link>
                      </td>
                      <td className={styles.date}>{formatDateTime(order.orderDate)}</td>
                      <td className={ui.num}>{itemCount}</td>
                      <td>{order.deliveryNeeded ? 'Delivery' : <span className={ui.muted}>None</span>}</td>
                      <td>
                        <StatusBadge status={order.status} />
                      </td>
                      <td className={ui.num}>
                        <strong>{formatMoney(order.totalAmount)}</strong>
                      </td>
                      <td className={styles.chevron}>
                        <IconChevronRight size={18} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
