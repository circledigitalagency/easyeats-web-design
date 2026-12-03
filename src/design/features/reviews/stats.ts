import { statusOf } from './time';
import type { Review } from './types';

export interface ReviewStats {
  total: number;
  average: number | null;
  /** index 0 is 1 star, index 4 is 5 stars */
  distribution: number[];
  responded: number;
  waiting: number;
  missed: number;
  /** Replied / (replied + missed). Pending ones are not counted against you yet. */
  responseRatePct: number | null;
  /** Median minutes from review to reply. */
  medianReplyMin: number | null;
  /** Reviews in a row, newest first, that were 4 or 5 stars. */
  happyStreak: number;
  /** Last 7 days, oldest first. */
  week: { day: string; count: number; average: number | null }[];
}

const DAY = 86_400_000;

export function computeStats(reviews: Review[], now: number): ReviewStats {
  const distribution = [0, 0, 0, 0, 0];
  let sum = 0;
  let responded = 0, waiting = 0, missed = 0;
  const replyMins: number[] = [];
  for (const r of reviews) {
    distribution[r.stars - 1]++;
    sum += r.stars;
    const s = statusOf(r, now);
    if (s === 'responded') {
      responded++;
      replyMins.push(Math.max(0, (new Date(r.reply!.sentAt).getTime() - new Date(r.createdAt).getTime()) / 60000));
    } else if (s === 'pending') waiting++;
    else missed++;
  }
  replyMins.sort((a, b) => a - b);
  const mid = replyMins.length >> 1;
  const median = replyMins.length ? (replyMins.length % 2 ? replyMins[mid] : (replyMins[mid - 1] + replyMins[mid]) / 2) : null;

  const newest = [...reviews].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  let happyStreak = 0;
  for (const r of newest) {
    if (r.stars < 4) break;
    happyStreak++;
  }

  const week = Array.from({ length: 7 }, (_, i) => {
    const start = new Date(now - (6 - i) * DAY);
    start.setHours(0, 0, 0, 0);
    const end = start.getTime() + DAY;
    const rows = reviews.filter((r) => {
      const t = new Date(r.createdAt).getTime();
      return t >= start.getTime() && t < end;
    });
    return {
      day: start.toLocaleDateString('en-GB', { weekday: 'short' }),
      count: rows.length,
      average: rows.length ? rows.reduce((a, r) => a + r.stars, 0) / rows.length : null,
    };
  });

  return {
    total: reviews.length,
    average: reviews.length ? sum / reviews.length : null,
    distribution,
    responded,
    waiting,
    missed,
    responseRatePct: responded + missed ? Math.round((responded / (responded + missed)) * 100) : null,
    medianReplyMin: median === null ? null : Math.round(median),
    happyStreak,
    week,
  };
}

/** One friendly line for the headline. */
export function moodFor(avg: number | null): { face: string; line: string } {
  if (avg === null) return { face: '👋', line: 'Your first review will show up here.' };
  if (avg >= 4.5) return { face: '🤩', line: 'Customers are raving about you.' };
  if (avg >= 4) return { face: '😄', line: 'Customers are happy. Keep it up.' };
  if (avg >= 3.5) return { face: '🙂', line: 'Mostly good. A few things to fix.' };
  if (avg >= 3) return { face: '😐', line: 'Mixed feelings. Replies can turn these around.' };
  return { face: '😟', line: 'Customers are unhappy. Reply fast and make it right.' };
}

export const FACE: Record<number, string> = { 1: '😡', 2: '🙁', 3: '😐', 4: '🙂', 5: '😍' };

export const replyTimeText = (min: number | null) => (min === null ? '–' : min < 60 ? `${min} min` : `${Math.floor(min / 60)}h ${min % 60}m`);
