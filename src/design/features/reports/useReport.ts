import { useEffect, useRef, useState } from 'react';

/** Loads one report. Shows nothing stale: data clears while the filters change, and a slow old answer is ignored. */
export function useReport<T>(load: () => Promise<T>, key: string) {
  const [data, setData] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
  const [tick, setTick] = useState(0);
  const seq = useRef(0);
  useEffect(() => {
    const mine = ++seq.current;
    setData(null);
    setFailed(false);
    load().then(
      (d) => mine === seq.current && setData(d),
      () => mine === seq.current && setFailed(true),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, tick]);
  return { data, failed, retry: () => setTick((t) => t + 1) };
}
