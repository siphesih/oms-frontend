import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { authApi } from '../api/authApi';
import type { RegisterRequest } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import type { LoginRedirectState } from '../auth/AuthContext';
import { ErrorBanner } from '../components/States';
import { AuthShell } from './AuthShell';
import ui from '../styles/ui.module.css';

type Field = keyof RegisterRequest;
type Errors = Partial<Record<Field, string>>;

const EMPTY: RegisterRequest = { firstName: '', surname: '', email: '', password: '', confirmPassword: '' };

// Mirrors the @NotBlank/@Size/@Email rules on RegisterRequest so most mistakes are caught before
// the round trip. The backend checks again and its message is shown if it disagrees.
function validate(form: RegisterRequest): Errors {
  const errors: Errors = {};
  if (!form.firstName.trim()) errors.firstName = 'First name is required.';
  else if (form.firstName.length > 100) errors.firstName = 'At most 100 characters.';
  if (!form.surname.trim()) errors.surname = 'Surname is required.';
  else if (form.surname.length > 100) errors.surname = 'At most 100 characters.';
  if (!form.email.trim()) errors.email = 'Email is required.';
  else if (!/^[^\s@]+@[^\s@]+$/.test(form.email.trim())) errors.email = 'Enter a valid email address.';
  else if (form.email.length > 150) errors.email = 'At most 150 characters.';
  if (!form.password) errors.password = 'Password is required.';
  if (!form.confirmPassword) errors.confirmPassword = 'Please confirm your password.';
  else if (form.password !== form.confirmPassword) errors.confirmPassword = 'Passwords do not match.';
  return errors;
}

export function RegisterPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState<RegisterRequest>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<unknown>(null);

  if (user) return <Navigate to="/inventory" replace />;

  function update(field: Field, value: string) {
    const next = { ...form, [field]: value };
    setForm(next);
    if (touched) setErrors(validate(next));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setTouched(true);
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setServerError(null);
    setSubmitting(true);
    try {
      const created = await authApi.register({ ...form, email: form.email.trim() });
      const state: LoginRedirectState = { registeredEmail: created.email };
      navigate('/login', { state });
    } catch (err) {
      // 409 "Email already registered.", 400 "Passwords do not match." or field validation text
      setServerError(err);
      setSubmitting(false);
    }
  }

  const input = (field: Field, label: string, type = 'text', autoComplete?: string) => (
    <div className={ui.field}>
      <label className={ui.label} htmlFor={field}>
        {label}
      </label>
      <input
        id={field}
        type={type}
        autoComplete={autoComplete}
        className={errors[field] ? ui.inputInvalid : ui.input}
        value={form[field]}
        onChange={(e) => update(field, e.target.value)}
        aria-invalid={Boolean(errors[field])}
        aria-describedby={errors[field] ? `${field}-error` : undefined}
      />
      {errors[field] && (
        <span id={`${field}-error`} className={ui.fieldError}>
          {errors[field]}
        </span>
      )}
    </div>
  );

  return (
    <AuthShell title="Create your account" subtitle="New accounts are customer accounts.">
      <form className={ui.form} onSubmit={handleSubmit} noValidate>
        {serverError ? <ErrorBanner error={serverError} /> : null}
        <div className={ui.formRow}>
          {input('firstName', 'First name', 'text', 'given-name')}
          {input('surname', 'Surname', 'text', 'family-name')}
        </div>
        {input('email', 'Email', 'email', 'email')}
        <div className={ui.formRow}>
          {input('password', 'Password', 'password', 'new-password')}
          {input('confirmPassword', 'Confirm password', 'password', 'new-password')}
        </div>
        <button type="submit" className={`${ui.btnPrimary} ${ui.btnBlock}`} disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p className={ui.muted} style={{ marginTop: 20, textAlign: 'center' }}>
        Already registered? <Link to="/login">Log in</Link>
      </p>
    </AuthShell>
  );
}
