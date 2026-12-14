import type { ReactNode } from 'react';
import { IconBox, IconLogo, IconReceipt, IconTruck } from '../components/Icons';
import styles from './AuthShell.module.css';

// Two-panel frame shared by the Login and Register pages
export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className={styles.page}>
      <div className={styles.panel}>
        <aside className={styles.brandPanel}>
          <div className={styles.brand}>
            <span className={styles.logo}>
              <IconLogo size={22} />
            </span>
            OMS
          </div>
          <div>
            <h2 className={styles.brandTitle}>Order Management System</h2>
            <ul className={styles.features}>
              <li>
                <IconBox size={18} /> Browse live stock levels
              </li>
              <li>
                <IconReceipt size={18} /> Place and track orders
              </li>
              <li>
                <IconTruck size={18} /> Follow your deliveries
              </li>
            </ul>
          </div>
        </aside>
        <section className={styles.formPanel}>
          <h1 className={styles.title}>{title}</h1>
          <p className={styles.subtitle}>{subtitle}</p>
          {children}
        </section>
      </div>
    </div>
  );
}
