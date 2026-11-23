import { USE_MOCKS } from '../../lib/config';
import type { ReportsApi } from './reportsApi';
import { mockReportsApi } from './mockReportsApi';

const notYet = () => {
  throw new Error('HTTP reportsApi not implemented yet');
};

export const reportsApi: ReportsApi = USE_MOCKS ? mockReportsApi : { retention: notYet, cohorts: notYet, revenue: notYet, fulfilment: notYet };
