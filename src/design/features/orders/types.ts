/** Collection: the customer presents the code. Delivery: the driver does. */
export type Handoff = 'collection' | 'delivery';

export type OrderStatus = 'incoming' | 'accepted' | 'ready' | 'completed' | 'declined';

export interface OrderItem {
  qty: number;
  name: string;
  mods?: string;
}

export interface Order {
  id: string;
  /** Local display time, e.g. "09:28". Replace with an ISO timestamp from the API. */
  placedAt: string;
  /** Already masked by the API: +XX XXX XXX 1234 (FR-461 style). */
  customerPhone: string;
  status: OrderStatus;
  handoff: Handoff;
  /** How a Completed order was closed. The code itself never reaches the browser. */
  completedVia?: 'code' | 'manual';
  /** Seconds since the order was PAID. The server is authoritative (FR-101). */
  elapsedSecs: number;
  total: number;
  notes: string;
  items: OrderItem[];
  declineReason?: string;
  /** This order was placed again after a decline for an item being out of stock. */
  reorderOf?: { id: string; reason: string; item?: string };
  /** The declined order was placed again as this one. */
  reorderedAs?: string;
}

/** 'taken': someone else already accepted or declined it. 'failed': the call did not go through, so trying again is fine. */
export type OrdersErrorCode = 'code_wrong' | 'taken' | 'failed';
export class OrdersError extends Error {
  constructor(public code: OrdersErrorCode) {
    super(code);
  }
}

/** What staff pick when they decline. The customer sees the text on WhatsApp. */
export type DeclineInput = { kind: 'item'; item: string } | { kind: 'busy' } | { kind: 'other'; text: string };
export const OTHER_MAX = 100;

/** The reason as one line, for the customer message, the card and the decline call. */
export function declineSummary(d: DeclineInput): string {
  if (d.kind === 'item') return `Item out of stock: ${d.item}`;
  if (d.kind === 'busy') return "Currently can't take orders";
  return `Other: ${d.text.trim()}`;
}

/** Can the Decline button be pressed. */
export function isDeclineReady(d: DeclineInput | null): d is DeclineInput {
  if (!d) return false;
  if (d.kind === 'item') return d.item.length > 0;
  if (d.kind === 'other') return d.text.trim().length > 0;
  return true;
}

/** Business rules from the Transactions requirements. */
export const ACCEPT_WINDOW_SECS = 120; // BRULE-T-002
export const AUTO_REJECT_SECS = 300; // BRULE-T-006
export const PLATFORM_FEE = 2; // BRULE-T-008 (flat R2.00)

/** "Due to You" = max(total - R2.00, 0) (FR-119). */
export function dueToYou(total: number): number {
  return Math.max(total - PLATFORM_FEE, 0);
}

export interface OrderTimer {
  /** accept = first 2 minutes. robot = reminder call stage until auto-reject. */
  phase: 'accept' | 'robot';
  remainingSecs: number;
  /** 0 to 1 of the current phase's window */
  fraction: number;
}

export function getTimer(order: Order): OrderTimer | null {
  if (order.status !== 'incoming') return null;
  if (order.elapsedSecs < ACCEPT_WINDOW_SECS) {
    const remaining = ACCEPT_WINDOW_SECS - order.elapsedSecs;
    return { phase: 'accept', remainingSecs: remaining, fraction: remaining / ACCEPT_WINDOW_SECS };
  }
  const remaining = AUTO_REJECT_SECS - order.elapsedSecs;
  return { phase: 'robot', remainingSecs: remaining, fraction: remaining / (AUTO_REJECT_SECS - ACCEPT_WINDOW_SECS) };
}
