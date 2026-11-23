import { useCallback, useEffect, useRef, useState } from 'react';
import Icon from './Icon';

/** Success toast that auto-dismisses after 4 seconds (FR-273). */
export function useToast(durationMs = 4000) {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const show = useCallback(
    (text: string) => {
      window.clearTimeout(timer.current);
      setMessage(text);
      timer.current = window.setTimeout(() => setMessage(null), durationMs);
    },
    [durationMs],
  );

  useEffect(() => () => window.clearTimeout(timer.current), []);
  return { message, show };
}

/** `left` keeps it clear of a right-hand side panel's Save button. */
export default function Toast({ message, side = 'right' }: { message: string | null; side?: 'left' | 'right' }) {
  if (!message) return null;
  return (
    <div
      role="status"
      className={`fixed bottom-6 ${side === 'left' ? 'left-6 md:left-[288px]' : 'right-6'} z-[80] inline-flex items-center gap-3 rounded-[14px] bg-side-raised px-[18px] py-3.5 text-[15px] font-semibold text-white shadow-[0_20px_40px_rgba(20,17,14,0.35)]`}
    >
      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-good-bright text-brand-ink">
        <Icon name="check" size={14} strokeWidth={3} />
      </span>
      {message}
    </div>
  );
}
