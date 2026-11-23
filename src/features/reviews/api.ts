import { USE_MOCKS } from '../../lib/config';
import type { ReviewsApi } from './reviewsApi';
import { mockReviewsApi } from './mockReviewsApi';

const notYet = () => {
  throw new Error('HTTP reviewsApi not implemented yet');
};

export const reviewsApi: ReviewsApi = USE_MOCKS ? mockReviewsApi : { list: notYet, reply: notYet };
