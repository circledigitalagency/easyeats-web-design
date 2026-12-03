import { defineFeatureApi } from '../../integration/featureApi';
import { live } from '../../integration/live/orders';
import { ordersNeeds } from '../../integration/needs';
import { mockOrdersApi } from './mockOrdersApi';
import type { OrdersApi } from './ordersApi';

export type { OrdersApi };
/** Live where the backend has the call, sample data where it does not. See src/design/integration. */
export const ordersApi: OrdersApi = defineFeatureApi('orders', 'Transactions', mockOrdersApi, ordersNeeds, live);
