import { defineFeatureApi } from '../../integration/featureApi';
import { live } from '../../integration/live/audits';
import { auditsNeeds } from '../../integration/needs';
import type { AuditsApi } from './auditsApi';
import { mockAuditsApi } from './mockAuditsApi';

export const auditsApi: AuditsApi = defineFeatureApi('audits', 'System audit log', mockAuditsApi, auditsNeeds, live);
