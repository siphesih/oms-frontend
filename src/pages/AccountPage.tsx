import { useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { useCart } from '../cart/CartContext';
import { IconBox, IconCart, IconLogout, IconTruck, IconUser } from '../components/Icons';
import { ListRow, ListSection, SectionBand } from '../components/ListRow';
import { HELP_TOPICS } from './helpTopics';
import styles from './AccountPage.module.css';
import ui from '../styles/ui.module.css';

// Profile menu. Everything here comes from the login session; there is no profile endpoint,
// so details are shown, not edited.
export function AccountPage() {
  const { user, isAdmin, logout } = useAuth();
  const { count } = useCart();
  const [showDetails, setShowDetails] = useState(false);
  if (!user) return null;

  const name = user.firstName ?? user.email;

  return (
    <div className={styles.page}>
      <h1 className={styles.hello}>Hi, {name}</h1>
      <hr className={styles.rule} />

      <ListSection title="Profile">
        <ListRow to="/orders" icon={<IconBox size={26} />} title="Orders" />
        <ListRow
          to="/checkout"
          icon={<IconCart size={26} />}
          title="Cart"
          trailing={count > 0 ? `${count} ${count === 1 ? 'item' : 'items'}` : undefined}
        />
        {isAdmin && (
          <ListRow
            to="/admin/deliveries"
            icon={<IconTruck size={26} />}
            title="Deliveries"
            subtitle="Every customer's delivery"
          />
        )}
        <ListRow
          icon={<IconUser size={26} />}
          title="Profile details"
          onClick={() => setShowDetails((v) => !v)}
          expanded={showDetails}
          ariaControls="profile-details"
        />
        {showDetails && (
          <div id="profile-details" className={styles.details}>
            <dl className={ui.dl}>
              <dt>Name</dt>
              <dd>{user.firstName ?? '—'}</dd>
              <dt>Email</dt>
              <dd>{user.email}</dd>
              <dt>Account type</dt>
              <dd>{isAdmin ? 'Administrator' : 'Customer'}</dd>
              <dt>Customer ID</dt>
              <dd>{user.customerId}</dd>
            </dl>
            <p className={ui.small + ' ' + ui.muted}>These come from your sign-in and can't be changed here yet.</p>
          </div>
        )}
      </ListSection>

      <SectionBand />

      <ListSection title="Help and support">
        {HELP_TOPICS.filter((t) => !t.adminOnly || isAdmin).map((topic) => (
          <ListRow key={topic.id} to={`/help?topic=${topic.id}`} title={topic.title} />
        ))}
      </ListSection>

      <SectionBand />

      <ListSection>
        <ListRow icon={<IconLogout size={26} />} title="Log out" onClick={logout} chevron={false} />
      </ListSection>
    </div>
  );
}
