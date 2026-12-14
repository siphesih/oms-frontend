import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';
import type { LoginRedirectState } from './AuthContext';

// Sends a logged-out visitor to /login. It remembers the page they were on so login can return
// them there, except after a deliberate "Log out", where the next person shouldn't land on it.
export function RedirectToLogin() {
  const { endReason } = useAuth();
  const location = useLocation();
  const state: LoginRedirectState =
    endReason === 'logout' ? {} : { from: { pathname: location.pathname, search: location.search } };
  return <Navigate to="/login" replace state={state} />;
}
