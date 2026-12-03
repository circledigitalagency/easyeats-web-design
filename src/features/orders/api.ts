import { generateReadyCode, normaliseCode } from './readyCode';
import { OrdersError, type DeclineReason, type Order } from './types';

/**
 * Mock data layer. Replace each method with a real call, for example:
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
const SEED: Order[] = [
  { id: '4821', placedAt: '09:28', customerPhone: '+27 *** *** 3104', status: 'incoming', handoff: 'collection', elapsedSecs: 20, total: 132, notes: 'Please cut the pizzas into 8 slices.', items: [{ qty: 2, name: 'Margherita', mods: 'Large · Extra cheese' }, { qty: 1, name: 'Garlic bread', mods: 'Regular' }] },
  { id: '4820', placedAt: '09:27', customerPhone: '+27 *** *** 8872', status: 'incoming', handoff: 'collection', elapsedSecs: 75, total: 118, notes: 'No notes from the customer.', items: [{ qty: 1, name: 'Pepperoni', mods: 'Medium · No olives' }, { qty: 2, name: 'Cola 440 ml', mods: 'Cold' }] },
  { id: '4819', placedAt: '09:24', customerPhone: '+27 *** *** 5521', status: 'incoming', handoff: 'delivery', elapsedSecs: 190, total: 210, notes: 'Ring the bell at gate B.', items: [{ qty: 4, name: 'Chicken wings', mods: 'Hot sauce · Side of ranch' }] },
  { id: '4817', placedAt: '09:12', customerPhone: '+27 *** *** 7710', status: 'accepted', handoff: 'collection', elapsedSecs: 0, total: 245, notes: 'No notes from the customer.', items: [{ qty: 3, name: 'BBQ chicken', mods: 'Large' }] },
  { id: '4816', placedAt: '09:09', customerPhone: '+27 *** *** 2096', status: 'accepted', handoff: 'collection', elapsedSecs: 0, total: 97, notes: 'Allergy: no nuts.', items: [{ qty: 1, name: 'Veggie supreme', mods: 'Medium' }, { qty: 1, name: 'Lemonade' }] },
  { id: '4815', placedAt: '08:58', customerPhone: '+27 *** *** 4433', status: 'ready', handoff: 'delivery', elapsedSecs: 0, total: 156, notes: 'No notes from the customer.', items: [{ qty: 1, name: 'Four cheese', mods: 'Large' }, { qty: 1, name: 'Garden salad', mods: 'Dressing on the side' }] },
  { id: '4812', placedAt: '08:51', customerPhone: '+27 *** *** 9018', status: 'ready', handoff: 'collection', elapsedSecs: 0, total: 168, notes: 'No notes from the customer.', items: [{ qty: 2, name: 'Hawaiian', mods: 'Medium' }] },
  { id: '4810', placedAt: '08:40', customerPhone: '+27 *** *** 1175', status: 'completed', handoff: 'collection', elapsedSecs: 0, total: 189, notes: 'No notes from the customer.', items: [{ qty: 1, name: 'Pepperoni', mods: 'Large' }, { qty: 1, name: 'Wedges', mods: 'Peri-peri' }] },
  { id: '4809', placedAt: '08:33', customerPhone: '+27 *** *** 6620', status: 'completed', handoff: 'delivery', elapsedSecs: 0, total: 74, notes: 'No notes from the customer.', items: [{ qty: 1, name: 'Margherita', mods: 'Small' }] },
  { id: '4807', placedAt: '08:21', customerPhone: '+27 *** *** 3350', status: 'declined', handoff: 'collection', elapsedSecs: 0, total: 139, declineReason: 'Declined: Item out of stock', notes: 'No notes from the customer.', items: [{ qty: 1, name: 'Calzone', mods: 'Large' }] },
  { id: '4803', placedAt: '08:02', customerPhone: '+27 *** *** 7781', status: 'declined', handoff: 'collection', elapsedSecs: 0, total: 112, declineReason: 'Auto-rejected: no response within 5 minutes', notes: 'No notes from the customer.', items: [{ qty: 2, name: 'Pepperoni', mods: 'Small' }] },
];

/** Server side in real life. Demo codes for the seeded Ready orders: #4815 is 3817, #4812 is 9024. */
const codes = new Map<string, string>([
  ['4815', '3817'],
  ['4812', '9024'],
]);

const wait = <T,>(value: T, ms = 120) => new Promise<T>((resolve) => setTimeout(() => resolve(value), ms));

export const ordersApi = {
  list: (_storeId: string) => wait(SEED.map((o) => ({ ...o, items: o.items.map((i) => ({ ...i })) }))),
  accept: (id: string) => wait({ id }),
  decline: (id: string, _reason: DeclineReason) => wait({ id }),
  ready: (id: string) => {
    const code = generateReadyCode(new Set(codes.values()));
    codes.set(id, code);
    console.info(`[demo] WhatsApp to the person collecting order #${id}: your code is ${code}`);
    return wait({ id });
  },
  /** Pass the typed code to prove the handover. Leave it out only for the manual fallback. */
  complete: async (id: string, code?: string) => {
    if (code !== undefined && normaliseCode(code) !== codes.get(id)) {
      await wait(null);
      throw new OrdersError('code_wrong');
    }
    return wait({ id });
  },
};
