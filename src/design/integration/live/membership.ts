import api from '../../../lib/api';
import type { MembershipApi } from '../../features/membership/membershipApi';

/** Only the terms version is connected. apply() needs the registration payload mapped to /api/franchises/public-register. */
export const live: Partial<MembershipApi> = {
  currentTerms: () => api.get('/api/terms/current').then((r) => ({ versionNumber: String(r.data?.versionNumber ?? '') })),
};
