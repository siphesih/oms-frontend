import { Link } from 'react-router-dom';
import { EmptyState } from '../components/States';
import { IconAlert } from '../components/Icons';
import ui from '../styles/ui.module.css';

export function NotFoundPage() {
  return (
    <div className={ui.card}>
      <EmptyState
        icon={<IconAlert size={26} />}
        title="Page not found"
        action={
          <Link className={ui.btnSoft} to="/inventory">
            Go to the catalogue
          </Link>
        }
      >
        There is nothing at this address.
      </EmptyState>
    </div>
  );
}
