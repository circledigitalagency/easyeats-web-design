import { beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../lib/delay', () => ({ delay: () => Promise.resolve() }));
import { mockReviewsApi as api, mockReviewAudit, resetMockReviews } from './mockReviewsApi';
import { isUrgent, maskContact, money, statusOf, timeLeftText } from './time';
import { ReviewError } from './types';

const actor = { id: 'u2', name: 'Thabo Nkosi' };
beforeEach(() => resetMockReviews());
const find = async (id: string) => (await api.list('midrand')).find((r) => r.id === `midrand-${id}`)!;

describe('helpers', () => {
  it('formats money, contact and countdown', () => {
    expect(money(125000)).toBe('R 1,250.00');
    expect(maskContact('4821')).toBe('+27 ••• ••• 4821');
    expect(timeLeftText(72 * 60_000)).toBe('1h 12m left to reply');
    expect(timeLeftText(52 * 60_000 + 4000)).toBe('52m 04s left to reply');
    expect(isUrgent(10 * 60_000)).toBe(true);
    expect(isUrgent(30 * 60_000)).toBe(false);
  });
  it('status: reply wins, then clock', async () => {
    const now = Date.now();
    expect(statusOf(await find('r1'), now)).toBe('pending');
    expect(statusOf(await find('r6'), now)).toBe('expired');
    expect(statusOf(await find('r5'), now)).toBe('responded');
    expect(statusOf(await find('r1'), now + 3 * 3600_000)).toBe('expired');
  });
});

describe('reply', () => {
  it('sends once and audits', async () => {
    const r = await api.reply('midrand', actor, 'midrand-r1', '  Thanks!  ');
    expect(r.reply?.text).toBe('Thanks!');
    expect(r.reply?.by).toBe('Thabo Nkosi');
    expect(mockReviewAudit()).toHaveLength(1);
    await expect(api.reply('midrand', actor, 'midrand-r1', 'again')).rejects.toMatchObject({ code: 'already_replied' });
  });
  it('rejects empty and expired', async () => {
    await expect(api.reply('midrand', actor, 'midrand-r1', '   ')).rejects.toMatchObject({ code: 'empty' });
    await expect(api.reply('midrand', actor, 'midrand-r6', 'late')).rejects.toBeInstanceOf(ReviewError);
    await expect(api.reply('midrand', actor, 'midrand-r6', 'late')).rejects.toMatchObject({ code: 'expired' });
  });
  it('rejects over-length and another store', async () => {
    await expect(api.reply('midrand', actor, 'midrand-r1', 'x'.repeat(1001))).rejects.toMatchObject({ code: 'empty' });
    await expect(api.reply('sandton', actor, 'midrand-r1', 'hi')).rejects.toMatchObject({ code: 'failed' });
  });
  it('demo-fail logs a failed delivery and leaves the review open', async () => {
    await expect(api.reply('midrand', actor, 'midrand-r1', 'demo-fail')).rejects.toMatchObject({ code: 'delivery_failed' });
    expect((await find('r1')).reply).toBeUndefined();
    expect(mockReviewAudit()[0].delivery).toBe('failed');
  });
});

import { computeStats, moodFor, replyTimeText } from './stats';
describe('stats', () => {
  it('computes the seeded midrand numbers', async () => {
    const s = computeStats(await api.list('midrand'), Date.now());
    expect(s.total).toBe(10);
    expect(s.average).toBeCloseTo(3.6, 1);
    expect(s.distribution).toEqual([1, 2, 1, 2, 4]);
    expect([s.responded, s.waiting, s.missed]).toEqual([2, 5, 3]);
    expect(s.responseRatePct).toBe(40);
    expect(s.medianReplyMin).toBe(20);
    expect(s.happyStreak).toBe(3);
    expect(s.week).toHaveLength(7);
  });
  it('handles no reviews and moods', () => {
    const s = computeStats([], Date.now());
    expect(s.average).toBeNull();
    expect(s.responseRatePct).toBeNull();
    expect(moodFor(4.7).face).toBe('🤩');
    expect(moodFor(2).face).toBe('😟');
    expect(replyTimeText(75)).toBe('1h 15m');
  });
});
