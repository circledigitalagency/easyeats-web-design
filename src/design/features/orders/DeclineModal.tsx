import { useEffect, useState } from 'react';
import { mmss } from '../../lib/format';
import Button from '../../components/ui/Button';
import { Modal } from '../../components/ui/Dialog';
import Notice from '../../components/ui/Notice';
import TextField from '../../components/ui/TextField';
import { declineSummary, getTimer, isDeclineReady, OTHER_MAX, OrdersError, type DeclineInput, type Order } from './types';

interface Props {
  order: Order;
  storeName: string;
  onClose: () => void;
  /** Declines the whole order. Rejects with OrdersError. */
  onDecline: (reason: DeclineInput) => Promise<void>;
  onOpenMenu: () => void;
}

type View = 'form' | 'sending' | 'error' | 'taken' | 'done';
type Kind = DeclineInput['kind'] | null;

const OPTION = (on: boolean) => `flex min-h-[48px] cursor-pointer items-center gap-3 rounded-xl border px-4 text-[15px] font-semibold ${on ? 'border-brand bg-brand-tint' : 'border-line-strong bg-white'}`;
const RADIO = 'm-0 h-[18px] w-[18px] accent-[#D9731A]';

/** Decline the whole order with a reason the customer sees on WhatsApp. Covers sending, a lost connection, an order someone else already took, and the prompt to update the menu afterwards. */
export default function DeclineModal({ order, storeName, onClose, onDecline, onOpenMenu }: Props) {
  const [kind, setKind] = useState<Kind>(null);
  const [item, setItem] = useState('');
  const [text, setText] = useState('');
  const [view, setView] = useState<View>('form');
  const [done, setDone] = useState<DeclineInput | null>(null);

  // Someone else accepted or declined it while this was open.
  const handled = order.status !== 'incoming' && view !== 'done' && view !== 'sending';
  useEffect(() => {
    if (handled) setView('taken');
  }, [handled]);

  const input: DeclineInput | null = kind === 'item' ? { kind, item } : kind === 'other' ? { kind, text } : kind === 'busy' ? { kind } : null;
  const ready = isDeclineReady(input);
  const timer = getTimer(order);
  const itemNames = [...new Set(order.items.map((i) => i.name))];

  let hint = '';
  if (!kind) hint = 'Choose a reason to continue.';
  else if (kind === 'item' && !item) hint = 'Select the item to continue.';
  else if (kind === 'other' && !text.trim()) hint = 'Enter the problem to continue.';

  async function submit() {
    if (!ready || view === 'sending') return;
    setView('sending');
    try {
      await onDecline(input);
      setDone(input);
      setView('done');
    } catch (e) {
      setView(e instanceof OrdersError && e.code === 'taken' ? 'taken' : 'error');
    }
  }

  const heading = view === 'done' ? 'Order declined' : view === 'taken' ? 'Order already handled' : 'Decline order';
  const sub = `#${order.id} · ${storeName}`;
  const showForm = view === 'form' || view === 'sending' || view === 'error';

  return (
    <Modal
      title={heading}
      onClose={onClose}
      footer={
        showForm ? (
          <>
            <Button variant="secondary" className="w-auto" onClick={onClose} disabled={view === 'sending'}>
              Keep order
            </Button>
            <Button variant="danger" onClick={() => void submit()} disabled={!ready || view === 'sending'}>
              {view === 'sending' ? 'Declining…' : view === 'error' ? 'Try again' : 'Decline order'}
            </Button>
          </>
        ) : undefined
      }
    >
      <div className="flex flex-col gap-4">
        <p className="m-0 text-sm text-ink-muted">{sub}</p>

        {showForm && (
          <>
            <div className="flex justify-between gap-3 rounded-xl bg-warn-tint px-3.5 py-3 text-sm text-st-incoming-fg">
              <span>
                This declines the <strong>whole order</strong>.
              </span>
              {timer && (
                <span className="whitespace-nowrap">
                  Time left <strong className="tabular-nums">{mmss(timer.remainingSecs)}</strong>
                </span>
              )}
            </div>
            {view === 'error' && <Notice>We couldn't confirm the decline. Check your connection and try again.</Notice>}

            <fieldset className="m-0 flex flex-col gap-2 border-0 p-0" disabled={view === 'sending'}>
              <legend className="mb-2 p-0 text-sm font-bold">Reason for decline</legend>

              <label className={OPTION(kind === 'item')}>
                <input type="radio" name="decline-reason" checked={kind === 'item'} onChange={() => setKind('item')} className={RADIO} />
                Item out of stock
              </label>
              {kind === 'item' && (
                <div className="flex flex-col pl-8">
                  <span className="py-1 text-[13px] text-ink-muted">Which item? Select one.</span>
                  {itemNames.map((name) => {
                    const qty = order.items.filter((i) => i.name === name).reduce((n, i) => n + i.qty, 0);
                    return (
                      <label key={name} className="flex min-h-[44px] cursor-pointer items-center gap-3 text-[15px]">
                        <input type="radio" name="decline-item" checked={item === name} onChange={() => setItem(name)} className={RADIO} />
                        {qty} × {name}
                      </label>
                    );
                  })}
                </div>
              )}

              <label className={OPTION(kind === 'busy')}>
                <input type="radio" name="decline-reason" checked={kind === 'busy'} onChange={() => setKind('busy')} className={RADIO} />
                Currently can't take orders
              </label>

              <label className={OPTION(kind === 'other')}>
                <input type="radio" name="decline-reason" checked={kind === 'other'} onChange={() => setKind('other')} className={RADIO} />
                Other (specify)
              </label>
              {kind === 'other' && (
                <div className="flex flex-col gap-1.5">
                  <TextField label="What is the problem?" value={text} onChange={(v) => setText(v.slice(0, OTHER_MAX))} maxLength={OTHER_MAX} placeholder="e.g. No lettuce, fryer not working" />
                  <div className="flex justify-between gap-3 text-[13px] text-ink-muted">
                    <span>The customer sees this on WhatsApp.</span>
                    <span className="tabular-nums">
                      {text.length}/{OTHER_MAX}
                    </span>
                  </div>
                </div>
              )}
            </fieldset>
            {hint && <p className="m-0 text-[13px] text-ink-muted">{hint}</p>}
          </>
        )}

        {view === 'taken' && (
          <>
            <p className="m-0 text-[15px] leading-normal">Another user has already accepted this order, so it can't be declined from here.</p>
            <Button onClick={onClose}>View current order</Button>
          </>
        )}

        {view === 'done' && done && (
          <>
            <p className="m-0 text-[15px] leading-normal">
              The order is now in <strong>Declined</strong>.
              <br />
              Reason: {declineSummary(done)}
            </p>
            {done.kind === 'item' && (
              <>
                <Notice tone="warn">
                  <strong>{done.item}</strong> is still available on your menu. Mark it unavailable so it can't be ordered again.
                </Notice>
                <Button onClick={onOpenMenu}>Go to Menu to mark unavailable</Button>
              </>
            )}
            {done.kind === 'other' && (
              <>
                <Notice tone="warn">If this affects a menu item, mark that item unavailable.</Notice>
                <Button onClick={onOpenMenu}>Go to Menu</Button>
              </>
            )}
            <Button variant="secondary" onClick={onClose}>
              Close
            </Button>
          </>
        )}
      </div>
    </Modal>
  );
}
