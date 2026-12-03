import { defineFeatureApi } from '../../integration/featureApi';
import { live } from '../../integration/live/membership';
import { membershipNeeds } from '../../integration/needs';
import type { MembershipApi } from './membershipApi';
import { mockMembershipApi } from './mockMembershipApi';

export const membershipApi = defineFeatureApi<MembershipApi>('membership', 'Become a member', mockMembershipApi, membershipNeeds, live);
