import { defineFeatureApi } from '../../integration/featureApi';
import { live } from '../../integration/live/franchise';
import { franchiseNeeds } from '../../integration/needs';
import { mockFranchiseApi } from './mockFranchiseApi';
import type { FranchiseApi } from './franchiseApi';

/** Live where the backend has the call, sample data where it does not. See src/design/integration. */
export const franchiseApi: FranchiseApi = defineFeatureApi('franchise', 'Franchise', mockFranchiseApi, franchiseNeeds, live);
