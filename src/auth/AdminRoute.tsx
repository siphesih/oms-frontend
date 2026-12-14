import { Outlet } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { RedirectToLogin } from './loginRedirect';
import { AccessDenied } from '../components/States';

// ADMIN-only pages. This only hides the UI; the backend enforces the role on its own
// (e.g. PATCH /api/deliveries/{id}/status is hasRole("ADMIN") in SecurityConfig).
export function AdminRoute() {
  const { user } = useAuth();
  if (!user) return <RedirectToLogin />;
  if (user.role !== 'ADMIN') return <AccessDenied message="This page is only available to administrators." />;
  return <Outlet />;
}
