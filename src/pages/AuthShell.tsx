import type { ReactNode } from 'react';
import { IconLogo } from '../components/Icons';
import styles from './AuthShell.module.css';

// Centred single-column frame shared by the Login and Register pages
export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className={styles.page}>
      <div className={styles.column}>
        <div className={styles.brand}>
          <span className={styles.logo}>
            <IconLogo size={22} />
          </span>
          <span>OMS</span>
        </div>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.subtitle}>{subtitle}</p>
        {children}
      </div>
    </div>
  );
}
