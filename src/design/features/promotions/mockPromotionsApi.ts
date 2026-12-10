import { delay } from '../../lib/delay';
import { mockMenuApi } from '../menu/mockMenuApi';
import { percentageDiscountCents, redemptionRatePct, revenueImpactCents, roiPct } from './calc';
import { addDays, statusFor, todayISO } from './dates';
import type { PromotionsApi } from './promotionsApi';
import { validatePromotion } from './validate';
import { PromotionError, WHOLE_MENU, type Actor, type Promotion, type PromotionAnalytics, type PromotionInput } from './types';

const OWNER: Actor = { id: 'u1', name: 'Kagiso Mokoena', role: 'owner' };
const MANAGER: Actor = { id: 'u2', name: 'Thabo Nkosi', role: 'manager' };

const WEEKDAYS = [true, true, true, true, true, false, false];
const base: PromotionInput = { type: 'Percentage', name: '', pct: 10, minSpend: 0, buyX: 2, getY: 1, couponMode: 'shareable', code: '', limit: 200, days: WEEKDAYS, from: '12:00', until: '14:00', items: [WHOLE_MENU], appliesTo: 'all', start: '', end: '', audience: 'All customers', recurring: false, repeat: 'weekly', showOnWhatsApp: true };

type Row = Promotion & { deactivated?: boolean; codes?: string[] };

/** Seeds are relative to today so every status is always on show. */
import { newAccountDemo } from '../../lib/newAccount';
function seed(): Record<string, Row[]> {
  if (newAccountDemo()) return {};
  const t = todayISO();
  const p = (id: string, storeId: string, createdBy: Actor, status: 'live' | 'off', o: Partial<PromotionInput> & Pick<PromotionInput, 'name' | 'start' | 'end'>): Row => {
    const input = { ...base, appliesTo: o.items && !o.items.includes(WHOLE_MENU) ? ('categories' as const) : ('all' as const), ...o };
    const row = { ...input, id, storeId, createdBy, version: 1, status: 'Active' as const, deactivated: status === 'off' } as Row;
    row.status = statusFor(row, t);
    return row;
  };
  return {
    midrand: [
      p('p1', 'midrand', OWNER, 'live', { type: 'Percentage', name: 'Lunch Special 15% off', pct: 15, minSpend: 80, items: ['Pizzas'], start: addDays(t, -41), end: addDays(t, 19) }),
      p('p2', 'midrand', MANAGER, 'live', { type: 'Happy Hour', name: 'Weekday Happy Hour', pct: 20, items: ['Drinks', 'Sides'], start: addDays(t, -71), end: addDays(t, 50) }),
      p('p3', 'midrand', OWNER, 'live', { type: 'Coupon', name: 'WELCOME20', pct: 20, code: 'WELCOME20', limit: 500, audience: 'First-time customers', start: addDays(t, -88), end: addDays(t, 110) }),
      p('p4', 'midrand', MANAGER, 'live', { type: 'Buy X Get Y', name: 'Buy 2 Get 1 Free garlic bread', buyX: 2, getY: 1, items: ['Sides'], start: addDays(t, -32), end: addDays(t, 34) }),
      { ...p('p13', 'midrand', OWNER, 'live', { type: 'Coupon', name: 'Spring braai box (draft)', pct: 10, code: 'SPRING10', items: ['Combos'], start: addDays(t, 30), end: addDays(t, 60) }), draft: true, status: 'Draft' as const },
      p('p5', 'midrand', OWNER, 'live', { type: 'Percentage', name: 'Black Friday 25% off', pct: 25, minSpend: 150, items: ['Pizzas', 'Sides'], start: addDays(t, 16), end: addDays(t, 19) }),
      p('p6', 'midrand', OWNER, 'live', { type: 'Coupon', name: 'Summer Combo codes', pct: 15, couponMode: 'unique', limit: 120, items: ['Combos'], audience: 'Loyal customers (2+ orders)', start: addDays(t, 20), end: addDays(t, 81) }),
      p('p7', 'midrand', OWNER, 'live', { type: 'Percentage', name: 'Winter Warmers', pct: 12, items: ['Pizzas', 'Chicken'], start: addDays(t, -163), end: addDays(t, -71) }),
      p('p8', 'midrand', MANAGER, 'live', { type: 'Buy X Get Y', name: 'Heritage Day 2 for 1', buyX: 1, getY: 1, items: ['Pizzas'], start: addDays(t, -52), end: addDays(t, -47) }),
      p('p9', 'midrand', OWNER, 'off', { type: 'Percentage', name: 'Loyalty 10% off', pct: 10, audience: 'Loyal customers (2+ orders)', start: addDays(t, -133), end: addDays(t, 50) }),
    ],
    sandton: [
      p('p10', 'sandton', OWNER, 'live', { type: 'Percentage', name: 'Sandton Lunch 10% off', pct: 10, items: ['Pizzas'], start: addDays(t, -20), end: addDays(t, 40) }),
      p('p11', 'sandton', OWNER, 'live', { type: 'Coupon', name: 'SANDTON15', pct: 15, code: 'SANDTON15', limit: 300, start: addDays(t, 5), end: addDays(t, 60) }),
    ],
    rosebank: [p('p12', 'rosebank', OWNER, 'live', { type: 'Buy X Get Y', name: 'Rosebank 2 for 1 desserts', buyX: 1, getY: 1, items: ['Desserts'], start: addDays(t, -10), end: addDays(t, 20) })],
  };
}

let db = seed();
let n = 100;
const rows = (storeId: string) => (db[storeId] ??= []);
const out = (r: Row): Promotion => {
  const { deactivated: _d, codes: _c, ...rest } = r;
  return { ...rest, status: statusFor(r), days: [...r.days], items: [...r.items], createdBy: { ...r.createdBy } };
};

/** Test helper. */
export function resetMockPromotions() {
  db = seed();
  n = 100;
}

const mayChange = (actor: Actor, r: Row) => actor.role === 'owner' || r.createdBy.id === actor.id; // FR-235

function find(storeId: string, id: string): Row {
  const r = rows(storeId).find((x) => x.id === id);
  if (!r) throw new PromotionError('failed', 'Not found'); // a promotion from another store is simply not found (FR-228)
  return r;
}

/** FR-211: no duplicate among Active, Scheduled or Deactivated codes in the same store. */
const codeTaken = (storeId: string, code: string, exceptId?: string) => rows(storeId).some((r) => r.id !== exceptId && r.type === 'Coupon' && r.couponMode === 'shareable' && r.code === code && statusFor(r) !== 'Expired');

function randomCode(rng: () => number) {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 8 }, () => A[Math.floor(rng() * A.length)]).join('');
}

function prng(seedText: string) {
  let h = 2166136261;
  for (const ch of seedText) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => ((h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0) % 10000) / 10000;
}

export const mockPromotionsApi: PromotionsApi = {
  async list(storeId) {
    await delay();
    return rows(storeId).map(out);
  },

  async overview(storeId) {
    await delay(120);
    const all = rows(storeId).map(out);
    const day = (i: number) => {
      const d = new Date();
      d.setDate(d.getDate() - (29 - i));
      return d.toISOString().slice(0, 10);
    };
    const empty = all.length === 0;
    const live = all.filter((p) => p.status === 'Active').length;
    const wave = [3, 5, 4, 7, 9, 6, 4, 5, 8, 11, 9, 6, 5, 7, 10, 12, 9, 7, 6, 8, 11, 14, 12, 9, 7, 9, 12, 15, 11, 8];
    return {
      activePromotions: live,
      totalPromotions: all.length,
      monthlyRedemptions: empty ? 0 : wave.reduce((a, b) => a + b, 0),
      redemptionGrowth: empty ? 0 : 12,
      revenueImpact: empty ? 0 : 18450,
      revenueGrowth: empty ? 0 : 9,
      averageRoi: empty ? 0 : 142,
      roiGrowth: empty ? 0 : 6,
      redemptions: empty ? [] : wave.map((v, i) => ({ date: day(i), redemptions: v })),
      byType: empty ? [] : [{ type: 'Percentage', redemptions: 118 }, { type: 'Coupon', redemptions: 74 }, { type: 'Happy Hour', redemptions: 41 }, { type: 'Buy X Get Y', redemptions: 29 }],
      segments: empty ? [] : [{ name: 'All customers', value: 52, redemptions: 136 }, { name: 'First-time buyers', value: 24, redemptions: 63 }, { name: 'Loyal customers', value: 16, redemptions: 42 }, { name: 'VIP', value: 8, redemptions: 21 }],
      topRoi: empty ? [] : all.filter((p) => p.status !== 'Draft').slice(0, 5).map((p, i) => ({ name: p.name, type: p.type, status: p.status, roi: [310, 245, 180, 95, 40][i] ?? 0, revenue: [27880, 43125, 23520, 10920, 4200][i] ?? 0, redemptions: [520, 892, 645, 380, 140][i] ?? 0 })),
    };
  },

  async menuItems(storeId) {
    await delay(100);
    return (await mockMenuApi.load(storeId)).items.map((x) => ({ name: x.name, category: x.category ?? 'Other', price: x.sizes?.length ? Math.min(...x.sizes.map((z) => z.priceCents)) / 100 : 0 }));
  },

  async menuTargets(storeId) {
    await delay(100);
    return (await mockMenuApi.load(storeId)).categories;
  },

  async create(storeId, actor, input) {
    await delay(500);
    if (input.name.toLowerCase().includes('demo-fail')) throw new PromotionError('failed');
    if (Object.keys(validatePromotion(input)).length) throw new PromotionError('invalid');
    const menu = await mockMenuApi.load(storeId);
    const known = input.appliesTo === 'items' ? menu.items.map((x) => x.name) : menu.categories;
    if (input.items.some((i) => i !== WHOLE_MENU && !known.includes(i))) throw new PromotionError('invalid', 'Item not on this store menu'); // FR-253
    if (!input.draft && input.type === 'Coupon' && input.couponMode === 'shareable' && codeTaken(storeId, input.code)) throw new PromotionError('duplicate_code');
    const row: Row = { ...input, id: `p${++n}`, storeId, createdBy: actor, version: 1, status: 'Active' };
    row.status = statusFor(row);
    if (!input.draft && input.type === 'Coupon' && input.couponMode === 'unique') {
      const rng = prng(row.id);
      row.codes = Array.from({ length: input.limit }, () => randomCode(rng));
    }
    rows(storeId).unshift(row);
    return out(row);
  },

  async update(storeId, actor, id, version, input) {
    await delay(500);
    const r = find(storeId, id);
    if (!mayChange(actor, r)) throw new PromotionError('forbidden');
    const status = statusFor(r);
    if (status === 'Expired' || status === 'Deactivated') throw new PromotionError('locked'); // FR-236
    if (r.version !== version) throw new PromotionError('conflict');
    if (Object.keys(validatePromotion(input, { startLocked: status === 'Active' })).length) throw new PromotionError('invalid');
    if (!input.draft && input.type === 'Coupon' && input.couponMode === 'shareable' && codeTaken(storeId, input.code, id)) throw new PromotionError('duplicate_code');
    const keepStart = status === 'Active' ? r.start : input.start; // FR-239
    Object.assign(r, input, { draft: !!input.draft, start: keepStart, version: r.version + 1 });
    r.status = statusFor(r);
    return out(r);
  },

  async deactivate(storeId, actor, id) {
    await delay(300);
    const r = find(storeId, id);
    if (!mayChange(actor, r)) throw new PromotionError('forbidden');
    const status = statusFor(r);
    if (status === 'Expired') throw new PromotionError('locked');
    r.deactivated = true;
    r.version += 1;
    return out(r);
  },


  async downloadCodes(storeId, id) {
    await delay(300);
    const r = find(storeId, id);
    return r.codes ?? [];
  },

  async audienceSize(_storeId, g) {
    await delay(150);
    const f = (v: number, m: Record<number, number>) => m[v] ?? 1;
    let n = 640 * f(g.minSpend, { 500: 0.32, 1000: 0.14, 2500: 0.04 }) * f(g.minOrders, { 2: 0.6, 5: 0.28, 10: 0.1 });
    if (g.recency === 'recent30') n *= 0.55;
    if (g.recency === 'lapsed60') n *= 0.22;
    if (g.goodReviewers) n *= 0.7;
    return Math.round(n);
  },
  async analytics(storeId, id): Promise<PromotionAnalytics> {
    await delay(400);
    const r = find(storeId, id);
    const rng = prng(r.id);
    const t = todayISO();
    const last = t < r.end ? t : r.end;
    // Nothing to show before the start date. Otherwise a believable total for the days it has run (max 14 counted).
    const daysLive = r.start > last ? 0 : Math.min(14, Math.round((Date.parse(last) - Date.parse(r.start)) / 86_400_000) + 1);
    const redemptions = daysLive * (8 + Math.floor(rng() * 26)) * 2;
    const avgTicket = 12000 + Math.floor(rng() * 8000);
    const avgWithout = Math.round(avgTicket * 0.79);
    const revenue = redemptions * avgTicket;
    const baseline = Math.round(revenue * 0.78);
    const discount = r.type === 'Percentage' || r.type === 'Happy Hour' || r.type === 'Coupon' ? redemptions * percentageDiscountCents(avgTicket, r.pct) : redemptions * 4500;
    const totalOrders = Math.round(redemptions / (0.35 + rng() * 0.2));
    const first = 30 + Math.floor(rng() * 20);
    return {
      since: r.start,
      redemptions,
      redemptionRatePct: redemptionRatePct(redemptions, totalOrders),
      revenueCents: revenue,
      revenueImpactCents: revenueImpactCents(revenue, baseline),
      discountCents: discount,
      roiPct: roiPct(revenueImpactCents(revenue, baseline), discount),
      avgTicketCents: avgTicket,
      avgTicketWithoutCents: avgWithout,
      firstTimePct: first,
      returningPct: 100 - first,
      trend: Array.from({ length: daysLive }, (_, i) => Math.max(1, Math.round((redemptions / Math.max(daysLive, 1)) * (0.45 + rng() * 1.1) * (i % 7 === 2 || i % 7 === 3 ? 0.6 : 1)))),
      history: [
        { action: 'Created', by: r.createdBy.name, date: r.start, note: 'Pizza Palace' },
        ...(r.version > 1 ? [{ action: 'Updated', by: r.createdBy.name, date: todayISO(), note: 'Promotion details changed' }] : []),
      ],
    };
  },
};
