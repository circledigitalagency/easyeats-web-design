import { useState } from 'react';
import Button from '../../components/ui/Button';
import { Modal } from '../../components/ui/Dialog';
import { CODE_LENGTH, isCompleteCode, normaliseCode } from './readyCode';
import type { Order } from './types';

interface Props {
  order: Order;
  /** Resolves true when the order closed, false when the code was wrong. */
  onVerify: (code: string) => Promise<boolean>;
  /** The fallback from the Mark Completed spec, for when the code cannot be used. */
  onManual: () => void;
  onClose: () => void;
}

/** Staff type the code the customer or driver shows. A wrong code leaves the order Ready. */
export default function CodeModal({ order, onVerify, onManual, onClose }: Props) {
  const [code, setCode] = useState('');
  const [wrong, setWrong] = useState(false);
  const [busy, setBusy] = useState(false);
  const who = order.handoff === 'delivery' ? 'the driver' : 'the customer';

  async function submit() {
    if (!isCompleteCode(code) || busy) return;
    setBusy(true);
    setWrong(false);
    const ok = await onVerify(code);
    if (!ok) {
      setWrong(true);
      setCode('');
      setBusy(false);
    }
  }

  return (
    <Modal
      title={`Complete order #${order.id}`}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" className="w-auto!" onClick={onClose}>
            Cancel
          </Button>
          <Button className="w-auto!" onClick={() => void submit()} disabled={!isCompleteCode(code) || busy}>
            {busy ? 'Checking…' : 'Complete order'}
          </Button>
        </>
      }
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <p className="m-0 text-[15px] leading-relaxed">
          Ask {who} for their {CODE_LENGTH}-digit code, then type it here.
        </p>
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          Code
          <input
            aria-label="Order code"
            value={code}
            onChange={(e) => {
              setCode(normaliseCode(e.target.value).slice(0, CODE_LENGTH));
              setWrong(false);
            }}
            inputMode="numeric"
            autoComplete="off"
            placeholder="0000"
            aria-invalid={wrong}
            className={`min-h-[64px] w-full rounded-xl border-2 bg-white px-4 text-center font-sans text-[32px] font-bold tracking-[0.5em] focus:outline-hidden ${wrong ? 'border-bad' : 'border-line-strong focus:border-brand'}`}
          />
          {wrong && (
            <span role="alert" className="text-[13px] font-medium text-bad">
              That code does not match. Check it with {who} and try again.
            </span>
          )}
        </label>
        <button type="button" onClick={onManual} className="self-start text-sm font-semibold text-brand-deep underline">
          Complete without a code
        </button>
      </form>
    </Modal>
  );
}
