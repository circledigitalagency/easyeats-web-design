import { defineFeatureApi } from '../../integration/featureApi';
import { live } from '../../integration/live/support';
import { supportNeeds } from '../../integration/needs';
import { mockSupportApi } from './mockSupportApi';
import type { SupportApi } from './supportApi';

export const supportApi = defineFeatureApi<SupportApi>('support', 'Public support form', mockSupportApi, supportNeeds, live);
