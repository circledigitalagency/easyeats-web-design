import { CANCELLATION_RATE_TREND, CANCELLATIONS, SALES_TREND, TICKET, heatLevel } from './data';
import type { DashboardApi } from './types';

const day = (i: number) => {
  const d = new Date();
  d.setDate(d.getDate() - (6 - i));
  return d.toISOString().slice(0, 10);
};

/** Sample numbers in the shape their endpoints return. */
export const mockDashboardApi: DashboardApi = {
  async exportReport() {
    // No file until their backend has the export, so a download can never carry made-up numbers.
    throw new Error('Export is not connected yet.');
  },
  async summary() {
    return {
      sales: { value: 12480, change: 14.2 },
      orderVolume: { value: 247, change: 8.6 },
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
    return { avgTicketSize: TICKET.average, dailyTrend: SALES_TREND.map((r, i) => ({ date: day(i), avg: Math.round(r.current / 14) })), priorTrend: [] };
  },
  async cancellations() {
    return { byParty: { ...CANCELLATIONS, unknown: 0 }, rateTrend: CANCELLATION_RATE_TREND.map((r, i) => ({ date: day(i), rate: r.v })) };
  },
};
