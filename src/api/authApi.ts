import { apiRequest } from './client';
import type { LoginRequest, LoginResponse, RegisterRequest, RegisterResponse } from './types';

// oms_usermanagement, port 8080 (proxied at /api/auth)
export const authApi = {
  login(body: LoginRequest) {
    return apiRequest<LoginResponse>('/api/auth/login', { method: 'POST', body, auth: false });
  },
  register(body: RegisterRequest) {
    return apiRequest<RegisterResponse>('/api/auth/register', { method: 'POST', body, auth: false });
  },
};
