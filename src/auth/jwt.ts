import type { Role } from '../api/types';

// Claims put in the token by oms_usermanagement JwtTokenProvider.generateToken:
// customerId (number), email, role, plus the standard iat/exp (seconds since epoch).
export interface TokenClaims {
  customerId: number;
  email: string;
  role: Role;
  expiresAt: number; // milliseconds since epoch
}

// Decoding is NOT verification. The browser can't check the HS256 signature (that needs the
// shared secret); the services verify it on every request. These claims are only used to decide
// what to show, never to grant access.
export function decodeToken(token: string): TokenClaims | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const claims: unknown = JSON.parse(base64UrlDecode(parts[1]));
    if (typeof claims !== 'object' || claims === null) return null;
    const { customerId, email, role, exp } = claims as Record<string, unknown>;
    if (typeof customerId !== 'number' || typeof email !== 'string' || typeof exp !== 'number') return null;
    if (role !== 'ADMIN' && role !== 'CUSTOMER') return null;
    return { customerId, email, role, expiresAt: exp * 1000 };
  } catch {
    return null;
  }
}

export function isExpired(claims: TokenClaims, now = Date.now()): boolean {
  return claims.expiresAt <= now;
}

function base64UrlDecode(segment: string): string {
  const base64 = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}
