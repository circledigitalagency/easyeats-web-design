import { newAccountDemo } from '../../lib/newAccount';
import { defineFeatureApi } from '../../integration/featureApi';
import { live } from '../../integration/live/nav';
import { navNeeds } from '../../integration/needs';
import { delay } from '../../lib/delay';

export type NavBadges = Partial<Record<'orders' | 'promotions' | 'reviews', number>>;

/** Counts shown beside menu items. Swap the mock for GET /stores/:id/nav-badges. */
export interface NavApi {
  badges(storeId: string): Promise<NavBadges>;
}

const mockNavApi: NavApi = {
  async badges(storeId) {
    await delay(150);
    if (newAccountDemo()) return {};
    return storeId === 'midrand' ? { orders: 3, promotions: 2, reviews: 4 } : { orders: 1, reviews: 2 };
  },
};

export const navApi: NavApi = defineFeatureApi('nav', 'Menu counts', mockNavApi, navNeeds, live);
