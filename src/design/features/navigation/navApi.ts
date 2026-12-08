import { newAccountDemo } from '../../lib/newAccount';
import { defineFeatureApi } from '../../integration/featureApi';
import { live } from '../../integration/live/nav';
import { navNeeds } from '../../integration/needs';
import { delay } from '../../lib/delay';
import { mockCasesApi } from '../cases/mockCasesApi';
import { NEEDS_YOU } from '../cases/types';

export type NavBadges = Partial<Record<'orders' | 'promotions' | 'reviews' | 'support', number>>;

/** Counts shown beside menu items. Swap the mock for GET /stores/:id/nav-badges. */
export interface NavApi {
  badges(storeId: string): Promise<NavBadges>;
}

const mockNavApi: NavApi = {
  async badges(storeId) {
    await delay(150);
    if (newAccountDemo()) return {};
    // Cases where Support has answered and the ball is with you: asked you something, or says it is resolved.
    const support = (await mockCasesApi.list(storeId).catch(() => [])).filter((c) => NEEDS_YOU.includes(c.status)).length;
    return storeId === 'midrand' ? { orders: 3, promotions: 2, reviews: 4, support } : { orders: 1, reviews: 2, support };
  },
};

export const navApi: NavApi = defineFeatureApi('nav', 'Menu counts', mockNavApi, navNeeds, live);
