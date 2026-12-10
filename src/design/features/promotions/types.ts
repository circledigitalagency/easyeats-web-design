export const PROMO_TYPES = ['Percentage', 'Happy Hour', 'Coupon', 'Buy X Get Y'] as const;
export type PromoType = (typeof PROMO_TYPES)[number];

export const PROMO_STATUSES = ['Active', 'Scheduled', 'Draft', 'Expired', 'Deactivated'] as const;
export type PromoStatus = (typeof PROMO_STATUSES)[number];

/** BR-P-061 lists four segments. The design only showed three, High-Spend is added so the form matches the requirement. */
export const AUDIENCES = ['All customers', 'First-time customers', 'Loyal customers (2+ orders)', 'High-spend customers (over R500)'] as const;
export const REPEATS = ['weekly', 'monthly'] as const;
export type Repeat = (typeof REPEATS)[number];

export type Audience = (typeof AUDIENCES)[number];

/** How each segment is named on screen. The stored value stays the same. */
export const AUDIENCE_LABEL: Record<Audience, string> = {
  'All customers': 'All Customers',
  'First-time customers': 'First-Time Buyers',
  'Loyal customers (2+ orders)': 'Loyal/Repeat Customers',
  'High-spend customers (over R500)': 'VIP',
};

/** One menu item a promotion can apply to. Price is in rand, the lowest size. */
export interface MenuPick {
  name: string;
  category: string;
  price: number;
}

/** What the promotion applies to: the whole menu, whole categories, or chosen items. */
export const APPLIES_TO = ['all', 'categories', 'items'] as const;
export type AppliesTo = (typeof APPLIES_TO)[number];
export const APPLIES_TO_LABEL: Record<AppliesTo, { label: string; help: string }> = {
  all: { label: 'All items', help: 'Everything on the menu.' },
  categories: { label: 'Categories', help: 'Every item in the categories you pick.' },
  items: { label: 'Specific items', help: 'Only the items you pick.' },
};

/** What each group means, shown under the choice so nobody has to guess who "VIP" is. */
export const AUDIENCE_HELP: Record<Audience, string> = {
  'All customers': 'Everyone who orders from you.',
  'First-time customers': 'Customers who have never ordered from you before.',
  'Loyal customers (2+ orders)': 'Customers who have ordered from you at least twice.',
  'High-spend customers (over R500)': 'Your biggest spenders: customers whose orders with you add up to more than R500.',
};

export type CouponMode = 'shareable' | 'unique';

export const WHOLE_MENU = 'Whole menu';
export const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export const NAME_MAX = 40;
export const DESCRIPTION_MAX = 120;

/** A ready-made picture by id, or one the owner uploaded. */
export type PromoImage = { kind: 'preset'; id: string } | { kind: 'upload'; url: string };

/** What the owner decides. Money is whole rands because that is how the form and WhatsApp show it. */
export interface PromotionInput {
  type: PromoType;
  name: string;
  /** A line of detail shown under the name. Optional. */
  description?: string;
  /** Percentage, Happy Hour and Coupon. */
  pct: number;
  /** Percentage and Coupon. 0 means no minimum (FR-226). */
  minSpend: number;
  buyX: number;
  getY: number;
  couponMode: CouponMode;
  /** Shareable coupons only. Uppercase A-Z, 0-9, 5 to 20 long (FR-210). */
  code: string;
  /** Shareable: redemption limit. Unique: how many codes to generate. */
  limit: number;
  /** Happy Hour. Monday first. */
  days: boolean[];
  from: string; // "HH:MM"
  until: string;
  /** Category names or item names, or [WHOLE_MENU]. Must belong to this store (FR-253). */
  items: string[];
  appliesTo: AppliesTo;
  /** Saved for later: only the name is needed, and it is not live until it is published. */
  draft?: boolean;
  start: string; // "YYYY-MM-DD"
  end: string;
  audience: Audience;
  /** Runs again after the end date, every week or every month. */
  recurring: boolean;
  repeat: Repeat;
  /** Listed in the customer's Promos menu on WhatsApp. Off keeps it usable but hidden. */
  showOnWhatsApp: boolean;
  image?: PromoImage;
}

export interface Actor {
  id: string;
  name: string;
  role: 'owner' | 'manager' | 'sales' | 'admin';
}

export interface Promotion extends PromotionInput {
  id: string;
  storeId: string;
  /** Worked out by the server from the dates and the deactivated flag. Scheduled -> Active -> Expired (FR-218, FR-219). */
  status: PromoStatus;
  createdBy: Actor;
  /** Optimistic locking: send it back with an edit, a mismatch means somebody else saved first (FR-251). */
  version: number;
}

export interface PromotionAnalytics {
  since: string;
  redemptions: number;
  /** FR-231 */
  redemptionRatePct: number;
  revenueCents: number;
  /** FR-232 */
  revenueImpactCents: number;
  discountCents: number;
  /** FR-233 */
  roiPct: number;
  avgTicketCents: number;
  avgTicketWithoutCents: number;
  firstTimePct: number;
  returningPct: number;
  /** Redemptions per day since it started (most recent 14 days). */
  trend: number[];
  /** Created, edited and deactivated, oldest first. */
  history: { action: string; by: string; date: string; note?: string }[];
}

/** Everything on the Analytics tab. Matches their /api/promotions/analytics/* calls, joined together. */
export interface PromotionsOverview {
  activePromotions: number;
  totalPromotions: number;
  monthlyRedemptions: number;
  redemptionGrowth: number;
  /** Rand */
  revenueImpact: number;
  revenueGrowth: number;
  averageRoi: number;
  roiGrowth: number;
  redemptions: { date: string; redemptions: number }[];
  byType: { type: string; redemptions: number }[];
  segments: { name: string; value: number; redemptions?: number }[];
  topRoi: { name: string; type: string; status: string; roi: number; revenue: number; redemptions: number }[];
}

export type PromotionErrorCode =
  | 'duplicate_code' // FR-211
  | 'locked' // FR-236, FR-237: expired
  | 'conflict' // FR-251
  | 'forbidden' // FR-235, FR-264 (403)
  | 'invalid'
  | 'failed';

export class PromotionError extends Error {
  constructor(
    public code: PromotionErrorCode,
    message?: string,
  ) {
    super(message ?? code);
  }
}
