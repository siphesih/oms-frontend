import { Outlet } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { RedirectToLogin } from './loginRedirect';

// Wraps every page that needs a logged-in user. When the session ends (logout, expiry, or a 401
// from any API call) the user disappears from AuthContext and this sends them to /login.
export function ProtectedRoute() {
  const { user } = useAuth();
  return user ? <Outlet /> : <RedirectToLogin />;
}
