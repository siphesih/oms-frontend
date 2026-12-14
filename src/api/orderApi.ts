import { apiRequest } from './client';
import type { CreateOrderRequest, Order } from './types';

// oms_orderservice, port 8081 (proxied at /api/orders). Every call is scoped to the token's customer.
export const orderApi = {
  create(body: CreateOrderRequest) {
    return apiRequest<Order>('/api/orders', { method: 'POST', body });
  },
  listMine(signal?: AbortSignal) {
    return apiRequest<Order[]>('/api/orders', { signal });
  },
  // 403 "You do not have access to this order." if it belongs to someone else (admins included)
  get(orderId: number, signal?: AbortSignal) {
    return apiRequest<Order>(`/api/orders/${orderId}`, { signal });
  },
};
