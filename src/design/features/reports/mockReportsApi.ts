import { newAccountDemo } from '../../lib/newAccount';
import { delay } from '../../lib/delay';
import { todayISO } from '../promotions/dates';
import type { ReportsApi } from './reportsApi';
import { SERVICE_FEE_CENTS, type Acquisition, type PayoutStatus, type Range } from './types';

interface Base {
  name: string;
  customers: number;
  returning: number;
  withPromo: number;
  withoutPromo: number;
  trendPts: number;
  grossCents: number;
  orders: number;
  prep: number;
  handoff: number;
  yesterday: number;
  yPrep: number;
  yHandoff: number;
  hourly: (number | null)[];
}
const N = null;
const BASE: Record<string, Base> = {
  midrand: {
    name: 'Pizza Palace Midrand', customers: 462, returning: 232, withPromo: 128, withoutPromo: 152, trendPts: 2.1, grossCents: 5_510_000, orders: 412, prep: 16, handoff: 8, yesterday: 25.4, yPrep: 16.8, yHandoff: 8.6,
    hourly: [N, N, N, N, N, N, N, N, N, 22, 24, 27, 31, 33, 28, 24, 23, 26, 29, 32, 27, 24, N, N],
  },
  sandton: {
    name: 'Pizza Palace Sandton', customers: 371, returning: 158, withPromo: 92, withoutPromo: 114, trendPts: 0.6, grossCents: 4_964_000, orders: 336, prep: 18, handoff: 9, yesterday: 27.9, yPrep: 18.4, yHandoff: 9.5,
    hourly: [N, N, N, N, N, N, N, N, N, 24, 25, 28, 30, 32, 29, 26, 25, 27, 30, 31, 28, 26, N, N],
  },
  rosebank: {
    name: 'Pizza Palace Rosebank', customers: 246, returning: 87, withPromo: 48, withoutPromo: 56, trendPts: -1.4, grossCents: 2_624_000, orders: 218, prep: 19, handoff: 10, yesterday: 29.1, yPrep: 19.6, yHandoff: 9.5,
    hourly: [N, N, N, N, N, N, N, N, N, 26, 27, 29, 32, 34, 31, 28, 27, 29, 32, 33, 30, 28, N, N],
  },
};

const WEEK_SHAPE = [-5.3, -4.0, -4.7, -2.9, -1.6, -2.3, -0.8, 0];
const SCALE: Record<Range, number> = { today: 0.04, '7d': 0.25, '30d': 1, month: 0.8 };
const NONE = (b: Base): Base => ({ ...b, customers: 0, returning: 0, withPromo: 0, withoutPromo: 0, trendPts: 0, grossCents: 0, orders: 0, prep: 0, handoff: 0, yesterday: 0, yPrep: 0, yHandoff: 0, hourly: b.hourly.map(() => null) });
const base = (id: string) => (newAccountDemo() ? NONE(BASE[id] ?? BASE.midrand) : (BASE[id] ?? BASE.midrand));
const monthKey = (iso: string) => iso.slice(0, 7);
const lastDay = (ym: string) => {
  const [y, m] = ym.split('-').map(Number);
  return `${ym}-${String(new Date(y, m, 0).getDate()).padStart(2, '0')}`;
};
/** Deterministic wobble so past months differ a little. */
const monthFactor = (ym: string) => {
  const [y, m] = ym.split('-').map(Number);
  return 0.86 + (((y * 12 + m) * 7) % 6) * 0.03;
};
const payoutStatus = (ym: string): PayoutStatus => {
  const today = todayISO();
  const cur = monthKey(today);
  if (ym < cur) return 'Paid';
  return today === lastDay(ym) ? 'Processing' : 'Pending';
};

export const mockReportsApi: ReportsApi = {
  async retention(storeIds, range) {
    await delay(350);
    const k = SCALE[range];
    return {
      rows: storeIds.map((id) => {
        const b = base(id);
        const rate = b.customers ? b.returning / b.customers : 0;
        const customers = b.customers ? Math.max(10, Math.round(b.customers * k)) : 0;
        const returning = Math.round(customers * rate);
        const promoShare = b.returning ? b.withPromo / b.returning : 0;
        const fullShare = b.returning ? b.withoutPromo / b.returning : 0;
        const withPromo = Math.round(returning * promoShare);
        const withoutPromo = Math.round(returning * fullShare);
        const prevCustomers = Math.round(customers * 0.96);
        const prevReturning = Math.round(prevCustomers * (rate - b.trendPts / 100));
        const line = (share: number, damp: number) => WEEK_SHAPE.map((d) => Math.max(0, rate * 100 * share + d * damp + b.trendPts * 0.3 * share));
        return {
          storeId: id,
          name: b.name,
          customers,
          returning,
          withPromo,
          withoutPromo,
          prev: { customers: prevCustomers, returning: prevReturning, withPromo: Math.round(prevReturning * promoShare * 0.97), withoutPromo: Math.round(prevReturning * fullShare * 1.02) },
          weekly: line(1, 1),
          weeklyPromo: line(promoShare, 0.6),
          weeklyFull: line(fullShare, 0.7),
        };
      }),
    };
  },

  async cohorts(storeIds, acquisition: Acquisition) {
    await delay(350);
    const cur = monthKey(todayISO());
    const sizeK = acquisition === 'promo' ? 0.45 : acquisition === 'full' ? 0.55 : 1;
    const holdK = acquisition === 'promo' ? 0.78 : acquisition === 'full' ? 1.18 : 1;
    const curve = [0.31, 0.24, 0.2, 0.17, 0.15];
    const cohorts = Array.from({ length: 6 }, (_, i) => {
      const [y, mo] = cur.split('-').map(Number);
      const month = new Date(Date.UTC(y, mo - 1 - i, 1)).toISOString().slice(0, 7);
      let size = 0;
      const again = [0, 1, 2, 3, 4].map(() => 0);
      for (const id of storeIds) {
        const b = base(id);
        const sz = Math.round((b.customers / 6) * monthFactor(month) * sizeK);
        size += sz;
        curve.forEach((c, k) => {
          const wobble = 0.9 + (((month.charCodeAt(6) + k * 3 + id.length) % 5) * 0.05);
          again[k] += Math.round(sz * c * holdK * wobble);
        });
      }
      // Month k has only happened for cohorts at least k months old.
      return { month, size, again: again.map((v, k) => (i > k ? v : null)) };
    });
    return { cohorts };
  },

  async revenue(storeIds, month) {
    await delay(350);
    const f = monthFactor(month);
    const rows = storeIds.map((id) => {
      const b = base(id);
      return { storeId: id, name: b.name, orders: Math.round(b.orders * f), grossCents: Math.round(b.grossCents * f) };
    });
    const history = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)) - 1 - i, 1));
      const ym = d.toISOString().slice(0, 7);
      const ff = monthFactor(ym);
      const orders = storeIds.reduce((a, id) => a + Math.round(base(id).orders * ff), 0);
      const gross = storeIds.reduce((a, id) => a + Math.round(base(id).grossCents * ff), 0);
      return { month: ym, orders, grossCents: gross, netCents: gross - orders * SERVICE_FEE_CENTS, status: payoutStatus(ym) };
    });
    return { month, rows, payout: { status: payoutStatus(month), date: lastDay(month), accountLast4: '4821' }, history };
  },

  async fulfilment(storeIds, range) {
    await delay(350);
    const k = SCALE[range];
    return {
      rows: storeIds.map((id) => {
        const b = base(id);
        return { storeId: id, name: b.name, total: b.prep + b.handoff, prep: b.prep, handoff: b.handoff, orders: b.orders ? Math.max(5, Math.round(b.orders * k)) : 0, hourly: b.hourly.slice(), yesterdayTotal: b.yesterday, yesterdayPrep: b.yPrep, yesterdayHandoff: b.yHandoff };
      }),
    };
  },
};
