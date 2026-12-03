import { defineFeatureApi } from '../../integration/featureApi';
import { live } from '../../integration/live/reports';
import { reportsNeeds } from '../../integration/needs';
import { mockReportsApi } from './mockReportsApi';
import type { ReportsApi } from './reportsApi';

/** Live where the backend has the call, sample data where it does not. See src/design/integration. */
export const reportsApi: ReportsApi = defineFeatureApi('reports', 'Reports', mockReportsApi, reportsNeeds, live);
