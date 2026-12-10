import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../lib/delay', () => ({ delay: () => Promise.resolve() }));
vi.mock('../menu/mockMenuApi', () => ({ mockMenuApi: { load: async () => ({ categories: ['Pizzas', 'Sides', 'Drinks'], items: [{ name: 'Margherita Pizza' }, { name: 'Chips' }] }) } }));

import { freeItems, percentageDiscountCents, redemptionRatePct, revenueImpactCents, roiPct } from './calc';
import { addDays, statusFor, summarizeDays, todayISO } from './dates';
import { mockPromotionsApi as api, resetMockPromotions } from './mockPromotionsApi';
import { previewBody, tags } from './summary';
import { validatePromotion } from './validate';
import { AUDIENCE_LABEL, AUDIENCES, describeGroup, PromotionError, WHOLE_MENU, type Actor, type PromotionInput } from './types';

const owner: Actor = { id: 'u1', name: 'Kagiso Mokoena', role: 'owner' };
const manager: Actor = { id: 'u2', name: 'Thabo Nkosi', role: 'manager' };
const other: Actor = { id: 'u9', name: 'Other Manager', role: 'manager' };
const t = todayISO();

const pct = (o: Partial<PromotionInput> = {}): PromotionInput => ({ type: 'Percentage', name: 'Test', pct: 10, minSpend: 0, buyX: 2, getY: 1, couponMode: 'shareable', code: '', limit: 200, days: [true, true, true, true, true, false, false], from: '12:00', until: '14:00', items: ['Pizzas'], appliesTo: 'categories', start: t, end: addDays(t, 7), audience: 'All customers', recurring: false, repeat: 'weekly', showOnWhatsApp: true, ...o });

beforeEach(() => resetMockPromotions());

describe('the maths (FR-204, 215, 231 to 233)', () => {
  it('never discounts more than the order', () => {
    expect(percentageDiscountCents(10000, 15)).toBe(1500);
    expect(percentageDiscountCents(10000, 100)).toBe(10000);
    expect(percentageDiscountCents(10000, 150)).toBe(10000);
  });
  it('gives floor(qty / X) * Y free', () => {
    expect(freeItems(5, 2, 1)).toBe(2);
    expect(freeItems(1, 2, 1)).toBe(0);
    expect(freeItems(3, 1, 1)).toBe(3);
  });
  it('rate and ROI return 0 when the divisor is zero', () => {
    expect(redemptionRatePct(5, 0)).toBe(0);
    expect(roiPct(1000, 0)).toBe(0);
    expect(redemptionRatePct(25, 100)).toBe(25);
    expect(roiPct(15000, 10000)).toBe(50);
    expect(revenueImpactCents(120, 100)).toBe(20);
  });
});

describe('status from dates (FR-218, 219, BR-P-068)', () => {
  it('is Scheduled, Active, Expired or Deactivated', () => {
    expect(statusFor({ start: addDays(t, 1), end: addDays(t, 5) })).toBe('Scheduled');
    expect(statusFor({ start: addDays(t, -1), end: addDays(t, 5) })).toBe('Active');
    expect(statusFor({ start: addDays(t, -5), end: t })).toBe('Active'); // the end day counts
    expect(statusFor({ start: addDays(t, -5), end: addDays(t, -1) })).toBe('Expired');
    expect(statusFor({ start: addDays(t, -1), end: addDays(t, 5), deactivated: true })).toBe('Deactivated');
  });
});

describe('days summary', () => {
  it('reads naturally', () => {
    expect(summarizeDays([true, true, true, true, true, false, false])).toBe('Mon–Fri');
    expect(summarizeDays([true, true, true, true, true, true, true])).toBe('Every day');
    expect(summarizeDays([true, false, true, false, false, true, false])).toBe('Mon, Wed, Sat');
    expect(summarizeDays([false, false, false, false, false, true, true])).toBe('Sat, Sun');
  });
});

describe('validation', () => {
  it('accepts a good promotion', () => expect(validatePromotion(pct())).toEqual({}));
  it('discount is above 0 and at most 100 (FR-203)', () => {
    expect(validatePromotion(pct({ pct: 0 })).pct).toBeTruthy();
    expect(validatePromotion(pct({ pct: 101 })).pct).toBeTruthy();
    expect(validatePromotion(pct({ pct: NaN })).pct).toBeTruthy();
    expect(validatePromotion(pct({ pct: 100 })).pct).toBeUndefined();
  });
  it('minimum spend cannot be negative (FR-226)', () => expect(validatePromotion(pct({ minSpend: -1 })).minSpend).toBeTruthy());
  it('dates: not in the past, end strictly after start (FR-216, 217)', () => {
    expect(validatePromotion(pct({ start: addDays(t, -1) })).start).toBeTruthy();
    expect(validatePromotion(pct({ start: addDays(t, -1) }), { startLocked: true }).start).toBeUndefined();
    expect(validatePromotion(pct({ end: t })).end).toBeTruthy();
  });
  it('happy hour needs a day and an end time after the start (FR-205, 207)', () => {
    const hh = (o: Partial<PromotionInput>) => pct({ type: 'Happy Hour', ...o });
    expect(validatePromotion(hh({ days: Array(7).fill(false) })).days).toBeTruthy();
    expect(validatePromotion(hh({ from: '14:00', until: '12:00' })).from).toBeTruthy();
    expect(validatePromotion(hh({})).from).toBeUndefined();
  });
  it('coupon codes are 5 to 20 capitals or digits (FR-210)', () => {
    const c = (code: string) => validatePromotion(pct({ type: 'Coupon', code })).code;
    expect(c('abc')).toBeTruthy();
    expect(c('ABCD')).toBeTruthy();
    expect(c('WELCOME 20')).toBeTruthy();
    expect(c('A'.repeat(21))).toBeTruthy();
    expect(c('WELCOME20')).toBeUndefined();
  });
  it('buy X get Y needs whole numbers of 1 or more (FR-214)', () => {
    const b = (o: Partial<PromotionInput>) => validatePromotion(pct({ type: 'Buy X Get Y', ...o }));
    expect(b({ buyX: 0 }).buyX).toBeTruthy();
    expect(b({ getY: 1.5 }).getY).toBeTruthy();
    expect(b({ buyX: 2, getY: 1 })).toEqual({});
  });
  it('wants a name of at most 40 characters and at least one item', () => {
    expect(validatePromotion(pct({ name: ' ' })).name).toBeTruthy();
    expect(validatePromotion(pct({ name: 'x'.repeat(41) })).name).toBeTruthy();
    expect(validatePromotion(pct({ items: [] })).items).toBeTruthy();
  });
});

describe('summary text', () => {
  it('writes what the customer reads', () => {
    expect(previewBody(pct({ pct: 25, minSpend: 150, items: ['Pizzas', 'Sides'] }))).toBe('25% off Pizzas, Sides when you spend R150 or more.');
    expect(previewBody(pct({ type: 'Buy X Get Y', buyX: 2, getY: 1, items: ['Sides'] }))).toBe('Buy 2 get 1 free on Sides.');
    expect(previewBody(pct({ type: 'Coupon', code: 'WELCOME20', pct: 20 }))).toBe('Use code WELCOME20 for 20% off.');
    expect(previewBody(pct({ type: 'Happy Hour', pct: 20, items: ['Drinks'] }))).toBe('20% off Drinks, Mon–Fri, 12:00–14:00.');
    expect(tags(pct({ type: 'Happy Hour' }))).toContain('Mon–Fri 12:00–14:00');
  });
});

describe('listing is store scoped (BR-P-062, FR-228)', () => {
  it('never returns another store', async () => {
    const mid = await api.list('midrand');
    const sand = await api.list('sandton');
    expect(mid.every((p) => p.storeId === 'midrand')).toBe(true);
    expect(sand.every((p) => p.storeId === 'sandton')).toBe(true);
    expect(mid.map((p) => p.id).some((id) => sand.map((s) => s.id).includes(id))).toBe(false);
  });
  it('shows every status in the demo data', async () => {
    const statuses = new Set((await api.list('midrand')).map((p) => p.status));
    expect([...statuses].sort()).toEqual(['Active', 'Deactivated', 'Draft', 'Expired', 'Scheduled']);
  });
});

describe('drafts and applies-to', () => {
  it('a draft only needs a name and is not live until published', async () => {
    expect(validatePromotion(pct({ name: '', draft: true }))).toHaveProperty('name');
    expect(validatePromotion(pct({ draft: true, pct: NaN, items: [], appliesTo: 'categories', start: '', end: '' }))).toEqual({});
    const d = await api.create('midrand', manager, pct({ name: 'Later', draft: true, pct: NaN, items: [], appliesTo: 'categories' }));
    expect(d.status).toBe('Draft');
    const live = await api.update('midrand', manager, d.id, d.version, pct({ name: 'Later', draft: false }));
    expect(live.status).toBe('Active');
  });
  it('categories and specific items need at least one pick, all items does not', () => {
    expect(validatePromotion(pct({ appliesTo: 'categories', items: [] }))).toHaveProperty('items');
    expect(validatePromotion(pct({ appliesTo: 'items', items: [] }))).toHaveProperty('items');
    expect(validatePromotion(pct({ appliesTo: 'all', items: [WHOLE_MENU] }))).toEqual({});
  });
  it('specific items are checked against the menu items', async () => {
    const picks = await api.menuItems('midrand');
    const names = picks.map((x) => x.name);
    expect(names.length).toBeGreaterThan(0);
    expect(picks[0]).toMatchObject({ category: expect.any(String), price: expect.any(Number) });
    await expect(api.create('midrand', manager, pct({ appliesTo: 'items', items: [names[0]] }))).resolves.toBeTruthy();
    await expect(api.create('midrand', manager, pct({ appliesTo: 'items', items: ['Not on the menu'] }))).rejects.toMatchObject({ code: 'invalid' });
  });
});

describe('creating', () => {
  it('links the creator and starts at version 1', async () => {
    const p = await api.create('midrand', manager, pct({ name: 'Mine' }));
    expect(p.createdBy.id).toBe('u2');
    expect(p.version).toBe(1);
    expect(p.status).toBe('Active');
  });
  it('is Scheduled when it starts in the future', async () => {
    expect((await api.create('midrand', owner, pct({ start: addDays(t, 3), end: addDays(t, 9) }))).status).toBe('Scheduled');
  });
  it('rejects bad input on the server too', async () => {
    await expect(api.create('midrand', owner, pct({ pct: 0 }))).rejects.toMatchObject({ code: 'invalid' });
  });
  it('only accepts categories from this store (FR-253)', async () => {
    await expect(api.create('midrand', owner, pct({ items: ['Moon food'] }))).rejects.toMatchObject({ code: 'invalid' });
    await expect(api.create('midrand', owner, pct({ items: [WHOLE_MENU] }))).resolves.toBeTruthy();
  });
  it('blocks a duplicate coupon code at the same store, but not at another (FR-211)', async () => {
    const coupon = pct({ type: 'Coupon', code: 'WELCOME20' }); // seeded at midrand
    await expect(api.create('midrand', owner, coupon)).rejects.toMatchObject({ code: 'duplicate_code' });
    await expect(api.create('rosebank', owner, coupon)).resolves.toBeTruthy();
  });
  it('generates the unique codes', async () => {
    const p = await api.create('midrand', owner, pct({ type: 'Coupon', couponMode: 'unique', limit: 25 }));
    const codes = await api.downloadCodes('midrand', p.id);
    expect(codes).toHaveLength(25);
    expect(new Set(codes).size).toBeGreaterThan(20);
  });
});

describe('editing and deactivating', () => {
  it('lets the creator or an owner, but not another manager (FR-235)', async () => {
    const mine = await api.create('midrand', manager, pct({ name: 'Mine' }));
    await expect(api.update('midrand', other, mine.id, 1, pct({ name: 'Hijack' }))).rejects.toMatchObject({ code: 'forbidden' });
    await expect(api.update('midrand', manager, mine.id, 1, pct({ name: 'Mine v2' }))).resolves.toMatchObject({ version: 2 });
    await expect(api.update('midrand', owner, mine.id, 2, pct({ name: 'Owner edit' }))).resolves.toMatchObject({ version: 3 });
    await expect(api.deactivate('midrand', other, mine.id)).rejects.toMatchObject({ code: 'forbidden' });
  });
  it('refuses to edit an Expired promotion (FR-236)', async () => {
    await expect(api.update('midrand', owner, 'p7', 1, pct())).rejects.toMatchObject({ code: 'locked' });
  });
  it('detects a clashing edit (FR-251)', async () => {
    const p = await api.create('midrand', owner, pct());
    await api.update('midrand', owner, p.id, 1, pct({ name: 'First' }));
    await expect(api.update('midrand', owner, p.id, 1, pct({ name: 'Second' }))).rejects.toMatchObject({ code: 'conflict' });
  });
  it('keeps the start date of an Active promotion (FR-239)', async () => {
    const p = await api.create('midrand', owner, pct());
    const edited = await api.update('midrand', owner, p.id, 1, pct({ start: addDays(t, 2), end: addDays(t, 20) }));
    expect(edited.start).toBe(t);
    expect(edited.end).toBe(addDays(t, 20));
  });
  it('deactivates at once and for good (FR-238)', async () => {
    const d = await api.deactivate('midrand', owner, 'p1');
    expect(d.status).toBe('Deactivated');
    await expect(api.update('midrand', owner, 'p1', d.version, pct())).rejects.toMatchObject({ code: 'locked' });
    await expect(api.deactivate('midrand', owner, 'p7')).rejects.toBeInstanceOf(PromotionError); // expired
  });
  it('does not find another store\'s promotion', async () => {
    await expect(api.deactivate('midrand', owner, 'p10')).rejects.toBeInstanceOf(PromotionError);
  });
});

describe('analytics', () => {
  it('returns consistent KPIs', async () => {
    const a = await api.analytics('midrand', 'p1');
    expect(a.redemptions).toBeGreaterThan(0);
    expect(a.firstTimePct + a.returningPct).toBe(100);
    expect(a.discountCents).toBeGreaterThan(0);
  });
  it('is empty before a promotion starts', async () => {
    const a = await api.analytics('midrand', 'p5'); // Black Friday, scheduled
    expect(a.redemptions).toBe(0);
  });
});

describe('segment labels', () => {
  it('names every segment the way the dropdown shows it', () => {
    expect(AUDIENCES.map((a) => AUDIENCE_LABEL[a])).toEqual(['All Customers', 'First-Time Buyers', 'Loyal/Repeat Customers', 'VIP', 'Custom group']);
  });
  it('describes a custom group and refuses one with no rules', () => {
    expect(describeGroup({ minSpend: 1000, minOrders: 5, recency: 'recent30', goodReviewers: true })).toBe('Customers who spent over R1\u00a0000, 5+ orders, ordered in the last 30 days, rated you 4+ stars');
    expect(validatePromotion(pct({ audience: 'Custom group', custom: { minSpend: 0, minOrders: 0, recency: 'any', goodReviewers: false } })).audience).toBeTruthy();
    expect(validatePromotion(pct({ audience: 'Custom group', custom: { minSpend: 500, minOrders: 0, recency: 'any', goodReviewers: false } })).audience).toBeUndefined();
  });
});

describe('recurring and WhatsApp display', () => {
  it('shows both in the tags only when they are not the default', () => {
    expect(tags(pct())).not.toContain('Hidden on WhatsApp');
    expect(tags(pct({ showOnWhatsApp: false, recurring: true, repeat: 'monthly' }))).toEqual(expect.arrayContaining(['Hidden on WhatsApp', 'Repeats monthly']));
  });
});
