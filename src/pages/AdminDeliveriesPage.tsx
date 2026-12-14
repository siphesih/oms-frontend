import { useMemo, useState } from 'react';
import { deliveryApi } from '../api/deliveryApi';
import type { Delivery, DeliveryStatus } from '../api/types';
import { IconRefresh, IconTruck } from '../components/Icons';
import { PillMenu } from '../components/PillMenu';
import type { PillOption } from '../components/PillMenu';
import { StatusBadge } from '../components/StatusBadge';
import { EmptyState, ErrorBanner, ErrorState, LoadingState, SuccessBanner } from '../components/States';
import { formatDate, formatDateTime, statusLabel } from '../utils/format';
import { useApi } from '../utils/useApi';
import styles from './AdminDeliveriesPage.module.css';
import ui from '../styles/ui.module.css';

// The statuses an admin can choose between here
const CHOICES: DeliveryStatus[] = ['PENDING', 'OUT_FOR_DELIVERY', 'DELIVERED'];

// Mirror of DeliveryStatus.canTransitionTo in the Delivery Service, used to disable moves the
// backend would refuse with 409. The backend stays the authority: if another admin changed the
// delivery in the meantime, its 409 message is shown.
const NEXT: Record<DeliveryStatus, DeliveryStatus[]> = {
  PENDING: ['OUT_FOR_DELIVERY', 'FAILED'],
  OUT_FOR_DELIVERY: ['DELIVERED', 'FAILED'],
  DELIVERED: [],
  FAILED: [],
};

type Filter = 'ALL' | DeliveryStatus;
type Sort = 'newest' | 'oldest';

const SORTS: PillOption<Sort>[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
];

interface Feedback {
  deliveryId: number;
  error?: unknown;
  message?: string;
}

export function AdminDeliveriesPage() {
  const { data: deliveries, error, loading, reload, setData } = useApi((signal) => deliveryApi.list(signal), []);
  const [filter, setFilter] = useState<Filter>('ALL');
  const [sort, setSort] = useState<Sort>('newest');
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const counts = useMemo(() => {
    const c: Record<DeliveryStatus, number> = { PENDING: 0, OUT_FOR_DELIVERY: 0, DELIVERED: 0, FAILED: 0 };
    for (const d of deliveries ?? []) c[d.status] = (c[d.status] ?? 0) + 1;
    return c;
  }, [deliveries]);

  // deliveryId grows with each new delivery, so it orders them by age
  const visible = useMemo(
    () =>
      [...(deliveries ?? [])]
        .filter((d) => filter === 'ALL' || d.status === filter)
        .sort((a, b) => (sort === 'newest' ? b.deliveryId - a.deliveryId : a.deliveryId - b.deliveryId)),
    [deliveries, filter, sort],
  );

  function replace(updated: Delivery) {
    if (deliveries) setData(deliveries.map((d) => (d.deliveryId === updated.deliveryId ? updated : d)));
  }

  // Status pills: the three choices, plus Failed when there are any
  const pills: { key: Filter; label: string; count: number }[] = [
    { key: 'ALL', label: 'All', count: deliveries?.length ?? 0 },
    ...CHOICES.map((s) => ({ key: s, label: statusLabel(s), count: counts[s] })),
    ...(counts.FAILED > 0 ? [{ key: 'FAILED' as const, label: 'Failed', count: counts.FAILED }] : []),
  ];

  const hasDeliveries = Boolean(deliveries && deliveries.length > 0);

  return (
    <div className={ui.page}>
      <div className={ui.pageHeader}>
        <div>
          <h1 className={ui.pageTitle}>Deliveries</h1>
          <p className={ui.pageSubtitle}>Every customer's delivery. Move each one forward as it progresses.</p>
        </div>
        <button
          type="button"
          className={ui.btnGhost}
          onClick={() => {
            setFeedback(null);
            reload();
          }}
          disabled={loading}
        >
          <IconRefresh size={16} /> Refresh
        </button>
      </div>

      {hasDeliveries && (
        <div className={styles.controls}>
          <div className={ui.pillScroll} role="tablist" aria-label="Filter by status">
            {pills.map((p) => (
              <button
                key={p.key}
                type="button"
                role="tab"
                aria-selected={filter === p.key}
                className={filter === p.key ? ui.pillActive : ui.pill}
                onClick={() => setFilter(p.key)}
              >
                {p.label} <span className={ui.pillCount}>{p.count}</span>
              </button>
            ))}
          </div>
          <PillMenu<Sort> label="Sort" icon="caret" options={SORTS} value={sort} onChange={setSort} active={sort !== 'newest'} />
        </div>
      )}

      {feedback?.error ? (
        <ErrorBanner error={feedback.error} prefix={`Delivery #${feedback.deliveryId}: `} onDismiss={() => setFeedback(null)} />
      ) : feedback?.message ? (
        <SuccessBanner onDismiss={() => setFeedback(null)}>
          Delivery #{feedback.deliveryId}: {feedback.message}
        </SuccessBanner>
      ) : null}

      {loading && !deliveries ? (
        <LoadingState label="Loading deliveries…" />
      ) : error ? (
        <div className={ui.card}>
          <ErrorState error={error} title="Couldn't load deliveries" onRetry={reload} />
        </div>
      ) : !hasDeliveries ? (
        <EmptyState icon={<IconTruck size={26} />} title="No deliveries yet">
          Deliveries appear here once customers add delivery details to their orders.
        </EmptyState>
      ) : visible.length === 0 ? (
        <EmptyState icon={<IconTruck size={26} />} title={`No ${statusLabel(filter).toLowerCase()} deliveries`} />
      ) : (
        <div className={styles.list}>
          <div className={styles.head} aria-hidden="true">
            <span>Delivery</span>
            <span>Recipient &amp; address</span>
            <span>Status</span>
            <span>Change status</span>
          </div>
          {visible.map((d) => (
            <DeliveryRow
              key={d.deliveryId}
              delivery={d}
              onUpdated={(updated) => {
                replace(updated);
                setFeedback({ deliveryId: updated.deliveryId, message: updated.message ?? `Status is now ${statusLabel(updated.status)}` });
              }}
              onError={(err) => setFeedback({ deliveryId: d.deliveryId, error: err })}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface RowProps {
  delivery: Delivery;
  onUpdated(delivery: Delivery): void;
  onError(error: unknown): void;
}

function DeliveryRow({ delivery, onUpdated, onError }: RowProps) {
  const [choice, setChoice] = useState<DeliveryStatus>(delivery.status);
  const [saving, setSaving] = useState(false);
  const allowed = NEXT[delivery.status];
  const isFinal = allowed.length === 0;

  // Keep the dropdown in step when the row's data changes underneath it (refresh or update)
  const [seenStatus, setSeenStatus] = useState(delivery.status);
  if (seenStatus !== delivery.status) {
    setSeenStatus(delivery.status);
    setChoice(delivery.status);
  }

  async function save() {
    setSaving(true);
    try {
      onUpdated(await deliveryApi.updateStatus(delivery.deliveryId, choice));
    } catch (err) {
      // 409 "Cannot change delivery status from X to Y", 404, or 403 if the role was revoked
      onError(err);
      setChoice(delivery.status);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={styles.row} role="group" aria-label={`Delivery ${delivery.deliveryId}`}>
      <div className={styles.idCol}>
        <div className={styles.id}>#{delivery.deliveryId}</div>
        <div className={ui.small + ' ' + ui.muted}>Order #{delivery.orderId}</div>
        <div className={ui.small + ' ' + ui.muted}>Customer {delivery.customerId}</div>
      </div>
      <div className={styles.address}>
        <div className={styles.strong}>{delivery.recipientName}</div>
        <div>{delivery.addressLine}</div>
        <div className={ui.small + ' ' + ui.muted}>
          {delivery.city}, {delivery.postalCode} · {delivery.contactNumber}
        </div>
      </div>
      <div className={styles.status}>
        <StatusBadge status={delivery.status} />
        {delivery.scheduledDate && <div className={ui.small + ' ' + ui.muted}>Scheduled {formatDate(delivery.scheduledDate)}</div>}
        {delivery.completedDate && <div className={ui.small + ' ' + ui.muted}>{formatDateTime(delivery.completedDate)}</div>}
      </div>
      <div className={styles.actions}>
        {isFinal ? (
          <span className={ui.small + ' ' + ui.muted}>Final, no further changes</span>
        ) : (
          <>
            <select
              className={ui.select}
              value={choice}
              onChange={(e) => setChoice(e.target.value as DeliveryStatus)}
              aria-label={`New status for delivery ${delivery.deliveryId}`}
              disabled={saving}
            >
              {CHOICES.map((s) => (
                <option key={s} value={s} disabled={s !== delivery.status && !allowed.includes(s)}>
                  {statusLabel(s)}
                </option>
              ))}
            </select>
            <button
              type="button"
              className={`${ui.btnPrimary} ${ui.btnSm}`}
              onClick={save}
              disabled={saving || choice === delivery.status}
            >
              {saving ? 'Saving…' : 'Update'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
