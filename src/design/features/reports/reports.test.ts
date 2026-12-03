import { describe, expect, it, vi } from 'vitest';
vi.mock('../../lib/delay', () => ({ delay: () => Promise.resolve() }));
import { cohortSummary, fulfilmentSummary, lastMonths, retentionSummary, revenueSummary } from './calc';
import { mockReportsApi as api } from './mockReportsApi';

const ALL = ['midrand', 'sandton', 'rosebank'];

describe('retention', () => {
  it('rate is returning over unique customers, with the badge bands', async () => {
    const s = retentionSummary((await api.retention(['midrand'], '30d')).rows);
    expect(s.customers).toBe(462);
    expect(s.returning).toBe(232);
    expect(s.rate).toBeCloseTo(50.2, 1);
    expect(s.badge).toBe('Excellent');
    const low = retentionSummary((await api.retention(['rosebank'], '30d')).rows);
    expect(low.rate).toBeCloseTo(35.4, 1);
    expect(low.badge).toBe('Getting there');
  });
  it('promo groups can overlap, so they may add up to more than the returning total', async () => {
    const s = retentionSummary((await api.retention(ALL, '30d')).rows);
    expect(s.withPromo + s.withoutPromo).toBeGreaterThan(s.returning);
  });
  it('the promo toggle changes the count and rate but never the unique customers (FR-415, FR-416)', async () => {
    const rows = (await api.retention(ALL, '30d')).rows;
    const all = retentionSummary(rows, 'all');
    const promo = retentionSummary(rows, 'promo');
    const full = retentionSummary(rows, 'full');
    expect(promo.customers).toBe(all.customers);
    expect(full.customers).toBe(all.customers);
    expect(promo.count).toBe(all.withPromo);
    expect(full.count).toBe(all.withoutPromo);
    expect(promo.rate).toBeLessThan(all.rate);
  });
  it('every figure carries a change vs last month (FR-411)', async () => {
    const s = retentionSummary((await api.retention(ALL, '30d')).rows, 'all');
    expect(s.countDelta).not.toBe(0);
    expect(s.customersDelta).toBeGreaterThan(0);
    expect(Number.isFinite(s.trendPts)).toBe(true);
    expect(s.weeklyPromo).toHaveLength(8);
    expect(s.weeklyFull).toHaveLength(8);
  });
  it('a shorter range has fewer customers but a similar rate', async () => {
    const a = retentionSummary((await api.retention(ALL, '30d')).rows);
    const b = retentionSummary((await api.retention(ALL, '7d')).rows);
    expect(b.customers).toBeLessThan(a.customers);
    expect(Math.abs(b.rate - a.rate)).toBeLessThan(1);
  });
});

describe('cohorts', () => {
  it('six months, newest first, and a month that has not happened yet is empty', async () => {
    const { cohorts } = await api.cohorts(ALL, 'all');
    expect(cohorts).toHaveLength(6);
    expect(cohorts[0].again.every((v) => v === null)).toBe(true);
    expect(cohorts[1].again[0]).not.toBeNull();
    expect(cohorts[1].again[1]).toBeNull();
    expect(cohorts[5].again.every((v) => v !== null)).toBe(true);
  });
  it('the average is weighted by cohort size and customers drop off over time', async () => {
    const s = cohortSummary((await api.cohorts(ALL, 'all')).cohorts);
    expect(s.avgMonth1).toBeGreaterThan(20);
    expect(s.curve[0] as number).toBeGreaterThan(s.curve[4] as number);
    expect(s.best?.month).not.toBe(s.worst?.month);
  });
  it('customers who started with a promotion come back less often than those who did not', async () => {
    const promo = cohortSummary((await api.cohorts(ALL, 'promo')).cohorts).avgMonth1 as number;
    const full = cohortSummary((await api.cohorts(ALL, 'full')).cohorts).avgMonth1 as number;
    expect(promo).toBeLessThan(full);
  });
});

describe('revenue', () => {
  it('fees are R2 per order and net is sales minus fees', async () => {
    const r = await api.revenue(ALL, '2026-11');
    const s = revenueSummary(r.rows);
    expect(s.feesCents).toBe(s.orders * 200);
    expect(s.netCents).toBe(s.grossCents - s.feesCents);
    expect(s.ratePct).toBeGreaterThan(0);
  });
  it('payout is Pending this month and Paid for past months, history is six months, newest first', async () => {
    const cur = lastMonths(new Date().toISOString().slice(0, 10))[0];
    const now = await api.revenue(ALL, cur);
    expect(['Pending', 'Processing']).toContain(now.payout.status);
    expect(now.history).toHaveLength(6);
    expect(now.history[0].month).toBe(cur);
    expect(now.payout.accountLast4).toHaveLength(4);
    const old = await api.revenue(ALL, '2026-01');
    expect(old.payout.status).toBe('Paid');
  });
  it('history net matches the headline net for the selected month', async () => {
    const r = await api.revenue(ALL, '2026-09');
    expect(r.history[0].netCents).toBe(revenueSummary(r.rows).netCents);
  });
  it('payout history carries orders, sales, fees and net that add up', async () => {
    const r = await api.revenue(ALL, '2026-09');
    for (const h of r.history) expect(h.netCents).toBe(h.grossCents - h.orders * 200);
  });
  it('last 12 months, newest first', () => {
    const m = lastMonths('2026-11-12');
    expect(m).toHaveLength(12);
    expect(m[0]).toBe('2026-11');
    expect(m[11]).toBe('2025-12');
  });
});

describe('fulfilment', () => {
  it('total is prep plus handoff, weighted by orders across stores', async () => {
    const s = fulfilmentSummary((await api.fulfilment(ALL, '30d')).rows);
    expect(s.prep + s.handoff).toBeCloseTo(s.total, 5);
    expect(s.hourly).toHaveLength(24);
    expect(s.hourly[3]).toBeNull();
    expect(s.hourly[13]).toBeGreaterThan(30);
  });
  it('prep and handoff each carry yesterday for comparison', async () => {
    const s = fulfilmentSummary((await api.fulfilment(ALL, '30d')).rows);
    expect(s.yesterdayPrep + s.yesterdayHandoff).toBeCloseTo(s.yesterday, 0);
  });
});
