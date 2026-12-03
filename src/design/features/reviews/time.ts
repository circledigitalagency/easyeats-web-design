import { REPLY_WINDOW_MS, type Review, type ReviewStatus } from './types';

/** FR-469 to FR-471. A recorded reply always wins over the clock. */
export function statusOf(r: Pick<Review, 'reply' | 'windowEnd'>, now: number): ReviewStatus {
  if (r.reply) return 'responded';
  return now >= new Date(r.windowEnd).getTime() ? 'expired' : 'pending';
}

export const msLeft = (r: Pick<Review, 'windowEnd'>, now: number) => Math.max(0, new Date(r.windowEnd).getTime() - now);

/** FR-467: "1h 12m left to reply" above an hour, "52m 04s left to reply" below it. */
export function timeLeftText(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  if (s > 3600) return `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m left to reply`;
  return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s left to reply`;
}

/** Under 15 minutes is "reply soon" (amber), as in the design. */
export const isUrgent = (ms: number) => ms < 15 * 60 * 1000;

/** FR-461: only the last four digits. */
export const maskContact = (last4: string) => `+27 ••• ••• ${last4}`;

/** FR-465: "R 1,250.00" */
export const money = (cents: number) => `R ${(cents / 100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;

const DAY = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const STAMP = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Africa/Johannesburg' });
/** FR-464: "7 Jul 2026" */
export const formatOrderDate = (ymd: string) => DAY.format(new Date(`${ymd}T00:00:00Z`));
export const formatStamp = (iso: string) => STAMP.format(new Date(iso));

export function relative(iso: string, now: number): string {
  const mins = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000));
  if (mins < 60) return `${mins} min ago`;
  if (mins < 1440) return `${Math.floor(mins / 60)}h ago`;
  return `${Math.floor(mins / 1440)} days ago`;
}

export { REPLY_WINDOW_MS };
