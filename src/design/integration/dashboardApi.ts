import { defineFeatureApi } from './featureApi';
import { dashboardNeeds, type DashboardApi } from './needs';

/**
 * The dashboard still draws sample numbers (features/dashboard/data.ts). This registers what it needs so the
 * "API needed" tag can list it. When the widgets are switched to these calls, add the live methods in
 * integration/live/dashboard.ts and pass them here.
 */
const sample = () => Promise.resolve(null);
export const dashboardApi: DashboardApi = defineFeatureApi('dashboard', 'Dashboard', { summary: sample, sales: sample, orders: sample, ticketSize: sample, cancellations: sample }, dashboardNeeds);
