export type Range = 'today' | '7d' | '30d' | 'month';
export const RANGES: [Range, string][] = [
  ['today', 'Today'],
  ['7d', '7 days'],
  ['30d', '30 days'],
  ['month', 'This month'],
];

/** FR-410: 40% and above is Excellent, 25 to 39 is Approaching target, under 25 needs attention. */
export const RETENTION_TARGET = 40;
/** BRULE-ANL-002: system-defined, not configurable. */
export const SERVICE_FEE_CENTS = 200;
/** Orders slower than this are flagged red (FR-448). */
export const SLOW_MIN = 30;

export interface RetentionRow {
  storeId: string;
  name: string;
  /** Distinct customers with a completed order (FR-408). */
  customers: number;
  /** 2+ completed orders. */
  returning: number;
  /** Came back using a promotion. A customer who did both counts in both (FR-414). */
  withPromo: number;
  withoutPromo: number;
  /** Last month's figures for the same customers' group, so every number can show its change (FR-411). */
  prev: { customers: number; returning: number; withPromo: number; withoutPromo: number };
  /** Share of all customers who came back, for the last 8 weeks, oldest first, in percent. One line per promo group (FR-418). */
  weekly: number[];
  weeklyPromo: number[];
  weeklyFull: number[];
}
/** FR-412: which returning customers to look at. */
export type Segment = 'all' | 'promo' | 'full';
export interface RetentionReport {
  rows: RetentionRow[];
}

/** One calendar month of first-time customers and how many of them ordered again 1 to 5 months later. */
export interface Cohort {
  /** YYYY-MM of the first order. */
  month: string;
  size: number;
  /** Customers who ordered again, 1 to 5 months later. Null where that month has not happened yet. */
  again: (number | null)[];
}
export interface CohortReport {
  cohorts: Cohort[];
}
/** How the cohort first ordered. */
export type Acquisition = 'all' | 'promo' | 'full';

export type PayoutStatus = 'Pending' | 'Processing' | 'Paid';
export interface RevenueRow {
  storeId: string;
  name: string;
  orders: number;
  grossCents: number;
}
export interface RevenueReport {
  /** YYYY-MM */
  month: string;
  rows: RevenueRow[];
  payout: { status: PayoutStatus; date: string; accountLast4: string };
  /** Most recent months first. Net payout for the selected stores. */
  history: { month: string; orders: number; grossCents: number; netCents: number; status: PayoutStatus }[];
}

export interface FulfilmentRow {
  storeId: string;
  name: string;
  /** Average minutes. */
  total: number;
  prep: number;
  handoff: number;
  orders: number;
  /** Today's average total minutes per hour, 0 to 23. Null where nothing was collected. */
  hourly: (number | null)[];
  yesterdayTotal: number;
  yesterdayPrep: number;
  yesterdayHandoff: number;
}
export interface FulfilmentReport {
  rows: FulfilmentRow[];
}
