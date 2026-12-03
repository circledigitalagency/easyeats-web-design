import { VAT_RATE, type Invoice, type Period, type PayoutOrder } from './types';

const DAY = 86_400_000;
const utc = (ymd: string) => new Date(`${ymd}T00:00:00Z`).getTime();
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Refunded orders are not charged and not paid out. */
export const feesCents = (o: PayoutOrder) => (o.status === 'refunded' ? 0 : o.platformCents + o.gatewayCents + o.deliveryCents);
export const netCents = (o: PayoutOrder) => (o.status === 'refunded' ? 0 : o.grossCents - feesCents(o));

export function payoutSummary(orders: PayoutOrder[]) {
  const live = orders.filter((o) => o.status !== 'refunded');
  const grossCents = live.reduce((a, o) => a + o.grossCents, 0);
  const fees = live.reduce((a, o) => a + feesCents(o), 0);
  return { orders: live.length, refunded: orders.length - live.length, grossCents, feesCents: fees, netCents: grossCents - fees };
}

/** The Thursday on or before a day. */
export function periodStart(ymd: string): string {
  const dow = new Date(`${ymd}T00:00:00Z`).getUTCDay(); // Thu = 4
  return iso(utc(ymd) - ((dow - 4 + 7) % 7) * DAY);
}

/** `count` weekly periods, newest first, the first one still open on `today`. */
export function weeklyPeriods(today: string, count = 6): Period[] {
  const first = utc(periodStart(today));
  return Array.from({ length: count }, (_, i) => {
    const from = first - i * 7 * DAY;
    return { id: iso(from), from: iso(from), to: iso(from + 6 * DAY), open: i === 0 };
  });
}

/** The day the next period begins after `today`'s, which is when a scheduled cycle change starts. */
export const nextPeriodStart = (today: string) => iso(utc(periodStart(today)) + 7 * DAY);

export const vatOn = (netCents: number) => Math.round(netCents * VAT_RATE);

export function invoiceSummary(invoices: Invoice[], year: string = String(new Date().getFullYear())) {
  return {
    outstandingCents: invoices.filter((i) => i.status === 'unpaid').reduce((a, i) => a + i.totalCents, 0),
    paidYtdCents: invoices.filter((i) => i.status === 'paid' && i.issued.startsWith(year)).reduce((a, i) => a + i.totalCents, 0),
    vatCents: invoices.filter((i) => i.issued.startsWith(year)).reduce((a, i) => a + i.vatCents, 0),
  };
}

