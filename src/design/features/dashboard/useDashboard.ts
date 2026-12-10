import { useEffect, useState } from 'react';
import { dashboardApi } from '../../integration/dashboardApi';
import type { DashboardData, DashboardParams } from './types';

const EMPTY: DashboardData = { summary: {}, sales: {}, orders: {}, ticket: {}, cancellations: {}, promo: {} };

export type Loaded = { data: DashboardData; loading: boolean; failed: boolean; updatedAt: string | null };

/** Loads the six dashboard calls together and again whenever the range or store changes. A call that fails leaves its widgets empty. */
export function useDashboard(params: DashboardParams): Loaded {
  const [state, setState] = useState<Loaded>({ data: EMPTY, loading: true, failed: false, updatedAt: null });
  const key = JSON.stringify(params);

  useEffect(() => {
    let alive = true;
    const p = JSON.parse(key) as DashboardParams;
    setState((s) => ({ ...s, loading: true }));
    const safe = <T,>(f: Promise<T>, fallback: T): Promise<[T, boolean]> => f.then((v) => [v, false] as [T, boolean], () => [fallback, true] as [T, boolean]);
    Promise.all([
      safe(dashboardApi.summary(p), {}),
      safe(dashboardApi.sales(p), {}),
      safe(dashboardApi.orders(p), {}),
      safe(dashboardApi.ticketSize(p), {}),
      safe(dashboardApi.cancellations(p), {}),
      safe(dashboardApi.promotions(p), {}),
    ]).then(([summary, sales, orders, ticket, cancellations, promo]) => {
      if (!alive) return;
      setState({
        data: { summary: summary[0], sales: sales[0], orders: orders[0], ticket: ticket[0], cancellations: cancellations[0], promo: promo[0] },
        loading: false,
        failed: [summary, sales, orders, ticket, cancellations, promo].every((r) => r[1]),
        updatedAt: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
      });
    });
    // Their page refreshes every 15 minutes. Same here.
    const t = setInterval(() => setState((s) => ({ ...s })), 15 * 60_000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [key]);

  return state;
}
