import { useEffect, useState } from 'react';
import Button from '../../components/ui/Button';
import { Modal } from '../../components/ui/Dialog';
import Stars from './Stars';
import { isUrgent, maskContact, msLeft, money, formatOrderDate, timeLeftText } from './time';
import { MESSAGES, REPLY_MAX, ReviewError, type ReplyActor, type Review } from './types';
import { reviewsApi } from './api';
import { useNow } from './useReviews';

interface Props {
  review: Review;
  storeId: string;
  actor: ReplyActor;
  onClose: () => void;
  /** Called after a successful send, with the updated review. */
  onSent: () => void;
}

/** UC-REV-001 main flow. Closing with text typed asks first (CNF-REV-001). */
export default function ReplyComposer({ review, storeId, actor, onClose, onSent }: Props) {
  const now = useNow();
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [discard, setDiscard] = useState(false);
  const [closedMidway, setClosedMidway] = useState(false);
  const left = msLeft(review, now);
  const expired = left <= 0;

  // The window can run out while the manager is typing (VAL-REV-004).
  useEffect(() => {
    if (expired) setClosedMidway(true);
  }, [expired]);

  const tryClose = () => (text.trim() && !closedMidway ? setDiscard(true) : onClose());

  async function send() {
    if (!text.trim()) return setError(MESSAGES['VAL-REV-001']);
    setBusy(true);
    setError(null);
    try {
      await reviewsApi.reply(storeId, actor, review.id, text);
      onSent();
    } catch (e) {
      const code = e instanceof ReviewError ? e.code : 'failed';
      if (code === 'expired') setClosedMidway(true);
      else if (code === 'already_replied') (setError(MESSAGES['VAL-REV-005']), onSent());
      else if (code === 'delivery_failed') setError(MESSAGES.delivery_failed);
      else if (code === 'empty') setError(MESSAGES['VAL-REV-001']);
      else setError('We could not send your reply. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (discard)
    return (
      <Modal
        alert
        title="Discard your reply?"
        onClose={() => setDiscard(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDiscard(false)}>
              Keep writing
            </Button>
            <Button onClick={onClose}>Discard</Button>
          </>
        }
      >
        <p className="m-0 text-sm text-ink-soft">What you wrote will be lost.</p>
      </Modal>
    );

  if (closedMidway)
    return (
      <Modal alert title="Response window closed" onClose={onClose} footer={<Button onClick={onClose}>Close</Button>}>
        <p className="m-0 text-sm text-ink-soft">{MESSAGES['VAL-REV-004']} Replies can only be sent within 2 hours of the review.</p>
      </Modal>
    );

  return (
    <Modal
      title="Reply to review"
      onClose={tryClose}
      footer={
        <>
          <Button variant="secondary" onClick={tryClose}>
            Cancel
          </Button>
          <Button onClick={send} disabled={busy || !text.trim()}>
            {busy ? 'Sending…' : 'Send reply'}
          </Button>
        </>
      }
    >
      <div className="mb-4 rounded-xl bg-page p-3.5 text-sm">
        <div className="flex items-center gap-2">
          <Stars n={review.stars} />
          <span className="font-semibold">{maskContact(review.contactLast4)}</span>
        </div>
        <p className="m-0 mt-1.5 text-ink-soft">{review.comment || 'No comment, rating only.'}</p>
        <p className="m-0 mt-1.5 text-xs text-ink-muted">
          Order {review.orderRef} · {formatOrderDate(review.orderDate)} · {money(review.totalCents)}
        </p>
      </div>
      <p className={`m-0 mb-2 text-sm font-bold ${isUrgent(left) ? 'text-warn-fg' : 'text-ink-soft'}`} role="timer">
        {timeLeftText(left)}
      </p>
      <label htmlFor="reply-text" className="mb-1.5 block text-sm font-semibold">
        Your reply
      </label>
      <textarea
        id="reply-text"
        value={text}
        maxLength={REPLY_MAX}
        rows={5}
        onChange={(e) => (setText(e.target.value), setError(null))}
        aria-invalid={!!error}
        aria-describedby="reply-help"
        className={`w-full resize-y rounded-xl border bg-white p-3 text-sm ${error ? 'border-bad' : 'border-line-strong'}`}
      />
      <div id="reply-help" className="mt-1 flex items-start justify-between gap-3 text-xs">
        <span role={error ? 'alert' : undefined} className="font-semibold text-bad">
          {error}
        </span>
        <span className="tabular-nums text-ink-muted">
          {text.length} / {REPLY_MAX}
        </span>
      </div>
      <p className="m-0 mt-2 text-xs text-ink-muted">Sent on WhatsApp to the customer. Only one reply can be sent and it cannot be edited.</p>
    </Modal>
  );
}
