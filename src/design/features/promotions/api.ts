import { defineFeatureApi } from '../../integration/featureApi';
import { live } from '../../integration/live/promotions';
import { promotionsNeeds } from '../../integration/needs';
import { mockPromotionsApi } from './mockPromotionsApi';
import type { PromotionsApi } from './promotionsApi';

/** Live where the backend has the call, sample data where it does not. See src/design/integration. */
export const promotionsApi: PromotionsApi = defineFeatureApi('promotions', 'Promotions', mockPromotionsApi, promotionsNeeds, live);
