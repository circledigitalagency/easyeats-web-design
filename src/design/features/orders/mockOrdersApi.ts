import { generateReadyCode, normaliseCode } from './readyCode';
import { OrdersError, type Order } from './types';
import type { OrdersApi } from './ordersApi';

/**
 * Sample data. The live calls are in src/design/integration/live/orders.ts. For reference:
 *   list:     GET  /stores/{storeId}/orders
 *   accept:   POST /orders/{id}/accept     (409 Conflict if state changed, FR-129)
 *   decline:  POST /orders/{id}/decline    { reason }
 *   ready:    POST /orders/{id}/ready      (makes the ready code and sends it on WhatsApp)
 *   complete: POST /orders/{id}/complete   { code? }
 *             With a code: 422 code_wrong when it does not match. Writes MARK_COMPLETED_CODE.
 *             Without one: the manual fallback. Writes MARK_COMPLETED_MANUAL.
 * The code is never returned to the portal. Rate limit wrong attempts per order on the server.
 * New orders should arrive over a WebSocket (FR-100); on reconnect refetch the list (FR-127).
 */
import { newAccountDemo } from '../../lib/newAccount';
const SEED: Order[] = [
  { id: '4822', placedAt: '09:30', customerPhone: '+27 *** *** 3350', status: 'incoming', handoff: 'collection', elapsedSecs: 8, total: 139, reorderOf: { id: '4807', reason: 'Item out of stock: Calzone', item: 'Calzone' }, notes: 'No notes from the customer.', items: [{ qty: 1, name: 'Calzone', mods: 'Large' }] },
  { id: '4821', placedAt: '09:28', customerPhone: '+27 *** *** 3104', status: 'incoming', handoff: 'collection', elapsedSecs: 20, total: 132, notes: 'Please cut the pizzas into 8 slices.', items: [{ qty: 2, name: 'Margherita', mods: 'Large · Extra cheese' }, { qty: 1, name: 'Garlic bread', mods: 'Regular' }] },
  { id: '4820', placedAt: '09:27', customerPhone: '+27 *** *** 8872', status: 'incoming', handoff: 'collection', elapsedSecs: 75, total: 118, notes: 'No notes from the customer.', items: [{ qty: 1, name: 'Pepperoni', mods: 'Medium · No olives' }, { qty: 2, name: 'Cola 440 ml', mods: 'Cold' }] },
  { id: '4819', placedAt: '09:24', customerPhone: '+27 *** *** 5521', status: 'incoming', handoff: 'delivery', elapsedSecs: 190, total: 210, notes: 'Ring the bell at gate B.', items: [{ qty: 4, name: 'Chicken wings', mods: 'Hot sauce · Side of ranch' }] },
  { id: '4817', placedAt: '09:12', customerPhone: '+27 *** *** 7710', status: 'accepted', handoff: 'collection', elapsedSecs: 0, total: 245, notes: 'No notes from the customer.', items: [{ qty: 3, name: 'BBQ chicken', mods: 'Large' }] },
  { id: '4816', placedAt: '09:09', customerPhone: '+27 *** *** 2096', status: 'accepted', handoff: 'collection', elapsedSecs: 0, total: 97, notes: 'Allergy: no nuts.', items: [{ qty: 1, name: 'Veggie supreme', mods: 'Medium' }, { qty: 1, name: 'Lemonade' }] },
  { id: '4815', placedAt: '08:58', customerPhone: '+27 *** *** 4433', status: 'ready', handoff: 'delivery', elapsedSecs: 0, total: 156, notes: 'No notes from the customer.', items: [{ qty: 1, name: 'Four cheese', mods: 'Large' }, { qty: 1, name: 'Garden salad', mods: 'Dressing on the side' }] },
  { id: '4812', placedAt: '08:51', customerPhone: '+27 *** *** 9018', status: 'ready', handoff: 'collection', elapsedSecs: 0, total: 168, notes: 'No notes from the customer.', items: [{ qty: 2, name: 'Hawaiian', mods: 'Medium' }] },
  { id: '4810', placedAt: '08:40', customerPhone: '+27 *** *** 1175', status: 'completed', handoff: 'collection', elapsedSecs: 0, total: 189, notes: 'No notes from the customer.', items: [{ qty: 1, name: 'Pepperoni', mods: 'Large' }, { qty: 1, name: 'Wedges', mods: 'Peri-peri' }] },
  { id: '4809', placedAt: '08:33', customerPhone: '+27 *** *** 6620', status: 'completed', handoff: 'delivery', elapsedSecs: 0, total: 74, notes: 'No notes from the customer.', items: [{ qty: 1, name: 'Margherita', mods: 'Small' }] },
  { id: '4807', placedAt: '08:21', customerPhone: '+27 *** *** 3350', status: 'declined', handoff: 'collection', elapsedSecs: 0, total: 139, declineReason: 'Declined: Item out of stock: Calzone', reorderedAs: '4822', notes: 'No notes from the customer.', items: [{ qty: 1, name: 'Calzone', mods: 'Large' }] },
  { id: '4806', placedAt: '08:17', customerPhone: '+27 *** *** 6102', status: 'declined', handoff: 'collection', elapsedSecs: 0, total: 128, declineReason: 'Declined: Item out of stock: Hawaiian', reorderedAs: '4818', notes: 'No notes from the customer.', items: [{ qty: 1, name: 'Hawaiian', mods: 'Medium' }, { qty: 1, name: 'Cola 440 ml' }] },
  { id: '4818', placedAt: '08:24', customerPhone: '+27 *** *** 6102', status: 'accepted', handoff: 'collection', elapsedSecs: 0, total: 128, reorderOf: { id: '4806', reason: 'Item out of stock: Hawaiian', item: 'Hawaiian' }, notes: 'No notes from the customer.', items: [{ qty: 1, name: 'Pepperoni', mods: 'Medium' }, { qty: 1, name: 'Cola 440 ml' }] },
  { id: '4803', placedAt: '08:02', customerPhone: '+27 *** *** 7781', status: 'declined', handoff: 'collection', elapsedSecs: 0, total: 112, declineReason: 'Auto-rejected: no response within 5 minutes', notes: 'No notes from the customer.', items: [{ qty: 2, name: 'Pepperoni', mods: 'Small' }] },
];

/** Server side in real life. Demo codes for the seeded Ready orders: #4815 is 3817, #4812 is 9024. */
const codes = new Map<string, string>([
  ['4815', '3817'],
  ['4812', '9024'],
]);

const wait = <T,>(value: T, ms = 120) => new Promise<T>((resolve) => setTimeout(() => resolve(value), ms));

export const mockOrdersApi: OrdersApi = {
  list: (_storeId) => wait((newAccountDemo() ? [] : SEED).map((o) => ({ ...o, items: o.items.map((i) => ({ ...i })) }))),
  accept: (id) => wait({ id }),
  decline: (id, _reason) => wait({ id }, 500),
  ready: (id) => {
    const code = generateReadyCode(new Set(codes.values()));
    codes.set(id, code);
    console.info(`[demo] WhatsApp to the person collecting order #${id}: your collection number is ${code}`);
    return wait({ id });
  },
  complete: (id) => wait({ id }),
  completeWithCode: async (id, code) => {
    if (normaliseCode(code) !== codes.get(id)) {
      await wait(null);
      throw new OrdersError('code_wrong');
    }
    return wait({ id });
  },
};
