import type { DeliveryStatus, OrderStatus } from '../api/types';
import { statusLabel } from '../utils/format';
import styles from './StatusBadge.module.css';

const TONE: Record<OrderStatus | DeliveryStatus, string> = {
  PLACED: styles.info,
  PENDING: styles.neutral,
  OUT_FOR_DELIVERY: styles.warning,
  DELIVERED: styles.success,
  COMPLETED: styles.primary,
  FAILED: styles.danger,
};

export function StatusBadge({ status }: { status: OrderStatus | DeliveryStatus }) {
  return <span className={`${styles.badge} ${TONE[status] ?? styles.neutral}`}>{statusLabel(status)}</span>;
}
