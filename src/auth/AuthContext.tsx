import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { authApi } from '../api/authApi';
import { setUnauthorizedHandler } from '../api/client';
import { decodeToken, isExpired } from './jwt';
import type { TokenClaims } from './jwt';
import { tokenStorage } from './tokenStorage';

export interface AuthUser extends TokenClaims {
  firstName: string | null;
}

// Why the last session ended: 'expired' covers both the token's exp passing and any 401
export type SessionEndReason = 'expired' | 'logout' | null;

interface AuthContextValue {
  token: string | null;
  user: AuthUser | null;
  isAdmin: boolean;
  endReason: SessionEndReason;
  login(email: string, password: string): Promise<AuthUser>;
  logout(): void;
}

// Shape of location.state that LoginPage reads
export interface LoginRedirectState {
  from?: { pathname: string; search?: string };
  registeredEmail?: string;
}

const AuthContext = createContext<AuthContextValue | null>(null);

interface Session {
  token: string;
  user: AuthUser;
}

// Restores the session after a page reload, dropping a token that is unreadable or expired
function loadSession(): Session | null {
  const token = tokenStorage.getToken();
  if (!token) return null;
  const claims = decodeToken(token);
  if (!claims || isExpired(claims)) {
    tokenStorage.clear();
    return null;
  }
  return { token, user: { ...claims, firstName: tokenStorage.getFirstName() } };
}

// Ending the session only clears state. The redirect to /login is done by ProtectedRoute and
// AdminRoute, which every page that sends a token sits behind, so there is exactly one redirect
// (two competing navigate() calls would race and the second would drop the first one's state).
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(loadSession);
  const [endReason, setEndReason] = useState<SessionEndReason>(null);

  const endSession = useCallback((reason: Exclude<SessionEndReason, null>) => {
    tokenStorage.clear();
    setSession(null);
    setEndReason(reason);
  }, []);

  // Any 401 from an authenticated call (expired or rejected token) ends the session
  useEffect(() => {
    setUnauthorizedHandler(() => endSession('expired'));
    return () => setUnauthorizedHandler(null);
  }, [endSession]);

  // Log out when the token's exp passes, rather than waiting for the next request to fail
  useEffect(() => {
    if (!session) return;
    const ms = session.user.expiresAt - Date.now();
    const timer = window.setTimeout(() => endSession('expired'), Math.max(ms, 0));
    return () => window.clearTimeout(timer);
  }, [session, endSession]);

  const login = useCallback(async (email: string, password: string) => {
    const response = await authApi.login({ email, password });
    const claims = decodeToken(response.token);
    if (!claims) throw new Error('The login response contained a token this app could not read.');
    tokenStorage.save(response.token, response.firstName);
    const user: AuthUser = { ...claims, firstName: response.firstName };
    setSession({ token: response.token, user });
    setEndReason(null);
    return user;
  }, []);

  const logout = useCallback(() => endSession('logout'), [endSession]);

  const value = useMemo<AuthContextValue>(
    () => ({
      token: session?.token ?? null,
      user: session?.user ?? null,
      isAdmin: session?.user.role === 'ADMIN',
      endReason,
      login,
      logout,
    }),
    [session, endReason, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
