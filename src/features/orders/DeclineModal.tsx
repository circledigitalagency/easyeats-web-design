import { useEffect, useState } from 'react';
import { DECLINE_REASONS, type DeclineReason } from './types';

interface Props {
  orderId: string;
  onCancel: () => void;
  onConfirm: (reason: DeclineReason) => void;
}

/** Confirm stays disabled until a reason is chosen (FR-112). */
export default function DeclineModal({ orderId, onCancel, onConfirm }: Props) {
  const [reason, setReason] = useState<DeclineReason | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-6">
      <button
        type="button"
        aria-label="Cancel decline"
        onClick={onCancel}
        className="absolute inset-0 cursor-default bg-[rgba(20,17,14,0.6)]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Decline order ${orderId}`}
        className="relative flex w-[440px] max-w-full flex-col gap-[18px] rounded-3xl bg-white p-7 shadow-pop"
      >
        <div className="flex flex-col gap-1">
          <h2 className="m-0 font-heading text-[22px] font-bold tracking-tight">Decline order #{orderId}?</h2>
          <span className="text-sm text-ink-muted">Choose a reason. We send it to the customer on WhatsApp.</span>
        </div>

        <fieldset className="m-0 flex flex-col gap-2.5 border-0 p-0">
          <legend className="sr-only">Decline reason</legend>
          {DECLINE_REASONS.map((r) => {
            const on = reason === r;
            return (
              <label
                key={r}
                className={`flex min-h-[52px] cursor-pointer items-center gap-3 rounded-[14px] border-2 px-4 text-[15px] font-semibold ${
                  on ? 'border-[#D9731A] bg-[#FFF6E3]' : 'border-line-strong bg-white'
                }`}
              >
                <input
                  type="radio"
                  name="decline-reason"
                  checked={on}
                  onChange={() => setReason(r)}
                  className="m-0 h-5 w-5 accent-[#D9731A]"
                />
                {r}
              </label>
            );
          })}
        </fieldset>

        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[48px] flex-1 rounded-[14px] border border-[#D9D1C5] bg-white text-[15px] font-bold hover:bg-page"
          >
            Keep order
          </button>
          <button
            type="button"
            disabled={!reason}
            onClick={() => reason && onConfirm(reason)}
            className="min-h-[48px] flex-1 rounded-[14px] bg-bad text-[15px] font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            Confirm decline
          </button>
        </div>
      </div>
    </div>
  );
}
