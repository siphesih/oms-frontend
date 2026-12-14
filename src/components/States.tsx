import type { ReactNode } from 'react';
import { ApiError, NETWORK_ERROR } from '../api/client';
import { IconAlert, IconLock, IconRefresh } from './Icons';
import styles from './States.module.css';
import ui from '../styles/ui.module.css';

// Loading, empty and error states, so every page shows them the same way.

export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className={styles.center} role="status" aria-live="polite">
      <span className={styles.spinner} aria-hidden="true" />
      <span className={ui.muted}>{label}</span>
    </div>
  );
}

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}

export function EmptyState({ icon, title, children, action }: EmptyStateProps) {
  return (
    <div className={styles.center}>
      <div className={styles.emptyIcon}>{icon}</div>
      <h3 className={styles.title}>{title}</h3>
      {children && <p className={ui.muted}>{children}</p>}
      {action}
    </div>
  );
}

// Turns anything thrown into text, keeping the backend's own message where there is one
export function errorText(error: unknown): string {
  if (error instanceof Error) return error.message;
  return 'Something went wrong.';
}

function statusLine(error: unknown): string | null {
  if (!(error instanceof ApiError)) return null;
  if (error.status === NETWORK_ERROR) return 'No response';
  return `HTTP ${error.status}`;
}

interface ErrorStateProps {
  error: unknown;
  title?: string;
  onRetry?: () => void;
}

// Full-card error, used when a page's main data failed to load
export function ErrorState({ error, title = 'Something went wrong', onRetry }: ErrorStateProps) {
  const status = statusLine(error);
  return (
    <div className={styles.center} role="alert">
      <div className={styles.errorIcon}>
        <IconAlert size={26} />
      </div>
      <h3 className={styles.title}>{title}</h3>
      <p className={styles.errorMessage}>{errorText(error)}</p>
      {status && <p className={styles.code}>{status}</p>}
      {onRetry && (
        <button type="button" className={ui.btn} onClick={onRetry}>
          <IconRefresh size={16} /> Try again
        </button>
      )}
    </div>
  );
}

// Inline banner, used for a failed action (submit, update) on a page that is otherwise fine
export function ErrorBanner({ error, prefix, onDismiss }: { error: unknown; prefix?: string; onDismiss?: () => void }) {
  const status = statusLine(error);
  return (
    <div className={styles.banner} role="alert">
      <IconAlert size={18} />
      <div className={styles.bannerText}>
        <span>
          {prefix}
          {errorText(error)}
        </span>
        {status && <span className={styles.bannerCode}>{status}</span>}
      </div>
      {onDismiss && (
        <button type="button" className={styles.bannerClose} onClick={onDismiss} aria-label="Dismiss">
          ×
        </button>
      )}
    </div>
  );
}

export function SuccessBanner({ children, onDismiss }: { children: ReactNode; onDismiss?: () => void }) {
  return (
    <div className={styles.success} role="status">
      <span className={styles.bannerText}>{children}</span>
      {onDismiss && (
        <button type="button" className={styles.bannerClose} onClick={onDismiss} aria-label="Dismiss">
          ×
        </button>
      )}
    </div>
  );
}

export function AccessDenied({ message }: { message: string }) {
  return (
    <div className={ui.card}>
      <div className={styles.center}>
        <div className={styles.errorIcon}>
          <IconLock size={26} />
        </div>
        <h3 className={styles.title}>Access denied</h3>
        <p className={ui.muted}>{message}</p>
      </div>
    </div>
  );
}
