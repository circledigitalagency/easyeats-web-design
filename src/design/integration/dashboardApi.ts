import { mockDashboardApi } from '../features/dashboard/mockDashboardApi';
import type { DashboardApi } from '../features/dashboard/types';
import { defineFeatureApi } from './featureApi';
import { live } from './live/dashboard';
import { dashboardNeeds } from './needs';

export const dashboardApi: DashboardApi = defineFeatureApi<DashboardApi>('dashboard', 'Dashboard', mockDashboardApi, dashboardNeeds, live);
