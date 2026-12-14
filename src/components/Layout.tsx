import { Link, NavLink, Outlet } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from '../auth/AuthContext';
import { useCart } from '../cart/CartContext';
import { initials } from '../utils/format';
import { IconCart, IconGrid, IconLogo, IconLogout, IconReceipt, IconTruck } from './Icons';
import styles from './Layout.module.css';

interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
  badge?: number;
}

const today = new Intl.DateTimeFormat('en-ZA', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());

// The frame around every logged-in page: sidebar on the left, top bar, page content in <Outlet />.
export function Layout() {
  const { user, isAdmin, logout } = useAuth();
  const { count } = useCart();
  if (!user) return null; // ProtectedRoute guarantees a user; this keeps TypeScript happy

  const displayName = user.firstName ?? user.email;

  const mainNav: NavItem[] = [
    { to: '/inventory', label: 'Catalogue', icon: <IconGrid /> },
    { to: '/checkout', label: 'Cart', icon: <IconCart />, badge: count },
    { to: '/orders', label: 'My Orders', icon: <IconReceipt /> },
  ];
  const adminNav: NavItem[] = [{ to: '/admin/deliveries', label: 'Deliveries', icon: <IconTruck /> }];

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <span className={styles.logo}>
            <IconLogo size={22} />
          </span>
          <span className={styles.brandText}>OMS</span>
        </div>

        <nav className={styles.nav} aria-label="Main">
          <p className={styles.navSection}>Menu</p>
          {mainNav.map((item) => (
            <SidebarLink key={item.to} item={item} />
          ))}
          {isAdmin && (
            <>
              <p className={styles.navSection}>Admin</p>
              {adminNav.map((item) => (
                <SidebarLink key={item.to} item={item} />
              ))}
            </>
          )}
        </nav>

        <button type="button" className={styles.logout} onClick={logout} title="Log out">
          <IconLogout />
          <span className={styles.linkLabel}>Log out</span>
        </button>
      </aside>

      <div className={styles.main}>
        <header className={styles.topbar}>
          <div className={styles.greeting}>
            <p className={styles.hello}>Hello, {displayName}</p>
            <p className={styles.date}>{today}</p>
          </div>
          <div className={styles.topActions}>
            <Link to="/checkout" className={styles.cartButton} aria-label={`Cart, ${count} items`} title="Cart">
              <IconCart />
              {count > 0 && <span className={styles.cartCount}>{count}</span>}
            </Link>
            <div className={styles.user}>
              <span className={styles.avatar} aria-hidden="true">
                {initials(displayName)}
              </span>
              <span className={styles.userText}>
                <span className={styles.userName}>{user.email}</span>
                <span className={styles.userMeta}>
                  {isAdmin ? 'Administrator' : 'Customer'} · ID {user.customerId}
                </span>
              </span>
            </div>
          </div>
        </header>

        <main className={styles.content}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function SidebarLink({ item }: { item: NavItem }) {
  return (
    <NavLink
      to={item.to}
      title={item.label}
      className={({ isActive }) => (isActive ? `${styles.link} ${styles.active}` : styles.link)}
    >
      {item.icon}
      <span className={styles.linkLabel}>{item.label}</span>
      {item.badge ? <span className={styles.badge}>{item.badge}</span> : null}
    </NavLink>
  );
}
