import { beforeEach, describe, expect, it, vi } from 'vitest';
import { pageList } from './parts';

vi.mock('../../lib/delay', () => ({ delay: () => Promise.resolve() }));

import { todayISO } from '../promotions/dates';
import { invoiceSummary, netCents, nextPeriodStart, payoutSummary, periodStart, vatOn, weeklyPeriods } from './calc';
import { mockPaymentsApi as api, resetMockPayments } from './mockPaymentsApi';
import { PaymentsError, type PayoutOrder } from './types';

const order = (o: Partial<PayoutOrder>): PayoutOrder => ({ id: 'x', ref: 'WA-1', at: '2026-11-20T10:00:00Z', customer: 'A B.', storeId: 'midrand', storeName: 'Midrand', grossCents: 10000, platformCents: 200, gatewayCents: 150, deliveryCents: 0, status: 'paid', ...o });

describe('periods', () => {
  it('weeks run Thursday to Wednesday', () => {
    expect(periodStart('2026-11-21')).toBe('2026-11-19'); // Saturday
    expect(periodStart('2026-11-19')).toBe('2026-11-19'); // the Thursday itself
    expect(periodStart('2026-11-25')).toBe('2026-11-19'); // the Wednesday it is paid
    const [open, last] = weeklyPeriods('2026-11-21');
    expect(open).toMatchObject({ from: '2026-11-19', to: '2026-11-25', open: true });
    expect(last).toMatchObject({ from: '2026-11-12', to: '2026-11-18', open: false });
    expect(nextPeriodStart('2026-11-21')).toBe('2026-11-26');
  });
});

describe('money', () => {
  it('refunded orders are not charged and not paid', () => {
    expect(netCents(order({}))).toBe(9650);
    expect(netCents(order({ status: 'refunded' }))).toBe(0);
    const s = payoutSummary([order({}), order({ deliveryCents: 2000 }), order({ status: 'refunded' })]);
    expect(s).toEqual({ orders: 2, refunded: 1, grossCents: 20000, feesCents: 2700, netCents: 17300 });
  });
  it('adds VAT and sums the invoice cards', () => {
    expect(vatOn(10000)).toBe(1500);
    const s = invoiceSummary(
      [
        { id: '1', number: 'a', periodLabel: '', issued: '2026-10-01', due: '', netCents: 100, vatCents: 15, totalCents: 115, status: 'paid' },
        { id: '2', number: 'b', periodLabel: '', issued: '2026-11-01', due: '', netCents: 200, vatCents: 30, totalCents: 230, status: 'unpaid' },
        { id: '3', number: 'c', periodLabel: '', issued: '2025-11-01', due: '', netCents: 400, vatCents: 60, totalCents: 460, status: 'paid' },
      ],
      '2026',
    );
    expect(s).toEqual({ outstandingCents: 230, paidYtdCents: 115, vatCents: 45 });
  });
});

describe('payments api', () => {
  beforeEach(resetMockPayments);

  it('shows the same orders every time, only for the stores asked', async () => {
    const [open] = await api.periods();
    const a = await api.payouts(['midrand'], open.id);
    const b = await api.payouts(['midrand'], open.id);
    expect(a.orders.map((o) => o.id)).toEqual(b.orders.map((o) => o.id));
    expect(a.orders.every((o) => o.storeId === 'midrand')).toBe(true);
    expect(a.orders.every((o) => o.status !== 'paid')).toBe(true); // the open period is not paid yet
    const both = await api.payouts(['midrand', 'sandton'], open.id);
    expect(both.orders.length).toBeGreaterThan(a.orders.length);
  });

  it('closed periods are paid', async () => {
    const closed = (await api.periods())[1];
    const r = await api.payouts(['midrand'], closed.id);
    expect(r.orders.every((o) => o.status === 'paid' || o.status === 'refunded')).toBe(true);
    expect(r.payDate).toBe(closed.to);
  });

  it('schedules a cycle change for the next period and can cancel it', async () => {
    expect((await api.banking('midrand')).pending).toBeNull();
    const b = await api.scheduleCycle('midrand', 'monthly');
    expect(b.cycle).toBe('weekly');
    expect(b.pending).toEqual({ cycle: 'monthly', effective: nextPeriodStart(todayISO()) });
    expect((await api.cancelCycleChange('midrand')).pending).toBeNull();
    await expect(api.cancelCycleChange('midrand')).rejects.toMatchObject({ code: 'no_pending' });
    await expect(api.scheduleCycle('midrand', 'weekly')).rejects.toBeInstanceOf(PaymentsError);
  });

  it('only the last four digits of the account ever leave the api', async () => {
    const b = await api.banking('midrand');
    expect(Object.values(b.account).join(' ')).not.toMatch(/\d{9,}/);
    expect(b.account.accountLast4).toHaveLength(4);
  });
});

describe('page numbers', () => {
  it('shows every page when there are few', () => {
    expect(pageList(1, 3)).toEqual([1, 2, 3]);
  });
  it('keeps the first, last and neighbours, and marks the gaps', () => {
    expect(pageList(1, 9)).toEqual([1, 2, 'gap', 9]);
    expect(pageList(5, 9)).toEqual([1, 'gap', 4, 5, 6, 'gap', 9]);
    expect(pageList(9, 9)).toEqual([1, 'gap', 8, 9]);
  });
});
