import { defineFeatureApi } from '../../integration/featureApi';
import { live } from '../../integration/live/reviews';
import { reviewsNeeds } from '../../integration/needs';
import { mockReviewsApi } from './mockReviewsApi';
import type { ReviewsApi } from './reviewsApi';

/** Live where the backend has the call, sample data where it does not. See src/design/integration. */
export const reviewsApi: ReviewsApi = defineFeatureApi('reviews', 'Reviews', mockReviewsApi, reviewsNeeds, live);
