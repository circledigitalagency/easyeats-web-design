import { USE_MOCKS } from '../../lib/config';
import type { PaymentsApi } from './paymentsApi';
import { mockPaymentsApi } from './mockPaymentsApi';

const notYet = () => {
  throw new Error('HTTP paymentsApi not implemented yet');
};

export const paymentsApi: PaymentsApi = USE_MOCKS ? mockPaymentsApi : { periods: notYet, payouts: notYet, invoices: notYet, banking: notYet, scheduleCycle: notYet, cancelCycleChange: notYet };
