import Icon from '../../components/Icon';
import { useAuth } from '../auth/AuthContext';
import { money, mmss } from '../../lib/format';
import OrderActions, { type OrderHandlers } from './OrderActions';
import ReorderNote, { ReorderChip } from './ReorderNote';
import { STATUS } from './status';
import { dueToYou, getTimer, type Order } from './types';

interface Props extends OrderHandlers {
  order: Order;
  storeName: string;
  onOpen: (id: string) => void;
}

export default function OrderCard({ order, storeName, onOpen, ...handlers }: Props) {
  const s = STATUS[order.status];
  const { can } = useAuth();
  const timer = getTimer(order);

  return (
    <article
      className={`flex flex-col overflow-hidden rounded-[20px] border border-line border-t-4 shadow-card ${s.card} ${s.accent}`}
    >
      {/* Clicking the top of the card opens the ticket (FR-120). */}
      <button
        type="button"
        onClick={() => onOpen(order.id)}
        aria-label={`Open ticket for order ${order.id}`}
        className={`block w-full bg-transparent px-5 pb-3.5 pt-[18px] text-left hover:bg-[#FBF9F6] ${s.ink}`}
      >
        <span className="flex items-start justify-between gap-3">
          <span className="flex min-w-0 flex-col gap-2">
            <span className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold uppercase ${s.chip}`}>{s.label}</span>
              {order.reorderOf && <ReorderChip />}
              <span className="font-sans text-[20px] font-bold tracking-tight">#{order.id}</span>
            </span>
            <span className="flex flex-wrap items-baseline gap-x-5 gap-y-1 text-sm">
              <span>{order.placedAt}</span>
              <strong className="font-bold">{money(order.total)}</strong>
              <span>
                Due: <span className={`font-semibold ${s.due}`}>{money(dueToYou(order.total))}</span>
              </span>
              <span className="text-ink-muted">{order.customerPhone}</span>
              <span className="text-ink-muted">{storeName}</span>
            </span>
          </span>
          {timer && (
            <span
              role="timer"
              aria-label={`${mmss(timer.remainingSecs)} ${timer.phase === 'accept' ? 'left to accept' : 'until auto-reject'}`}
              className={`flex h-[60px] w-[60px] shrink-0 items-center justify-center rounded-full border-4 font-sans text-sm font-bold text-st-incoming-fg ${
                timer.phase === 'accept' ? 'border-st-incoming-accent' : 'border-st-declined-accent'
              }`}
            >
              {mmss(timer.remainingSecs)}
            </span>
          )}
        </span>
        {timer?.phase === 'robot' && (
          <span className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-st-incoming-fg px-2.5 py-1 text-xs font-semibold text-white">
            <Icon name="phone" size={12} strokeWidth={2.4} />
            Reminder call placed
          </span>
        )}
      </button>

      <ReorderNote order={order} onOpen={onOpen} className="mx-5 mb-3.5" />

      <div className="mx-5 border-t border-line-soft" />
      <ul className="m-0 flex list-none flex-wrap gap-2.5 px-5 pb-3.5 pt-3.5">
        {order.items.map((i, n) => (
          <li key={n} className="min-w-[160px] flex-1 rounded-xl border border-line px-3.5 py-2.5">
            <strong className="block text-[15px] font-bold">{i.name}</strong>
            <span className="block text-[13px] text-ink-muted">Qty: {i.qty}</span>
            {i.mods && <span className="block text-[12px] text-ink-muted">{i.mods}</span>}
          </li>
        ))}
      </ul>

      {order.status === 'declined' && order.declineReason && (
        <div className="mx-5 mb-3.5 rounded-xl bg-bad-tint px-3.5 py-2.5 text-[13px] text-st-declined-fg">
          <strong>Decline reason:</strong> {order.declineReason.replace(/^Declined: /, '')}
        </div>
      )}

      {can('orders.act') && (order.status === 'incoming' || order.status === 'accepted' || order.status === 'ready') && (
        <div className="flex gap-2.5 px-5 pb-5">
          <OrderActions order={order} variant="card" {...handlers} />
        </div>
      )}
    </article>
  );
}
