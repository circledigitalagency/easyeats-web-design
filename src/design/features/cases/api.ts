import { defineFeatureApi } from '../../integration/featureApi';
import { live } from '../../integration/live/cases';
import { casesNeeds } from '../../integration/needs';
import { mockCasesApi } from './mockCasesApi';
import type { CasesApi } from './casesApi';

/** Live where the backend has the call, sample data where it does not. See src/design/integration. */
export const casesApi: CasesApi = defineFeatureApi('cases', 'Support cases', mockCasesApi, casesNeeds, live);
