import api from '../../../lib/api';
import type { DashboardApi, DashboardParams } from '../../features/dashboard/types';

/** Their six dashboard endpoints, called the way their Analytics page calls them. */
const get = <T,>(path: string) => (p: DashboardParams): Promise<T> => {
  const params: Record<string, unknown> = { days: p.days };
  if (p.franchiseId) params.franchiseId = p.franchiseId;
  if (p.startDate && p.endDate) Object.assign(params, { startDate: p.startDate, endDate: p.endDate });
  return api.get(path, { params }).then((r) => r.data as T);
};

export const live: Partial<DashboardApi> = {
  summary: get('/api/dashboard/summary'),
  sales: get('/api/dashboard/sales'),
  orders: get('/api/dashboard/orders'),
  ticketSize: get('/api/dashboard/ticket-size'),
  cancellations: get('/api/dashboard/cancellations'),
  promotions: get('/api/dashboard/promotions'),
};
