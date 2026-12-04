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
  const summary = order.items.map((i) => `${i.qty}× ${i.name}`).join(', ');

  return (
    <article
      className={`flex flex-col overflow-hidden rounded-[20px] border border-line border-t-4 shadow-card ${s.card} ${s.accent}`}
    >
      {/* Clicking the card body opens the ticket (FR-120). */}
      <button
        type="button"
        onClick={() => onOpen(order.id)}
        aria-label={`Open ticket for order ${order.id}`}
        className={`block w-full bg-transparent px-5 pb-3.5 pt-[18px] text-left hover:bg-[#FBF9F6] ${s.ink}`}
      >
        <span className="flex items-center justify-between gap-3">
          <span className="font-sans text-[22px] font-bold tracking-tight">#{order.id}</span>
          <span className="flex items-center gap-1.5">
            {order.reorderOf && <ReorderChip />}
            <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${s.chip}`}>{s.label}</span>
          </span>
        </span>
        <span className="mt-0.5 block text-[13px] text-ink-muted">
          Placed {order.placedAt} · {storeName}
        </span>
        <span className="mt-3 block text-sm leading-normal">{summary}</span>
      </button>

      <ReorderNote order={order} onOpen={onOpen} className="mx-5 mb-3.5" />

      {timer && (
        <div className="mx-5 mb-3.5 flex flex-col gap-2 rounded-2xl bg-[#FFF6E3] px-3.5 py-3">
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-sans text-[26px] font-bold tracking-tight text-st-incoming-fg">
              {mmss(timer.remainingSecs)}
            </span>
            <span className="text-[13px] font-semibold text-st-incoming-fg">
              {timer.phase === 'accept' ? 'left to accept' : 'until auto-reject'}
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-[#F3DFB5]">
            <div
              className={`h-full rounded-full ${timer.phase === 'accept' ? 'bg-st-incoming-accent' : 'bg-st-declined-accent'}`}
              style={{ width: `${Math.round(timer.fraction * 100)}%` }}
            />
          </div>
          {timer.phase === 'robot' && (
            <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-st-incoming-fg px-2.5 py-1 text-xs font-semibold text-white">
              <Icon name="phone" size={12} strokeWidth={2.4} />
              Reminder call placed
            </span>
          )}
        </div>
      )}

      {order.status === 'declined' && order.declineReason && (
        <div className="mx-5 mb-3.5 rounded-xl bg-bad-tint px-3.5 py-2.5 text-[13px] font-semibold text-st-declined-fg">
          {order.declineReason}
        </div>
      )}

      <div className="mt-auto flex items-baseline justify-between gap-3 border-t border-line-soft px-5 py-3.5 text-[13px] text-ink-muted">
        <span>
          Order total <strong className={`text-[15px] font-bold ${s.ink}`}>{money(order.total)}</strong>
        </span>
        <span>
          Due to you <strong className={`text-[15px] font-bold ${s.due}`}>{money(dueToYou(order.total))}</strong>
        </span>
      </div>

      {can('orders.act') && (order.status === 'incoming' || order.status === 'accepted' || order.status === 'ready') && (
        <div className="flex gap-2.5 px-5 pb-5">
          <OrderActions order={order} variant="card" {...handlers} />
        </div>
      )}
    </article>
  );
}
