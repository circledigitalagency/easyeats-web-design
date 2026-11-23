import type { DeclineReason, Order } from './types';

/**
 * Mock data layer. Replace each method with a real call, for example:
 *   list:     GET  /stores/{storeId}/orders
 *   accept:   POST /orders/{id}/accept     (409 Conflict if state changed, FR-129)
 *   decline:  POST /orders/{id}/decline    { reason }
 *   ready:    POST /orders/{id}/ready
 *   complete: POST /orders/{id}/complete   (writes MARK_COMPLETED_MANUAL audit entry)
 * New orders should arrive over a WebSocket (FR-100); on reconnect refetch the list (FR-127).
 */
const SEED: Order[] = [
  { id: '4821', placedAt: '09:28', customerPhone: '+27 *** *** 3104', status: 'incoming', elapsedSecs: 20, total: 132, notes: 'Please cut the pizzas into 8 slices.', items: [{ qty: 2, name: 'Margherita', mods: 'Large · Extra cheese' }, { qty: 1, name: 'Garlic bread', mods: 'Regular' }] },
  { id: '4820', placedAt: '09:27', customerPhone: '+27 *** *** 8872', status: 'incoming', elapsedSecs: 75, total: 118, notes: 'No notes from the customer.', items: [{ qty: 1, name: 'Pepperoni', mods: 'Medium · No olives' }, { qty: 2, name: 'Cola 440 ml', mods: 'Cold' }] },
  { id: '4819', placedAt: '09:24', customerPhone: '+27 *** *** 5521', status: 'incoming', elapsedSecs: 190, total: 210, notes: 'Ring the bell at gate B.', items: [{ qty: 4, name: 'Chicken wings', mods: 'Hot sauce · Side of ranch' }] },
  { id: '4817', placedAt: '09:12', customerPhone: '+27 *** *** 7710', status: 'accepted', elapsedSecs: 0, total: 245, notes: 'No notes from the customer.', items: [{ qty: 3, name: 'BBQ chicken', mods: 'Large' }] },
  { id: '4816', placedAt: '09:09', customerPhone: '+27 *** *** 2096', status: 'accepted', elapsedSecs: 0, total: 97, notes: 'Allergy: no nuts.', items: [{ qty: 1, name: 'Veggie supreme', mods: 'Medium' }, { qty: 1, name: 'Lemonade' }] },
  { id: '4815', placedAt: '08:58', customerPhone: '+27 *** *** 4433', status: 'ready', elapsedSecs: 0, total: 156, notes: 'No notes from the customer.', items: [{ qty: 1, name: 'Four cheese', mods: 'Large' }, { qty: 1, name: 'Garden salad', mods: 'Dressing on the side' }] },
  { id: '4812', placedAt: '08:51', customerPhone: '+27 *** *** 9018', status: 'ready', elapsedSecs: 0, total: 168, notes: 'No notes from the customer.', items: [{ qty: 2, name: 'Hawaiian', mods: 'Medium' }] },
  { id: '4810', placedAt: '08:40', customerPhone: '+27 *** *** 1175', status: 'completed', elapsedSecs: 0, total: 189, notes: 'No notes from the customer.', items: [{ qty: 1, name: 'Pepperoni', mods: 'Large' }, { qty: 1, name: 'Wedges', mods: 'Peri-peri' }] },
  { id: '4809', placedAt: '08:33', customerPhone: '+27 *** *** 6620', status: 'completed', elapsedSecs: 0, total: 74, notes: 'No notes from the customer.', items: [{ qty: 1, name: 'Margherita', mods: 'Small' }] },
  { id: '4807', placedAt: '08:21', customerPhone: '+27 *** *** 3350', status: 'declined', elapsedSecs: 0, total: 139, declineReason: 'Declined: Item out of stock', notes: 'No notes from the customer.', items: [{ qty: 1, name: 'Calzone', mods: 'Large' }] },
  { id: '4803', placedAt: '08:02', customerPhone: '+27 *** *** 7781', status: 'declined', elapsedSecs: 0, total: 112, declineReason: 'Auto-rejected: no response within 5 minutes', notes: 'No notes from the customer.', items: [{ qty: 2, name: 'Pepperoni', mods: 'Small' }] },
];

const wait = <T,>(value: T, ms = 120) => new Promise<T>((resolve) => setTimeout(() => resolve(value), ms));

export const ordersApi = {
  list: (_storeId: string) => wait(SEED.map((o) => ({ ...o, items: o.items.map((i) => ({ ...i })) }))),
  accept: (id: string) => wait({ id }),
  decline: (id: string, _reason: DeclineReason) => wait({ id }),
  ready: (id: string) => wait({ id }),
  complete: (id: string) => wait({ id }),
};
