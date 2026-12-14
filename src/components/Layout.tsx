import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from '../auth/AuthContext';
import { useCart } from '../cart/CartContext';
import { initials } from '../utils/format';
import { IconBag, IconBox, IconCart, IconHelp, IconLogo, IconLogout, IconTruck, IconUser } from './Icons';
import styles from './Layout.module.css';

interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
  badge?: number;
}

// The frame around every logged-in page. Desktop: sidebar + slim top bar. Tablet: icon rail.
// Phone (under 768px): no sidebar; a bottom tab bar instead.
export function Layout() {
  const { user, isAdmin, logout } = useAuth();
  const { count } = useCart();
  const { pathname } = useLocation();
  if (!user) return null; // ProtectedRoute guarantees a user; this keeps TypeScript happy

  const displayName = user.firstName ?? user.email;

  const mainNav: NavItem[] = [
    { to: '/inventory', label: 'Shop', icon: <IconBag /> },
    { to: '/checkout', label: 'Cart', icon: <IconCart />, badge: count },
    { to: '/orders', label: 'My Orders', icon: <IconBox /> },
    { to: '/account', label: 'Profile', icon: <IconUser /> },
    { to: '/help', label: 'Help', icon: <IconHelp /> },
  ];
  const adminNav: NavItem[] = [{ to: '/admin/deliveries', label: 'Deliveries', icon: <IconTruck /> }];

  // Phone tabs: the four everyday destinations, plus Deliveries for admins
  const tabs: NavItem[] = [
    { to: '/inventory', label: 'Shop', icon: <IconBag size={24} /> },
    { to: '/checkout', label: 'Cart', icon: <IconCart size={24} />, badge: count },
    { to: '/orders', label: 'Orders', icon: <IconBox size={24} /> },
    ...(isAdmin ? [{ to: '/admin/deliveries', label: 'Deliveries', icon: <IconTruck size={24} /> }] : []),
    { to: '/account', label: 'Profile', icon: <IconUser size={24} /> },
  ];

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <span className={styles.logo}>
            <IconLogo size={20} />
          </span>
          <span className={styles.brandText}>OMS</span>
        </div>

        <nav className={styles.nav} aria-label="Main">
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
          <p className={styles.hello}>Hi, {displayName}</p>
          <div className={styles.topActions}>
            <Link to="/checkout" className={styles.iconLink} aria-label={`Cart, ${count} items`} title="Cart">
              <IconCart />
              {count > 0 && <span className={styles.count}>{count}</span>}
            </Link>
            <Link to="/account" className={styles.avatar} aria-label="Profile" title={user.email}>
              {initials(displayName)}
            </Link>
          </div>
        </header>

        <main className={styles.content}>
          <Outlet />
        </main>
      </div>

      <nav className={styles.tabbar} aria-label="Tabs">
        {tabs.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            className={({ isActive }) =>
              // Help has no tab of its own; it's reached from Profile
              isActive || (tab.to === '/account' && pathname.startsWith('/help')) ? `${styles.tab} ${styles.tabActive}` : styles.tab
            }
          >
            <span className={styles.tabIcon}>
              {tab.icon}
              {tab.badge ? <span className={styles.tabBadge}>{tab.badge}</span> : null}
            </span>
            <span>{tab.label}</span>
          </NavLink>
        ))}
      </nav>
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
