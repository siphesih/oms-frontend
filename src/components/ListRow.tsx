import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { IconChevronRight } from './Icons';
import styles from './ListRow.module.css';

interface ListRowProps {
  title: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  // Shown before the chevron (a count, a total, a status)
  trailing?: ReactNode;
  to?: string;
  onClick?: () => void;
  chevron?: boolean;
  // For rows that open in place: turns the chevron to point down
  expanded?: boolean;
  ariaControls?: string;
}

// One menu row: outline icon, label, optional detail, chevron. A link when `to` is set,
// otherwise a button.
export function ListRow({ title, subtitle, icon, trailing, to, onClick, chevron = true, expanded, ariaControls }: ListRowProps) {
  const body = (
    <>
      {icon && <span className={styles.icon}>{icon}</span>}
      <span className={styles.text}>
        <span className={styles.title}>{title}</span>
        {subtitle && <span className={styles.subtitle}>{subtitle}</span>}
      </span>
      {trailing && <span className={styles.trailing}>{trailing}</span>}
      {chevron && (
        <span className={expanded ? `${styles.chevron} ${styles.chevronOpen}` : styles.chevron}>
          <IconChevronRight size={22} />
        </span>
      )}
    </>
  );

  if (to) {
    return (
      <Link to={to} className={styles.row}>
        {body}
      </Link>
    );
  }
  return (
    <button type="button" className={styles.row} onClick={onClick} aria-expanded={expanded} aria-controls={ariaControls}>
      {body}
    </button>
  );
}

// A titled group of rows ("Profile", "Help and support")
export function ListSection({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className={styles.section}>
      {title && <h2 className={styles.sectionTitle}>{title}</h2>}
      <div className={styles.rows}>{children}</div>
    </section>
  );
}

// The thick grey band between sections
export function SectionBand() {
  return <hr className={styles.band} />;
}
