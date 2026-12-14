import { apiRequest } from './client';
import type { CreateDeliveryRequest, Delivery, DeliveryStatus } from './types';

// oms_deliveryservice, port 8082 (proxied at /api/deliveries)
export const deliveryApi = {
  create(body: CreateDeliveryRequest) {
    return apiRequest<Delivery>('/api/deliveries', { method: 'POST', body });
  },
  // Customers get their own deliveries; admins get every delivery
  list(signal?: AbortSignal) {
    return apiRequest<Delivery[]>('/api/deliveries', { signal });
  },
  // 404 "No delivery found for order N" when the order has no delivery yet
  getByOrderId(orderId: number, signal?: AbortSignal) {
    return apiRequest<Delivery>(`/api/deliveries/order/${orderId}`, { signal });
  },
  // ADMIN only
  updateStatus(deliveryId: number, status: DeliveryStatus) {
    return apiRequest<Delivery>(`/api/deliveries/${deliveryId}/status`, { method: 'PATCH', body: { status } });
  },
};
