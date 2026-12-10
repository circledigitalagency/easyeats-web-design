import { DAY_LABELS, type PromoStatus, type Promotion } from './types';

const SA = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Johannesburg' }); // YYYY-MM-DD
const LONG = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const SHORT = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/** Today in South Africa as YYYY-MM-DD. Promotion days are local days. */
export const todayISO = (now = new Date()) => SA.format(now);

export const addDays = (ymd: string, n: number) => {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** "27 Nov 2026" */
export const formatDay = (ymd: string) => LONG.format(new Date(`${ymd}T00:00:00Z`));
/** "27 Nov" */
export const formatShort = (ymd: string) => SHORT.format(new Date(`${ymd}T00:00:00Z`));

/** The end day is included: a promotion ending today is still Active today. */
export function statusFor(p: Pick<Promotion, 'start' | 'end'> & { deactivated?: boolean; draft?: boolean }, today = todayISO()): PromoStatus {
  if (p.deactivated) return 'Deactivated';
  if (p.draft) return 'Draft';
  if (p.end < today) return 'Expired';
  if (p.start > today) return 'Scheduled';
  return 'Active';
}

/** [true x5, false x2] -> "Mon–Fri". Gaps become a list: "Mon, Wed, Sat". */
export function summarizeDays(days: boolean[]): string {
  const on = days.map((d, i) => (d ? i : -1)).filter((i) => i >= 0);
  if (on.length === 0) return 'No days';
  if (on.length === 7) return 'Every day';
  const runs: number[][] = [];
  for (const i of on) {
    const last = runs[runs.length - 1];
    if (last && last[last.length - 1] === i - 1) last.push(i);
    else runs.push([i]);
  }
  return runs.map((r) => (r.length > 2 ? `${DAY_LABELS[r[0]]}–${DAY_LABELS[r[r.length - 1]]}` : r.map((i) => DAY_LABELS[i]).join(', '))).join(', ');
}
