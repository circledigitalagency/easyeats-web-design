import { delay } from '../../lib/delay';
import type { ReviewsApi } from './reviewsApi';
import { REPLY_MAX, REPLY_WINDOW_MS, ReviewError, type DeliveryStatus, type Review } from './types';

interface AuditEntry {
  reviewId: string;
  by: string;
  text: string;
  sentAt: string;
  waMessageId?: string;
  delivery: DeliveryStatus;
}

/** Insert-only (FR-485). The mock exposes it read-only for tests. */
let audit: AuditEntry[] = [];
export const mockReviewAudit = (): readonly AuditEntry[] => audit.map((a) => ({ ...a }));

type Seed = [id: string, stars: Review['stars'], last4: string, comment: string, ref: string, totalCents: number, minsAgo: number, reply?: [string, DeliveryStatus]];

const SEEDS: Seed[] = [
  ['r1', 5, '4821', 'Hot, fresh and ready exactly when they said. The Margherita was perfect. Will be back this weekend!', '47hd84jd', 14020, 12],
  ['r2', 2, '9033', 'Waited 25 minutes past the time I was told and the pizza was lukewarm when I got it. The staff were friendly but I expected better for a R178 order. The base on the second pizza was also a bit soggy in the middle and the extra sauce I asked for was missing. Hope this improves.', '8kq2m1xa', 17800, 52],
  ['r3', 4, '1177', 'Great food. Garlic bread was a bit burnt on one side but tasted good.', 'p93zt7we', 9650, 35],
  ['r4', 1, '6502', 'Wrong order given to me. I ordered Hawaiian and got Pepperoni.', 'c5v8n0rb', 13200, 113],
  ['r5', 5, '3390', 'Best pizza in Midrand, hands down.', 'x2m7u4ld', 29500, 1400, ['Thank you so much! We are glad you enjoyed it. See you soon!', 'read']],
  ['r6', 3, '7714', '', 'j6h1y9tq', 8800, 1500],
  ['r7', 4, '2046', 'Quick and easy to collect.', 'b0e4s3kf', 12000, 1620],
  ['r8', 5, '5588', 'Loved the new coconut base. Please keep it on the menu!', 'r7w2p6zg', 125000, 3000, ['We will! Thanks for the lovely feedback.', 'delivered']],
  ['r9', 2, '9120', 'Pizza was cold.', 'm4d9a8vh', 10500, 3100],
  ['r10', 5, '8461', 'Super friendly. They even added extra sauce without me asking.', 'e1n5c2oy', 15600, 8],
];

import { newAccountDemo } from '../../lib/newAccount';
function seed(): Record<string, Review[]> {
  if (newAccountDemo()) return {};
  const now = Date.now();
  const make = (storeId: string, [id, stars, contactLast4, comment, orderRef, totalCents, minsAgo, reply]: Seed): Review => {
    const created = now - minsAgo * 60_000;
    return {
      id: `${storeId}-${id}`,
      storeId,
      stars,
      contactLast4,
      comment,
      orderRef,
      orderDate: new Date(created).toISOString().slice(0, 10),
      totalCents,
      createdAt: new Date(created).toISOString(),
      windowEnd: new Date(created + REPLY_WINDOW_MS).toISOString(),
      reply: reply && { text: reply[0], sentAt: new Date(created + 20 * 60_000).toISOString(), by: 'Thabo Nkosi', delivery: reply[1] },
    };
  };
  return {
    midrand: SEEDS.map((s) => make('midrand', s)),
    sandton: [make('sandton', ['a1', 4, '3021', 'Good pizza, a bit slow.', 'sd91kx', 11000, 25]), make('sandton', ['a2', 5, '7788', 'Perfect.', 'sd77aa', 9000, 600])],
    rosebank: [make('rosebank', ['b1', 3, '1209', 'Okay.', 'rb11zz', 8000, 70])],
  };
}

let db = seed();
const rows = (storeId: string) => (db[storeId] ??= []);
const copy = (r: Review): Review => ({ ...r, reply: r.reply && { ...r.reply } });

/** Test helper. */
export function resetMockReviews() {
  db = seed();
  audit = [];
}

export const mockReviewsApi: ReviewsApi = {
  async list(storeId) {
    await delay();
    return rows(storeId).map(copy);
  },

  async reply(storeId, actor, reviewId, text) {
    await delay(700);
    const r = rows(storeId).find((x) => x.id === reviewId);
    if (!r) throw new ReviewError('failed', 'Not found'); // another store's review is simply not found
    // Order matters: one reply per review first, then the clock, then the text (FR-490, FR-473, FR-475).
    if (r.reply) throw new ReviewError('already_replied');
    if (Date.now() >= new Date(r.windowEnd).getTime()) throw new ReviewError('expired');
    const body = text.trim();
    if (!body || body.length > REPLY_MAX) throw new ReviewError('empty');

    const sentAt = new Date().toISOString();
    // Demo trigger: put "demo-fail" in the reply to see what happens when WhatsApp rejects it three times.
    if (body.toLowerCase().includes('demo-fail')) {
      audit.push({ reviewId, by: actor.name, text: body, sentAt, delivery: 'failed' });
      throw new ReviewError('delivery_failed');
    }
    audit.push({ reviewId, by: actor.name, text: body, sentAt, waMessageId: `wamid.${Math.random().toString(36).slice(2, 12)}`, delivery: 'sent' });
    r.reply = { text: body, sentAt, by: actor.name, delivery: 'sent' };
    return copy(r);
  },
};
