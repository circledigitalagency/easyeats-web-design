/**
 * Sample data. Replace with API calls (e.g. GET /dashboard?range=7d&store=...).
 * The Dashboard has no written requirements yet, so these shapes are proposals.
 */
export const RANGES = ['Today', 'Yesterday', 'Last 7 days', 'Last 30 days', 'Custom'] as const;
export type Range = (typeof RANGES)[number];

export const SALES_TREND = [
  { day: 'Mon', current: 1650, prior: 1480 },
  { day: 'Tue', current: 1820, prior: 1600 },
  { day: 'Wed', current: 1500, prior: 1300 },
  { day: 'Thu', current: 2050, prior: 1800 },
  { day: 'Fri', current: 1950, prior: 1700 },
  { day: 'Sat', current: 2200, prior: 1950 },
  { day: 'Sun', current: 1350, prior: 1150 },
];

export const CANCELLATIONS = { customer: 9, restaurant: 5 };

export const CANCELLATION_RATE_TREND = [
  { d: 1, v: 4.1 }, { d: 2, v: 3.8 }, { d: 3, v: 4.4 }, { d: 4, v: 4.9 },
  { d: 5, v: 4.6 }, { d: 6, v: 6.2 }, { d: 7, v: 5.7 },
];

export const TICKET = { average: 132, target: 150 };

export const LIVE_ORDERS = [
  { id: '4821', customer: 'Thandi N.', items: '2× Margherita, 1× Garlic bread', status: 'incoming', total: 132 },
  { id: '4820', customer: 'Sipho K.', items: '1× Pepperoni, 2× Cola', status: 'incoming', total: 118 },
  { id: '4817', customer: 'Aisha P.', items: '3× BBQ chicken', status: 'accepted', total: 245 },
  { id: '4815', customer: 'Johan V.', items: '1× Four cheese, 1× Salad', status: 'ready', total: 156 },
  { id: '4812', customer: 'Lerato M.', items: '2× Hawaiian', status: 'ready', total: 168 },
] as const;

export const TOP_ITEMS = [
  { name: 'Margherita', units: 64 },
  { name: 'Pepperoni', units: 52 },
  { name: 'BBQ chicken', units: 41 },
  { name: 'Garlic bread', units: 33 },
  { name: 'Four cheese', units: 27 },
];

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

/** 0 = none ... 5 = peak. Deterministic sample: lunch and dinner peaks, busier weekends. */
export function heatLevel(day: number, hour: number): number {
  let v = 0;
  if (hour >= 10 && hour <= 14) v = 1 + (hour === 12 ? 2 : hour === 11 || hour === 13 ? 1 : 0);
  if (hour >= 16 && hour <= 21) v = 2 + (hour === 19 ? 2 : hour === 18 || hour === 20 ? 1 : 0);
  if (day >= 4 && hour >= 7 && hour <= 9) v = 1;
  if (day >= 4 && hour >= 10) v += 1;
  if (day >= 5 && hour >= 17 && hour <= 20) v += 1;
  if (day >= 4 && hour === 22) v = 1;
  return Math.max(0, Math.min(5, v));
}

export const HEAT_COLORS = ['#F1EEE9', '#FCE8CC', '#F9D49F', '#F5B866', '#F28C28', '#C9702A'];
export const HEAT_NAMES = ['None', 'Quiet', 'Low', 'Moderate', 'Busy', 'Peak'];

/** Their API has no target yet. Used for the gauge. */
export const TICKET_TARGET = 150;
