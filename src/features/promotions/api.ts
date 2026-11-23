import { USE_MOCKS } from '../../lib/config';
import type { PromotionsApi } from './promotionsApi';
import { mockPromotionsApi } from './mockPromotionsApi';

const notYet = () => {
  throw new Error('HTTP promotionsApi not implemented yet');
};

export const promotionsApi: PromotionsApi = USE_MOCKS ? mockPromotionsApi : { list: notYet, menuTargets: notYet, create: notYet, update: notYet, deactivate: notYet, uploadImage: notYet, analytics: notYet, downloadCodes: notYet };
