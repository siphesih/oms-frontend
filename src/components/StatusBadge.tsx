import type { DeliveryStatus, OrderStatus } from '../api/types';
import { statusLabel } from '../utils/format';
import styles from './StatusBadge.module.css';

// Mostly monochrome: grey = waiting, accent = on its way, black = done, red only for a failure
const TONE: Record<OrderStatus | DeliveryStatus, string> = {
  PLACED: styles.neutral,
  PENDING: styles.neutral,
  OUT_FOR_DELIVERY: styles.accent,
  DELIVERED: styles.dark,
  COMPLETED: styles.dark,
  FAILED: styles.danger,
};

export function StatusBadge({ status }: { status: OrderStatus | DeliveryStatus }) {
  return <span className={`${styles.badge} ${TONE[status] ?? styles.neutral}`}>{statusLabel(status)}</span>;
}
