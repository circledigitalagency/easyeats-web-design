import api from '../../../lib/api';
import type { PromotionsApi } from '../../features/promotions/promotionsApi';
import { TYPE_PRESET } from '../../features/promotions/presets';
import { AUDIENCES, WHOLE_MENU, type AppliesTo, PromotionError, type Actor, type Audience, type PromoStatus, type PromoType, type Promotion, type PromotionInput } from '../../features/promotions/types';

/** Their promotion, as /api/promotions returns it and accepts it. */
interface ApiPromotion {
  id: number | string;
  title?: string;
  description?: string;
  franchiseId?: number | string;
  segmentRules?: import('../../features/promotions/types').CustomGroup | null;
  franchise?: { id?: number | string };
  type?: string;
  discountValue?: number;
  minSpend?: number;
  fixedPrice?: number | null;
  couponCode?: string | null;
  buyQuantity?: number | null;
  getQuantity?: number | null;
  categoryIds?: string[];
  specificItemIds?: string[];
  startDate?: string;
  endDate?: string;
  startTime?: string;
  endTime?: string;
  recurring?: boolean;
  recurrencePattern?: string | null;
  segment?: string;
  appliesTo?: string;
  whatsappVisible?: boolean;
  status?: string;
  version?: number;
  usageLimit?: number | null;
  createdByName?: string;
}

const TYPE_FROM: Record<string, PromoType> = { PERCENTAGE: 'Percentage', HAPPY_HOUR: 'Happy Hour', COUPON_CODE: 'Coupon', COUPON_CODE_PERCENTAGE: 'Coupon', BUY_X_GET_Y: 'Buy X Get Y' };
const TYPE_TO = (t: PromoType) => ({ Percentage: 'PERCENTAGE', 'Happy Hour': 'HAPPY_HOUR', Coupon: 'COUPON_CODE_PERCENTAGE', 'Buy X Get Y': 'BUY_X_GET_Y' })[t];
const SEGMENT: [string, Audience][] = [['ALL', AUDIENCES[0]], ['FIRST_TIME', AUDIENCES[1]], ['LOYAL', AUDIENCES[2]], ['VIP', AUDIENCES[3]], ['CUSTOM', AUDIENCES[4]]];

function statusOf(s?: string): PromoStatus {
  const v = String(s ?? '').toUpperCase();
  if (v === 'DRAFT') return 'Draft';
  if (v === 'SCHEDULED') return 'Scheduled';
  if (v === 'EXPIRED') return 'Expired';
  if (v.includes('DEACTIVATED') || v === 'INACTIVE') return 'Deactivated';
  return 'Active';
}

export function toPromotion(p: ApiPromotion, storeId: string, by?: Actor): Promotion {
  const type = TYPE_FROM[String(p.type ?? '').toUpperCase()] ?? 'Percentage';
  const applies = String(p.appliesTo ?? 'ALL_ITEMS').toUpperCase();
  const appliesTo: AppliesTo = applies === 'SPECIFIC_ITEMS' && p.specificItemIds?.length ? 'items' : applies === 'CATEGORIES' && p.categoryIds?.length ? 'categories' : 'all';
  const picked = appliesTo === 'items' ? p.specificItemIds : p.categoryIds;
  return {
    id: String(p.id),
    storeId,
    status: statusOf(p.status),
    createdBy: by ?? { id: '', name: p.createdByName ?? '', role: 'owner' },
    version: p.version ?? 1,
    type,
    name: p.title ?? '',
    description: p.description ?? '',
    image: TYPE_PRESET[type],
    pct: Number(p.discountValue ?? 0),
    minSpend: Number(p.minSpend ?? 0),
    buyX: Number(p.buyQuantity ?? 0),
    getY: Number(p.getQuantity ?? 0),
    couponMode: 'shareable',
    code: p.couponCode ?? '',
    limit: Number(p.usageLimit ?? 0),
    days: [true, true, true, true, true, true, true], // their API has no days of the week
    from: (p.startTime ?? '00:00').slice(0, 5),
    until: (p.endTime ?? '23:59').slice(0, 5),
    appliesTo,
    items: appliesTo === 'all' ? [WHOLE_MENU] : (picked as string[]).map(String),
    start: String(p.startDate ?? '').slice(0, 10),
    end: String(p.endDate ?? '').slice(0, 10),
    audience: SEGMENT.find(([k]) => k === p.segment)?.[1] ?? AUDIENCES[0],
    custom: p.segmentRules ?? undefined,
    recurring: Boolean(p.recurring),
    repeat: String(p.recurrencePattern ?? '').toUpperCase() === 'MONTHLY' ? 'monthly' : 'weekly',
    showOnWhatsApp: p.whatsappVisible !== false,
  };
}

const storeOf = (p: ApiPromotion): string => String(p.franchiseId ?? p.franchise?.id ?? '');

const payload = (storeId: string, i: PromotionInput, status = i.draft ? 'DRAFT' : 'ACTIVE') => {
  const whole = i.appliesTo === 'all' || i.items.includes(WHOLE_MENU) || i.items.length === 0;
  return {
    title: i.name,
    description: i.description?.trim() ?? '',
    franchiseId: Number(storeId),
    type: TYPE_TO(i.type),
    discountValue: i.type === 'Buy X Get Y' ? 0 : i.pct,
    minSpend: i.minSpend || 0,
    maxDiscount: null,
    fixedPrice: null,
    couponCode: i.type === 'Coupon' ? i.code || null : null,
    buyQuantity: i.type === 'Buy X Get Y' ? i.buyX : null,
    getQuantity: i.type === 'Buy X Get Y' ? i.getY : null,
    freeItemIds: [],
    categoryIds: !whole && i.appliesTo === 'categories' ? i.items : [],
    specificItemIds: !whole && i.appliesTo === 'items' ? i.items : [],
    startDate: i.start,
    endDate: i.end,
    startTime: i.type === 'Happy Hour' ? i.from : '00:00',
    endTime: i.type === 'Happy Hour' ? i.until : '23:59',
    recurring: i.recurring,
    recurrencePattern: i.recurring ? i.repeat.toUpperCase() : null,
    segment: SEGMENT.find(([, a]) => a === i.audience)?.[0] ?? 'ALL',
    segmentRules: i.audience === 'Custom group' ? i.custom : undefined,
    appliesTo: whole ? 'ALL_ITEMS' : i.appliesTo === 'items' ? 'SPECIFIC_ITEMS' : 'CATEGORIES',
    whatsappVisible: i.showOnWhatsApp,
    usageLimit: i.limit || null,
    status,
  };
};

const fail = (e: unknown): never => {
  const r = (e as { response?: { status?: number; data?: { message?: string } } }).response;
  const msg = String(r?.data?.message ?? '');
  if (r?.status === 403) throw new PromotionError('forbidden', msg);
  if (r?.status === 409) throw new PromotionError(/code/i.test(msg) ? 'duplicate_code' : 'conflict', msg);
  if (r?.status === 400 || r?.status === 422) throw new PromotionError('invalid', msg);
  throw new PromotionError('failed', msg);
};

const list = (storeId: string): Promise<Promotion[]> =>
  api.get('/api/promotions').then((r) => (Array.isArray(r.data) ? (r.data as ApiPromotion[]).filter((p) => !storeOf(p) || storeOf(p) === String(storeId)).map((p) => toPromotion(p, storeId)) : []));

const TYPE_LABEL: Record<string, string> = { PERCENTAGE: 'Percentage', HAPPY_HOUR: 'Happy Hour', COUPON_CODE: 'Coupon', COUPON_CODE_PERCENTAGE: 'Coupon', BUY_X_GET_Y: 'Buy X Get Y' };
const SEGMENT_LABEL: Record<string, string> = { ALL: 'All customers', FIRST_TIME: 'First-time buyers', LOYAL: 'Loyal customers', VIP: 'VIP' };
const nice = (map: Record<string, string>, v: unknown) => map[String(v ?? '').toUpperCase()] ?? String(v ?? '');
const arr = <T,>(x: unknown): T[] => (Array.isArray(x) ? (x as T[]) : []);

export const live: Partial<PromotionsApi> = {
  list,
  async overview(storeId) {
    const params = { franchiseId: storeId };
    const [o, r, t, s, top] = await Promise.all(
      ['overview', 'redemptions', 'performance-by-type', 'segments', 'top-roi'].map((k) => api.get(`/api/promotions/analytics/${k}`, { params }).then((x) => x.data)),
    );
    const n = (v: unknown) => Number(v ?? 0);
    return {
      activePromotions: n(o?.activePromotions),
      totalPromotions: n(o?.totalPromotions),
      monthlyRedemptions: n(o?.monthlyRedemptions),
      redemptionGrowth: n(o?.redemptionGrowth),
      revenueImpact: n(o?.revenueImpact),
      revenueGrowth: n(o?.revenueGrowth),
      averageRoi: n(o?.averageRoi),
      roiGrowth: n(o?.roiGrowth),
      redemptions: arr<{ date: string; redemptions: number }>(r),
      byType: arr<{ type: string; redemptions: number }>(t).map((x) => ({ type: nice(TYPE_LABEL, x.type), redemptions: n(x.redemptions) })),
      segments: arr<{ name: string; value: number; redemptions?: number }>(s).map((x) => ({ name: nice(SEGMENT_LABEL, x.name), value: n(x.value), redemptions: n(x.redemptions) })),
      topRoi: arr<Record<string, unknown>>(top).map((x) => ({ name: String(x.title ?? x.name ?? ''), type: nice(TYPE_LABEL, x.type), status: String(x.status ?? ''), roi: n(x.roi), revenue: n(x.revenue), redemptions: n(x.redemptions) })),
    };
  },
  async menuTargets(storeId) {
    const res = await api.get(`/api/franchises/${storeId}/menus`);
    const items = (Array.isArray(res.data) ? res.data : (res.data?.menus ?? [])) as Record<string, unknown>[];
    const names = items.map((m) => String(m.categoryName ?? m.category_name ?? (m.category as { categoryName?: string; name?: string } | undefined)?.categoryName ?? (m.category as { name?: string } | undefined)?.name ?? m.category ?? '')).filter(Boolean);
    return [...new Set(names)];
  },
  async menuItems(storeId) {
    const res = await api.get(`/api/franchises/${storeId}/menus`);
    const items = (Array.isArray(res.data) ? res.data : (res.data?.menus ?? [])) as Record<string, unknown>[];
    const seen = new Set<string>();
    return items
      .map((m) => ({
        name: String(m.itemName ?? m.item_name ?? m.name ?? ''),
        category: String(m.categoryName ?? m.category_name ?? (m.category as { categoryName?: string; name?: string } | undefined)?.categoryName ?? (m.category as { name?: string } | undefined)?.name ?? m.category ?? 'Other'),
        price: Number(m.price ?? m.basePrice ?? m.itemPrice ?? 0),
      }))
      .filter((m) => m.name && !seen.has(m.name) && !!seen.add(m.name));
  },
  async create(storeId, actor, input) {
    try {
      const res = await api.post('/api/promotions', payload(storeId, input));
      return toPromotion({ ...payload(storeId, input), ...(res.data?.promotion ?? res.data ?? {}) } as unknown as ApiPromotion, storeId, actor);
    } catch (e) {
      return fail(e);
    }
  },
  async update(storeId, actor, id, _version, input) {
    try {
      const res = await api.put(`/api/promotions/${id}`, payload(storeId, input));
      return toPromotion({ ...payload(storeId, input), id, ...(res.data?.promotion ?? res.data ?? {}) } as unknown as ApiPromotion, storeId, actor);
    } catch (e) {
      return fail(e);
    }
  },
  async deactivate(storeId, _actor, id) {
    try {
      await api.delete(`/api/promotions/${id}`);
    } catch (e) {
      return fail(e);
    }
    const all = await list(storeId);
    const found = all.find((p) => p.id === String(id));
    if (!found) throw new PromotionError('failed');
    return { ...found, status: 'Deactivated' };
  },
};
