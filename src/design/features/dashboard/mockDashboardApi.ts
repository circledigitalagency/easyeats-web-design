import { CANCELLATION_RATE_TREND, CANCELLATIONS, SALES_TREND, TICKET, heatLevel } from './data';
import type { DashboardApi } from './types';
import { newAccountDemo } from '../../lib/newAccount';

const day = (i: number) => {
  const d = new Date();
  d.setDate(d.getDate() - (6 - i));
  return d.toISOString().slice(0, 10);
};

const samplePromo = {
  overallRoi: 500,
  roiChange: 12,
  totalAdSpend: 1250,
  totalRevenue: 7500,
  promotions: [
    { name: 'Lunch special 20% off', status: 'EXPIRED', roi: 150, adSpend: 500, revenue: 5000, redemptions: 25, funnel: [9800, 4900, 2100, 980, 520] },
    { name: 'Welcome15', status: 'EXPIRED', roi: 80, adSpend: 300, revenue: 2500, redemptions: 15, funnel: [7200, 3100, 1450, 710, 380] },
    { name: 'Happy hour wings', status: 'EXPIRED', roi: 0, adSpend: 0, revenue: 0, redemptions: 0 },
    { name: 'Oktoberfest', status: 'DEACTIVATED', roi: 0, adSpend: 0, revenue: 0, redemptions: 0 },
  ],
};
/** Sample numbers in the shape their endpoints return. */
const sampleDashboardApi: DashboardApi = {
  async promotions() {
    return samplePromo;
  },
  async summary(p) {
    // Each franchise sells a different amount, so the leaderboard has something to rank.
    const k = ({ midrand: 1, sandton: 0.82, rosebank: 0.54 } as Record<string, number>)[p?.franchiseId ?? ''] ?? 1;
    return {
      sales: { value: Math.round(12480 * k), change: 14.2 },
      orderVolume: { value: Math.round(247 * k), change: 8.6 },
      ticketSize: { value: TICKET.average, change: -2.1 },
      cancelledOrders: { count: 14, rate: 5.7, change: 0.9, health: 'AMBER' },
    };
  },
  async sales() {
    return {
      dailyTrend: SALES_TREND.map((r, i) => ({ date: day(i), sales: r.current })),
      priorTrend: SALES_TREND.map((r, i) => ({ date: day(i), sales: r.prior })),
    };
  },
  async orders() {
    return {
      dailyVolume: SALES_TREND.map((r, i) => ({ date: day(i), count: Math.round(r.current / 55) })),
      // Sunday first, like theirs. Our sample helper counts Monday first.
      heatmap: Array.from({ length: 7 }, (_, wd) => Array.from({ length: 24 }, (_, h) => heatLevel((wd + 6) % 7, h) * 3)),
    };
  },
  async ticketSize() {
    return {
      avgTicketSize: TICKET.average,
      dailyTrend: SALES_TREND.map((r, i) => ({ date: day(i), avg: Math.round(r.current / 14) })),
      priorTrend: SALES_TREND.map((r, i) => ({ date: day(i), avg: Math.round(r.prior / 14) })),
      categoryBreakdown: [
        { category: 'Burgers', avgTicket: 117.62, orderCount: 63, contribution: 60.9 },
        { category: 'Chicken', avgTicket: 122.85, orderCount: 28, contribution: 28.3 },
        { category: 'Pizza', avgTicket: 126.66, orderCount: 6, contribution: 6.2 },
        { category: 'Combos', avgTicket: 274.99, orderCount: 1, contribution: 2.3 },
        { category: 'Drinks', avgTicket: 25, orderCount: 4, contribution: 0.8 },
      ],
    };
  },
  async cancellations() {
    return { byParty: { ...CANCELLATIONS, unknown: 0 }, rateTrend: CANCELLATION_RATE_TREND.map((r, i) => ({ date: day(i), rate: r.v })) };
  },
};


const none = (i: number) => ({ date: day(i) });
/** A restaurant with no orders yet: every figure is zero. */
const emptyDashboardApi: DashboardApi = {
  async promotions() {
    return { overallRoi: 0, roiChange: 0, totalAdSpend: 0, totalRevenue: 0, promotions: [] };
  },
  async summary() {
    return { sales: { value: 0, change: 0 }, orderVolume: { value: 0, change: 0 }, ticketSize: { value: 0, change: 0 }, cancelledOrders: { count: 0, rate: 0, change: 0, health: 'GREEN' } };
  },
  async sales() {
    const t = Array.from({ length: 7 }, (_, i) => ({ ...none(i), sales: 0 }));
    return { dailyTrend: t, priorTrend: t };
  },
  async orders() {
    return { dailyVolume: Array.from({ length: 7 }, (_, i) => ({ ...none(i), count: 0 })), heatmap: Array.from({ length: 7 }, () => Array.from({ length: 24 }, () => 0)) };
  },
  async ticketSize() {
    const t = Array.from({ length: 7 }, (_, i) => ({ ...none(i), avg: 0 }));
    return { avgTicketSize: 0, dailyTrend: t, priorTrend: t };
  },
  async cancellations() {
    return { byParty: { customer: 0, restaurant: 0, unknown: 0 }, rateTrend: Array.from({ length: 7 }, (_, i) => ({ ...none(i), rate: 0 })) };
  },
};

const current = () => (newAccountDemo() ? emptyDashboardApi : sampleDashboardApi);
export const mockDashboardApi: DashboardApi = {
  summary: (p) => current().summary(p),
  sales: (p) => current().sales(p),
  orders: (p) => current().orders(p),
  ticketSize: (p) => current().ticketSize(p),
  cancellations: (p) => current().cancellations(p),
  promotions: (p) => current().promotions(p),
};
