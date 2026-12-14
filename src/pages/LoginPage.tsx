import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import type { LoginRedirectState } from '../auth/AuthContext';
import { ErrorBanner, SuccessBanner } from '../components/States';
import { AuthShell } from './AuthShell';
import ui from '../styles/ui.module.css';

export function LoginPage() {
  const { user, login, endReason } = useAuth();
  const location = useLocation();
  const state = (location.state ?? {}) as LoginRedirectState;

  const [email, setEmail] = useState(state.registeredEmail ?? '');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const target = state.from ? `${state.from.pathname}${state.from.search ?? ''}` : '/inventory';

  if (user) return <Navigate to={target} replace />;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      // On success the user appears in AuthContext and the <Navigate> above sends them on
      await login(email.trim(), password);
    } catch (err) {
      // 401 "Invalid email or password." or 400 validation text from the backend
      setError(err);
      setSubmitting(false);
    }
  }

  return (
    <AuthShell title="Welcome back" subtitle="Log in to browse the catalogue and track your orders.">
      {endReason === 'expired' && !error && (
        <div style={{ marginBottom: 16 }}>
          <ErrorBanner error={new Error('Your session has expired. Please log in again.')} />
        </div>
      )}
      {state.registeredEmail && !error && (
        <div style={{ marginBottom: 16 }}>
          <SuccessBanner>Account created. Log in with your new password.</SuccessBanner>
        </div>
      )}

      <form className={ui.form} onSubmit={handleSubmit} noValidate>
        {error ? <ErrorBanner error={error} /> : null}

        <div className={ui.field}>
          <label className={ui.label} htmlFor="email">
            Email
          </label>
          <input
            id="email"
            type="email"
            className={ui.input}
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoFocus={!state.registeredEmail}
          />
        </div>

        <div className={ui.field}>
          <label className={ui.label} htmlFor="password">
            Password
          </label>
          <input
            id="password"
            type="password"
            className={ui.input}
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoFocus={Boolean(state.registeredEmail)}
          />
        </div>

        <button
          type="submit"
          className={`${ui.btnPrimary} ${ui.btnBlock}`}
          disabled={submitting || !email.trim() || !password}
        >
          {submitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>

      <p className={ui.muted} style={{ marginTop: 20, textAlign: 'center' }}>
        New here? <Link to="/register">Create an account</Link>
      </p>
    </AuthShell>
  );
}
