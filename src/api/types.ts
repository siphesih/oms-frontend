// TypeScript mirrors of the backend DTOs. Field names and types follow the Java classes exactly.
// Java BigDecimal arrives as a JSON number; LocalDateTime as "2026-12-14T09:30:00.123456" (no zone);
// LocalDate as "2026-12-14".

export type Role = 'ADMIN' | 'CUSTOMER';

// ---- oms_usermanagement (8080) ----

// fnb.oms_usermanagement.dto.LoginRequest
export interface LoginRequest {
  email: string;
  password: string;
}

// fnb.oms_usermanagement.dto.LoginResponse
export interface LoginResponse {
  token: string;
  customerId: number;
  firstName: string;
  email: string;
  role: Role;
  message: string;
}

// fnb.oms_usermanagement.dto.RegisterRequest
export interface RegisterRequest {
  firstName: string;
  surname: string;
  email: string;
  password: string;
  confirmPassword: string;
}

// fnb.oms_usermanagement.dto.RegisterResponse
export interface RegisterResponse {
  customerId: number;
  firstName: string;
  surname: string;
  email: string;
  role: Role;
  message: string;
}

// ---- oms_orderservice (8081) ----

// fnb.oms_orderservice.dto.InventoryItemResponse
export interface InventoryItem {
  itemId: number;
  itemName: string;
  description: string | null;
  price: number;
  stockQuantity: number;
}

// fnb.oms_orderservice.entity.OrderStatus
export type OrderStatus = 'PLACED' | 'OUT_FOR_DELIVERY' | 'DELIVERED' | 'COMPLETED';
export const ORDER_STATUSES: readonly OrderStatus[] = ['PLACED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'COMPLETED'];

// fnb.oms_orderservice.dto.OrderItemRequest
export interface OrderItemRequest {
  itemId: number;
  quantity: number;
}

// fnb.oms_orderservice.dto.CreateOrderRequest (customerId comes from the JWT, never the body)
export interface CreateOrderRequest {
  deliveryNeeded: boolean;
  items: OrderItemRequest[];
}

// fnb.oms_orderservice.dto.OrderItemResponse
export interface OrderItem {
  orderItemId: number;
  itemId: number;
  itemName: string;
  quantity: number;
  unitPriceAtPurchase: number;
  subtotal: number;
}

// fnb.oms_orderservice.dto.OrderResponse
export interface Order {
  orderId: number;
  customerId: number;
  orderDate: string;
  status: OrderStatus;
  deliveryNeeded: boolean;
  totalAmount: number;
  items: OrderItem[];
  message: string | null;
}

// ---- oms_deliveryservice (8082) ----

// fnb.oms_deliveryservice.entity.DeliveryStatus
// PENDING -> OUT_FOR_DELIVERY | FAILED, OUT_FOR_DELIVERY -> DELIVERED | FAILED; DELIVERED and FAILED are final.
export type DeliveryStatus = 'PENDING' | 'OUT_FOR_DELIVERY' | 'DELIVERED' | 'FAILED';

// fnb.oms_deliveryservice.dto.CreateDeliveryRequest (customerId comes from the JWT)
export interface CreateDeliveryRequest {
  orderId: number;
  recipientName: string;
  addressLine: string;
  city: string;
  postalCode: string;
  contactNumber: string;
  scheduledDate?: string;
}

// fnb.oms_deliveryservice.dto.UpdateDeliveryStatusRequest
export interface UpdateDeliveryStatusRequest {
  status: DeliveryStatus;
}

// fnb.oms_deliveryservice.dto.DeliveryResponse
export interface Delivery {
  deliveryId: number;
  orderId: number;
  customerId: number;
  recipientName: string;
  addressLine: string;
  city: string;
  postalCode: string;
  contactNumber: string;
  status: DeliveryStatus;
  scheduledDate: string | null;
  completedDate: string | null;
  message: string | null;
}

// ---- shared ----

// The error body all three GlobalExceptionHandlers return (record ErrorResponse).
// Spring Security's own 401 has no body, and its 403 role-check response uses Spring's
// default error JSON ({timestamp, status, error, path}) with no "message".
export interface ErrorResponse {
  status: number;
  error: string;
  message?: string;
  timestamp?: string;
}
