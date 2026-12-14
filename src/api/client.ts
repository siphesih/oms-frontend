import { tokenStorage } from '../auth/tokenStorage';
import type { ErrorResponse } from './types';

// Thrown for every failed call. `message` is the backend's own message whenever it sent one
// (e.g. "Not enough stock for: Widget", "You do not have access to this order.").
export class ApiError extends Error {
  readonly status: number;
  readonly body: unknown;

  constructor(status: number, message: string, body: unknown = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

// status 0 = the request never got an HTTP response (network down, proxy can't reach the service)
export const NETWORK_ERROR = 0;

type UnauthorizedHandler = () => void;
let onUnauthorized: UnauthorizedHandler | null = null;

// AuthContext registers this so a 401 ends the session; ProtectedRoute then sends the user to /login
export function setUnauthorizedHandler(handler: UnauthorizedHandler | null) {
  onUnauthorized = handler;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  // false for login/register: no token is sent, and a 401 there means "wrong password",
  // not "session expired", so it must not trigger the redirect
  auth?: boolean;
  signal?: AbortSignal;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = true, signal } = options;

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth) {
    const token = tokenStorage.getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    throw new ApiError(NETWORK_ERROR, 'Could not reach the server. Check your connection and that the services are running.');
  }

  const parsed = await readBody(response);

  if (response.ok) return parsed as T;

  if (response.status === 401 && auth) {
    tokenStorage.clear();
    onUnauthorized?.();
  }

  throw new ApiError(response.status, errorMessage(response, parsed), parsed);
}

async function readBody(response: Response): Promise<unknown> {
  if (response.status === 204) return null;
  const text = await response.text();
  if (!text) return null;
  const isJson = (response.headers.get('Content-Type') ?? '').includes('json');
  if (!isJson) return text;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function errorMessage(response: Response, body: unknown): string {
  if (isErrorResponse(body) && body.message) return body.message;

  switch (response.status) {
    case 401:
      return 'Your session has expired. Please log in again.';
    case 403:
      return 'You do not have permission to do that.';
    case 404:
      return 'Not found.';
  }

  // A 5xx without the services' error JSON comes from the proxy when the target service is down
  // (Vite answers 502 with an empty body)
  if (response.status >= 500 && !isErrorResponse(body)) {
    return `The service for ${serviceName(response.url)} is not responding (HTTP ${response.status}). Is it running?`;
  }
  if (isErrorResponse(body) && body.error) return `${response.status} ${body.error}`;
  return `Request failed (HTTP ${response.status}).`;
}

function isErrorResponse(body: unknown): body is ErrorResponse {
  return typeof body === 'object' && body !== null && 'status' in body;
}

function serviceName(url: string): string {
  if (url.includes('/api/auth')) return 'user management (8080)';
  if (url.includes('/api/deliveries')) return 'deliveries (8082)';
  return 'orders and inventory (8081)';
}
