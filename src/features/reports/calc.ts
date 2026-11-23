import { RETENTION_TARGET, SERVICE_FEE_CENTS, type Cohort, type FulfilmentRow, type PayoutStatus, type RetentionRow, type RevenueRow, type Segment } from './types';

export const sum = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((a, x) => a + f(x), 0);
export const n = (x: number) => Math.round(x).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
export const rands = (cents: number) => `R${n(cents / 100)}`;
export const rands2 = (cents: number) => `R${(cents / 100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;

export type Badge = 'Excellent' | 'Getting there' | 'Needs attention';
const pick = (r: { returning: number; withPromo: number; withoutPromo: number }, seg: Segment) => (seg === 'promo' ? r.withPromo : seg === 'full' ? r.withoutPromo : r.returning);
export const badgeFor = (rate: number): Badge => (rate >= RETENTION_TARGET ? 'Excellent' : rate >= 25 ? 'Getting there' : 'Needs attention');

/** FR-408, FR-410, FR-411, FR-415, FR-416. Total unique customers never changes with the toggle. */
export function retentionSummary(rows: RetentionRow[], seg: Segment = 'all') {
  const customers = sum(rows, (r) => r.customers);
  const count = sum(rows, (r) => pick(r, seg));
  const rate = customers ? (count / customers) * 100 : 0;
  const prevCustomers = sum(rows, (r) => r.prev.customers);
  const prevCount = sum(rows, (r) => pick(r.prev, seg));
  const prevRate = prevCustomers ? (prevCount / prevCustomers) * 100 : 0;
  const line = (key: 'weekly' | 'weeklyPromo' | 'weeklyFull') => Array.from({ length: 8 }, (_, i) => (customers ? sum(rows, (r) => r[key][i] * r.customers) / customers : 0));
  return {
    customers,
    count,
    returning: sum(rows, (r) => r.returning),
    rate,
    badge: badgeFor(rate),
    trendPts: rate - prevRate,
    countDelta: count - prevCount,
    customersDelta: customers - prevCustomers,
    weekly: line('weekly'),
    weeklyPromo: line('weeklyPromo'),
    weeklyFull: line('weeklyFull'),
    withPromo: sum(rows, (r) => r.withPromo),
    withoutPromo: sum(rows, (r) => r.withoutPromo),
  };
}
export const rowRate = (r: RetentionRow, seg: Segment = 'all') => (r.customers ? (pick(r, seg) / r.customers) * 100 : 0);
export const rowTrend = (r: RetentionRow, seg: Segment = 'all') => rowRate(r, seg) - (r.prev.customers ? (pick(r.prev, seg) / r.prev.customers) * 100 : 0);

/** Cohort retention. A cell is customers who ordered again over the cohort's size. Null means that month has not happened yet. */
export function cohortSummary(cohorts: Cohort[]) {
  const rate = (c: Cohort, k: number) => (c.again[k] == null || !c.size ? null : (c.again[k] as number) / c.size * 100);
  const withData = (k: number) => cohorts.filter((c) => c.again[k] != null);
  // weighted by cohort size, so a tiny month cannot swing the average
  const avg = (k: number) => {
    const cs = withData(k);
    const size = sum(cs, (c) => c.size);
    return size ? sum(cs, (c) => c.again[k] as number) / size * 100 : null;
  };
  const m1 = cohorts.filter((c) => rate(c, 0) !== null).sort((a, b) => (rate(b, 0) as number) - (rate(a, 0) as number));
  return { rate, curve: [0, 1, 2, 3, 4].map(avg), avgMonth1: avg(0), best: m1[0] ?? null, worst: m1.length > 1 ? m1[m1.length - 1] : null, total: cohorts.length };
}

/** FR-426 to FR-429. Gross is already net of fully refunded orders. */
export function revenueSummary(rows: RevenueRow[]) {
  const orders = sum(rows, (r) => r.orders);
  const grossCents = sum(rows, (r) => r.grossCents);
  const feesCents = orders * SERVICE_FEE_CENTS;
  return { orders, grossCents, feesCents, netCents: grossCents - feesCents, ratePct: grossCents ? (feesCents / grossCents) * 100 : 0 };
}

/** FR-443 to FR-445, weighted by orders. */
export function fulfilmentSummary(rows: FulfilmentRow[]) {
  const orders = sum(rows, (r) => r.orders);
  const w = (f: (r: FulfilmentRow) => number) => (orders ? sum(rows, (r) => f(r) * r.orders) / orders : 0);
  const total = w((r) => r.total);
  const hourly = Array.from({ length: 24 }, (_, h) => {
    const have = rows.filter((r) => r.hourly[h] != null);
    const o = sum(have, (r) => r.orders);
    return o ? sum(have, (r) => (r.hourly[h] as number) * r.orders) / o : null;
  });
  return { orders, total, prep: w((r) => r.prep), handoff: w((r) => r.handoff), yesterday: w((r) => r.yesterdayTotal), yesterdayPrep: w((r) => r.yesterdayPrep), yesterdayHandoff: w((r) => r.yesterdayHandoff), hourly };
}

export const STATUS_STYLE: Record<PayoutStatus, { bg: string; fg: string; icon: string }> = {
  Pending: { bg: '#FEF0D3', fg: '#7A3E06', icon: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7.5V12l3 2' },
  Processing: { bg: '#DBEAFE', fg: '#1E40AF', icon: 'M5 12h14M13 6l6 6-6 6' },
  Paid: { bg: '#DCFCE7', fg: '#166534', icon: 'M5 12.5l4.5 4.5L19 7.5' },
};

export const monthLabel = (ym: string) => new Date(`${ym}-01T00:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
export const dayLabel = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
export const lastMonths = (todayIso: string, count = 12) =>
  Array.from({ length: count }, (_, i) => new Date(Date.UTC(Number(todayIso.slice(0, 4)), Number(todayIso.slice(5, 7)) - 1 - i, 1)).toISOString().slice(0, 7));

export function downloadText(name: string, body: string | Blob, type = 'text/csv') {
  const url = URL.createObjectURL(typeof body === 'string' ? new Blob([body], { type }) : body);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
export const csv = (rows: (string | number)[][]) => rows.map((r) => r.map((c) => (typeof c === 'string' && /[",\n]/.test(c) ? JSON.stringify(c) : c)).join(',')).join('\n');

/** A small one-page PDF statement. Text only, Helvetica. */
export function statementPdf(lines: string[]): Blob {
  const esc = (s: string) => s.replace(/[\\()]/g, ' ');
  const body = lines.map((l, i) => `BT /F1 ${i === 0 ? 18 : 11} Tf 56 ${780 - i * 20} Td (${esc(l)}) Tj ET`).join('\n');
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>', `<< /Length ${body.length} >>\nstream\n${body}\nendstream`, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
  let out = '%PDF-1.4\n';
  const at: number[] = [];
  objs.forEach((o, i) => ((at[i] = out.length), (out += `${i + 1} 0 obj\n${o}\nendobj\n`)));
  const x = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${at.map((p) => `${String(p).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`;
  return new Blob([out], { type: 'application/pdf' });
}
