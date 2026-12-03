import { defineFeatureApi } from '../../integration/featureApi';
import { live } from '../../integration/live/payments';
import { paymentsNeeds } from '../../integration/needs';
import { mockPaymentsApi } from './mockPaymentsApi';
import type { PaymentsApi } from './paymentsApi';

/** Live where the backend has the call, sample data where it does not. See src/design/integration. */
export const paymentsApi: PaymentsApi = defineFeatureApi('payments', 'Payments', mockPaymentsApi, paymentsNeeds, live);
