import { defineFeatureApi } from '../../integration/featureApi';
import { live } from '../../integration/live/enquiries';
import { enquiriesNeeds } from '../../integration/needs';
import type { EnquiriesApi } from './enquiriesApi';
import { mockEnquiriesApi } from './mockEnquiriesApi';

export const enquiriesApi: EnquiriesApi = defineFeatureApi('enquiries', 'Support queue', mockEnquiriesApi, enquiriesNeeds, live);
