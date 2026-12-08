import api from '../../../lib/api';
import { NEEDS_YOU } from '../../features/cases/types';
import type { NavApi } from '../../features/navigation/navApi';
import { live as casesLive } from './cases';

/**
 * The counts beside menu items, worked out from calls that already exist: orders waiting for a reply and reviews
 * still open for a reply, and support cases waiting for you. Promotions have no count on their side, so that one stays empty.
 */
export const live: Partial<NavApi> = {
  async badges(storeId) {
    const [orders, reviews, support] = await Promise.all([
      api.get(`/api/transactions/store/${storeId}/orders`).then((r) => (Array.isArray(r.data) ? r.data.filter((o: { status?: string }) => String(o.status).toUpperCase() === 'INCOMING').length : 0), () => 0),
      api.get('/api/reviews/my').then((r) => (Array.isArray(r.data?.data) ? r.data.data.filter((x: { status?: string }) => x.status === 'active').length : 0), () => 0),
      // Support cases that wait for you: Support asked something, or says it is resolved.
      casesLive.list!(storeId).then((cs) => cs.filter((c) => NEEDS_YOU.includes(c.status)).length, () => 0),
    ]);
    return { ...(orders ? { orders } : {}), ...(reviews ? { reviews } : {}), ...(support ? { support } : {}) };
  },
};
