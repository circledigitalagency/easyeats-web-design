import { useEffect, useState } from 'react';

/** Whole seconds left until `target` (epoch ms). Ticks once a second. 0 when passed or unset. */
export function useCountdown(target: number | null): number {
  const calc = () => (target ? Math.max(0, Math.ceil((target - Date.now()) / 1000)) : 0);
  const [left, setLeft] = useState(calc);
  useEffect(() => {
    setLeft(calc());
    if (!target) return;
    const t = window.setInterval(() => setLeft(calc()), 1000);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);
  return left;
}

export const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
