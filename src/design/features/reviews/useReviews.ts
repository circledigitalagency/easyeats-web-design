import { useCallback, useEffect, useRef, useState } from 'react';
import { reviewsApi } from './api';
import { REFRESH_MS, type Review } from './types';

/** The store's reviews, refreshed every 60 seconds (FR-489). Clears on a store change so no other store shows. */
export function useReviews(storeId: string) {
  const [data, setData] = useState<Review[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const seq = useRef(0);

  const reload = useCallback(async () => {
    const mine = ++seq.current;
    try {
      const list = await reviewsApi.list(storeId);
      if (mine === seq.current) (setData(list), setError(null));
    } catch {
      if (mine === seq.current) setError('We could not load your reviews. Please try again.');
    }
  }, [storeId]);

  useEffect(() => {
    setData(null);
    void reload();
    const t = window.setInterval(() => document.visibilityState === 'visible' && void reload(), REFRESH_MS);
    return () => window.clearInterval(t);
  }, [reload]);

  return { data, error, reload };
}

/** Current time, ticking every second while the page is visible (FR-468). */
export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const tick = () => document.visibilityState === 'visible' && setNow(Date.now());
    const t = window.setInterval(tick, intervalMs);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(t);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [intervalMs]);
  return now;
}
