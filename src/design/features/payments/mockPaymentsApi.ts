import { newAccountDemo } from '../../lib/newAccount';
import { delay } from '../../lib/delay';
import { todayISO } from '../promotions/dates';
import type { PaymentsApi } from './paymentsApi';
import { nextPeriodStart, netCents, payoutSummary, vatOn, weeklyPeriods } from './calc';
import { CYCLES, PLATFORM_FEE_CENTS, PaymentsError, type Banking, type Invoice, type PayoutCycle, type PayoutOrder, type Period } from './types';

const STORES: Record<string, string> = { midrand: 'Midrand', sandton: 'Sandton Central', rosebank: 'Rosebank Mall' };
const NAMES = ['Lerato M.', 'Sipho K.', 'Aisha P.', 'Johan V.', 'Naledi D.', 'Pieter B.', 'Zanele N.', 'Imran S.', 'Thandi R.', 'Chris W.'];
const DAY = 86_400_000;

/** Small repeatable random numbers, so the same period always shows the same orders. */
function rng(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => ((h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0) / 4294967296);
}

/** `cycle` is undefined until someone picks one, so a new account starts with none chosen and everyone else starts on weekly. */
const cycleState = { cycle: undefined as PayoutCycle | undefined, pending: null as Banking['pending'] };
const activeCycle = (): PayoutCycle | null => cycleState.cycle ?? (newAccountDemo() ? null : 'weekly');
export const resetMockPayments = () => {
  cycleState.cycle = undefined;
  cycleState.pending = null;
};

function ordersFor(period: Period, storeId: string, today: string): PayoutOrder[] {
  if (newAccountDemo()) return [];
  const r = rng(`${period.id}|${storeId}`);
  const count = 14 + Math.floor(r() * 9);
  const rate = CYCLES[activeCycle() ?? 'weekly'].ratePct / 100;
  const startMs = new Date(`${period.from}T00:00:00Z`).getTime();
  const out: PayoutOrder[] = [];
  for (let i = 0; i < count; i++) {
    const at = new Date(startMs + Math.floor(r() * 7) * DAY + (8 + Math.floor(r() * 13)) * 3_600_000 + Math.floor(r() * 60) * 60_000);
    if (at.toISOString().slice(0, 10) > today) continue;
    const gross = 4500 + Math.floor(r() * 38000);
    const refunded = r() < 0.08;
    out.push({
      id: `${storeId}-${period.id}-${i}`,
      ref: `WA-${100 + Math.floor(r() * 900)}`,
      at: at.toISOString(),
      customer: NAMES[Math.floor(r() * NAMES.length)],
      storeId,
      storeName: STORES[storeId] ?? storeId,
      grossCents: gross,
      platformCents: PLATFORM_FEE_CENTS,
      gatewayCents: Math.round(gross * rate),
      deliveryCents: r() < 0.25 ? 2000 : 0,
      status: refunded ? 'refunded' : period.open ? 'pending' : 'paid',
    });
  }
  return out.sort((a, b) => b.at.localeCompare(a.at));
}

const INVOICES: Invoice[] = [
  { id: 'i3', number: 'INV-2026-0010', periodLabel: 'October 2026', issued: '2026-11-01', due: '2026-11-30', netCents: 184210, vatCents: vatOn(184210), totalCents: 184210 + vatOn(184210), status: 'unpaid' },
  { id: 'i2', number: 'INV-2026-0009', periodLabel: 'September 2026', issued: '2026-10-01', due: '2026-10-31', netCents: 171540, vatCents: vatOn(171540), totalCents: 171540 + vatOn(171540), status: 'paid' },
  { id: 'i1', number: 'INV-2026-0008', periodLabel: 'August 2026', issued: '2026-09-01', due: '2026-09-30', netCents: 158900, vatCents: vatOn(158900), totalCents: 158900 + vatOn(158900), status: 'paid' },
];

const payDate = (p: Period) => p.to;

export const mockPaymentsApi: PaymentsApi = {
  async periods() {
    await delay();
    return weeklyPeriods(todayISO());
  },

  async payouts(storeIds, periodId) {
    await delay();
    const today = todayISO();
    const period = weeklyPeriods(today, 8).find((p) => p.id === periodId) ?? weeklyPeriods(today)[0];
    const orders = storeIds.flatMap((s) => ordersFor(period, s, today)).sort((a, b) => b.at.localeCompare(a.at));
    return { period, payDate: payDate(period), orders };
  },

  async invoices(_storeId) {
    await delay();
    return (newAccountDemo() ? [] : INVOICES).map((i) => ({ ...i }));
  },

  async banking(_storeId) {
    await delay();
    return banking();
  },

  async scheduleCycle(_storeId, cycle) {
    await delay(500);
    const now = activeCycle();
    if (cycle === now) throw new PaymentsError('same_cycle');
    // The first choice takes effect straight away: there is nothing to wait for.
    if (now === null) cycleState.cycle = cycle;
    else cycleState.pending = { cycle, effective: nextPeriodStart(todayISO()) };
    return banking();
  },

  async cancelCycleChange(_storeId) {
    await delay();
    if (!cycleState.pending) throw new PaymentsError('no_pending');
    cycleState.pending = null;
    return banking();
  },
};

function banking(): Banking {
  const today = todayISO();
  const [current, previous] = weeklyPeriods(today, 2);
  const all = Object.keys(STORES);
  const total = (p: Period) => payoutSummary(all.flatMap((s) => ordersFor(p, s, today))).netCents;
  return {
    account: { bankName: 'First National Bank', country: 'South Africa', accountLast4: '5678', branchCode: '250655', accountType: 'Cheque', verifiedOn: '2026-01-15' },
    lastPayout: newAccountDemo() ? null : { date: payDate(previous), cents: all.flatMap((s) => ordersFor(previous, s, today)).filter((o) => o.status === 'paid').reduce((a, o) => a + netCents(o), 0) },
    nextPayout: { date: payDate(current), cents: total(current) },
    cycle: activeCycle(),
    pending: cycleState.pending ? { ...cycleState.pending } : null,
  };
}
