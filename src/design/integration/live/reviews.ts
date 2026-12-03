import api from '../../../lib/api';
import type { ReviewsApi } from '../../features/reviews/reviewsApi';
import { REPLY_WINDOW_MS, ReviewError, type Review } from '../../features/reviews/types';

/** Their review, as /api/reviews/my returns it. Dates and prices arrive already formatted for display. */
interface ApiReview {
  id: number | string;
  status?: 'active' | 'responded' | 'expired';
  starRating?: number;
  comment?: string;
  orderNumber?: string;
  orderDate?: string;
  price?: string | number;
  hashedPhone?: string;
  reviewedAt?: string;
  response?: string;
  respondedAt?: string;
  remainingSeconds?: number;
}

const date = (s: string | undefined, fallback: number): number => {
  const t = s ? new Date(s).getTime() : NaN;
  return Number.isNaN(t) ? fallback : t;
};

export function toReview(r: ApiReview, storeId: string, now = Date.now()): Review {
  const stars = Math.max(1, Math.min(5, Math.round(Number(r.starRating ?? 1)))) as Review['stars'];
  const active = r.status === 'active';
  // We are given the seconds left, not the end of the window, so the end is worked out from now.
  const windowEnd = active ? now + Number(r.remainingSeconds ?? 0) * 1000 : r.status === 'expired' ? now - 1000 : date(r.reviewedAt, now) + REPLY_WINDOW_MS;
  const created = date(r.reviewedAt, windowEnd - REPLY_WINDOW_MS);
  const cents = Math.round(parseFloat(String(r.price ?? '0').replace(/[^0-9.,-]/g, '').replace(',', '.')) * 100) || 0;
  return {
    id: String(r.id),
    storeId,
    stars,
    contactLast4: String(r.hashedPhone ?? '').replace(/\D/g, '').slice(-4) || '••••',
    comment: r.comment ?? '',
    orderRef: String(r.orderNumber ?? ''),
    orderDate: new Date(date(r.orderDate, created)).toISOString().slice(0, 10),
    totalCents: cents,
    createdAt: new Date(created).toISOString(),
    windowEnd: new Date(windowEnd).toISOString(),
    reply: r.response ? { text: r.response, sentAt: new Date(date(r.respondedAt, now)).toISOString(), by: 'Your team', delivery: 'sent' } : undefined,
  };
}

const load = async (storeId: string): Promise<Review[]> => {
  const res = await api.get('/api/reviews/my');
  if (!res.data?.success) throw new ReviewError('failed');
  return ((res.data.data ?? []) as ApiReview[]).map((r) => toReview(r, storeId));
};

export const live: Partial<ReviewsApi> = {
  list: load,
  async reply(storeId, _actor, reviewId, text) {
    try {
      const res = await api.post(`/api/reviews/${reviewId}/reply`, { response: text });
      if (res.data && res.data.success === false) throw new ReviewError('failed');
    } catch (e) {
      if (e instanceof ReviewError) throw e;
      const status = (e as { response?: { status?: number } }).response?.status;
      throw new ReviewError(status === 403 ? 'forbidden' : status === 409 ? 'already_replied' : status === 410 ? 'expired' : 'failed');
    }
    const fresh = (await load(storeId)).find((r) => r.id === String(reviewId));
    if (!fresh) throw new ReviewError('failed');
    return fresh;
  },
};
