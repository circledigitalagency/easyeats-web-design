import type { DayHours, WeeklyHours } from './types';

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;
const SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const STAMP = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Africa/Johannesburg' });
const DAY = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/** "28 Oct 2026, 14:12" in South African time (FR-590). */
export function formatStamp(iso: string): string {
  return STAMP.format(new Date(iso));
}

/** "25 Dec 2026" from a YYYY-MM-DD string, without timezone drift. */
export function formatDay(ymd: string): string {
  return DAY.format(new Date(`${ymd}T00:00:00Z`));
}

const windows = (d: DayHours) => d.slots.map((s) => `${s.from} to ${s.to}`).join(' and ');

/**
 * "Mon to Sat, 10:00 to 22:00. Sun, 09:00 to 17:00."
 * Runs of neighbouring days with identical times are joined (FR-558 covers the "Not set yet" case upstream).
 */
export function summarizeHours(hours: WeeklyHours): string {
  const parts: string[] = [];
  let i = 0;
  while (i < 7) {
    const d = hours[i];
    if (!d.open) {
      i++;
      continue;
    }
    let j = i;
    while (j + 1 < 7 && hours[j + 1].open && windows(hours[j + 1]) === windows(d)) j++;
    parts.push(`${i === j ? SHORT[i] : `${SHORT[i]} to ${SHORT[j]}`}, ${windows(d)}`);
    i = j + 1;
  }
  return parts.length ? parts.join('. ') : 'Closed all week';
}

export const blankHours = (): WeeklyHours => DAYS.map(() => ({ open: false, slots: [{ from: '09:00', to: '17:00' }] }));

export const cloneHours = (h: WeeklyHours): WeeklyHours => h.map((d) => ({ open: d.open, slots: d.slots.map((s) => ({ ...s })) }));

/** The SA number as the owner types it, tidied for display: "+27 82 555 0147". */
export const formatPhone = (national: string) => `+27 ${national.trim()}`;

export const maskAccount = (n: string) => `•••• ${n.slice(-4)}`;
