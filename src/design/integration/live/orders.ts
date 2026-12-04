import api from '../../../lib/api';
import type { OrdersApi } from '../../features/orders/ordersApi';
import { declineSummary, OrdersError, type Order, type OrderStatus } from '../../features/orders/types';

/**
 * Orders against their backend (the same calls their Transactions page makes).
 * Not connected: completeWithCode. Their backend has no collection-number check yet.
 */

interface ApiOrderItem {
  itemName?: string;
  quantity?: number;
  specialInstructions?: string;
}
interface ApiOrder {
  id: number | string;
  status?: string;
  paidAtIso?: string;
  paidAt?: string;
  orderTotal?: number | string;
  customerPhone?: string;
  customerNotes?: string;
  declineReason?: string;
  items?: ApiOrderItem[];
}

const STATUSES: readonly OrderStatus[] = ['incoming', 'accepted', 'ready', 'completed', 'declined'];

/** Their DTO to the order our screens draw. */
export function toOrder(o: ApiOrder, now: number = Date.now()): Order {
  const lower = String(o.status ?? '').toLowerCase();
  const status = (STATUSES as readonly string[]).includes(lower) ? (lower as OrderStatus) : 'completed';
  const paid = new Date(o.paidAtIso ?? o.paidAt ?? now);
  const phone = String(o.customerPhone ?? '');
  return {
    id: String(o.id),
    placedAt: paid.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
    // Their page masks it the same way. Kept as is, never shown in full.
    customerPhone: phone ? phone.replace(/(\d{3})\d+(\d{4})/, '$1 *** $2') : '+27 *** *** 0000',
    status,
    handoff: 'collection', // delivery is not live yet
    elapsedSecs: status === 'incoming' ? Math.max(0, Math.floor((now - paid.getTime()) / 1000)) : 0,
    total: Number(o.orderTotal ?? 0),
    notes: o.customerNotes?.trim() || 'No notes from the customer.',
    items: (o.items ?? []).map((i) => ({ qty: Number(i.quantity ?? 1), name: i.itemName ?? 'Item', mods: i.specialInstructions || undefined })),
    declineReason: status === 'declined' ? (o.declineReason ?? 'Declined') : undefined,
  };
}

const act = (id: string, action: string, body: object = {}) => api.post(`/api/transactions/orders/${id}/${action}`, body).then((r) => r.data);

export const live: Partial<OrdersApi> = {
  list: (storeId) => api.get(`/api/transactions/store/${storeId}/orders`).then((r) => (Array.isArray(r.data) ? (r.data as ApiOrder[]).map((o) => toOrder(o)) : [])),
  accept: (id) => act(id, 'accept'),
  // The reason is now one line of free text ("Item out of stock: Chicken Burger", "Other: ..."), not one of two fixed values.
  decline: (id, reason) =>
    act(id, 'decline', { reason: declineSummary(reason) }).catch((e: { response?: { status?: number } }) => {
      throw new OrdersError(e.response?.status === 409 ? 'taken' : 'failed');
    }),
  ready: (id) => act(id, 'ready'),
  complete: (id) => act(id, 'complete'),
};
