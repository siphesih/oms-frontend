import { apiRequest } from './client';
import type { InventoryItem } from './types';

// oms_orderservice, port 8081 (proxied at /api/inventory). GETs are public on the backend.
export const inventoryApi = {
  list(signal?: AbortSignal) {
    return apiRequest<InventoryItem[]>('/api/inventory', { signal });
  },
  get(itemId: number, signal?: AbortSignal) {
    return apiRequest<InventoryItem>(`/api/inventory/${itemId}`, { signal });
  },
};
