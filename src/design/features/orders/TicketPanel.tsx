import { useEffect } from 'react';
import Icon from '../../components/Icon';
import { useAuth } from '../auth/AuthContext';
import { money } from '../../lib/format';
import OrderActions, { type OrderHandlers } from './OrderActions';
import ReorderNote, { ReorderChip } from './ReorderNote';
import { STATUS } from './status';
import { dueToYou, PLATFORM_FEE, type Order } from './types';

interface Props extends OrderHandlers {
  order: Order;
  storeName: string;
  onClose: () => void;
  /** Opens another order's ticket, for the reorder links. */
  onOpen?: (id: string) => void;
}

/** Slide-in order ticket (FR-120): items, quantities, modifiers, notes, totals. */
export default function TicketPanel({ order, storeName, onClose, onOpen, ...handlers }: Props) {
  const s = STATUS[order.status];
  const { can } = useAuth();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const hasActions = can('orders.act') && (order.status === 'incoming' || order.status === 'accepted' || order.status === 'ready');

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <button
        type="button"
        aria-label="Close order ticket"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-[rgba(20,17,14,0.55)]"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`Order ticket ${order.id}`}
        className="relative flex h-full w-[440px] max-w-full flex-col overflow-y-auto bg-white shadow-[-24px_0_60px_rgba(20,17,14,0.3)]"
      >
        <div className="flex items-start justify-between gap-3 border-b border-line-soft px-6 pb-4 pt-6">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">Order ticket</span>
            <span className="font-sans text-[28px] font-bold tracking-tight">#{order.id}</span>
            <span className={`self-start rounded-full px-2.5 py-1 text-xs font-bold ${s.chip}`}>{s.label}</span>
            {order.completedVia && <span className="text-[13px] text-ink-muted">{order.completedVia === 'code' ? 'Closed with the order code' : 'Closed without a code'}</span>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-line-strong bg-white"
          >
            <Icon name="close" size={18} strokeWidth={2.4} />
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-5 px-6 py-5">
          <dl className="m-0 flex justify-between gap-3 text-sm">
            {[
              ['Placed', order.placedAt],
              ['Store', storeName],
              ['Type', order.handoff === 'delivery' ? 'Delivery' : 'Collection'],
              ['Customer', order.customerPhone],
            ].map(([k, v]) => (
              <div key={k} className="flex flex-col gap-0.5">
                <dt className="text-xs text-ink-muted">{k}</dt>
                <dd className="m-0 font-semibold">{v}</dd>
              </div>
            ))}
          </dl>

          {onOpen && (order.reorderOf || order.reorderedAs) && (
            <div className="flex flex-col gap-2 rounded-2xl border border-line px-4 py-3">
              {order.reorderOf && (
                <span className="self-start">
                  <ReorderChip />
                </span>
              )}
              <ReorderNote order={order} onOpen={onOpen} />
            </div>
          )}

          <section>
            <h2 className="m-0 mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">Items</h2>
            {order.items.map((it, i) => (
              <div key={i} className="flex gap-3.5 border-t border-line-soft py-3">
                <span className="inline-flex h-9 min-w-[36px] flex-none items-center justify-center rounded-[10px] bg-brand-tint font-sans text-sm font-bold text-brand-deep">
                  {it.qty}×
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className="text-[15px] font-semibold">{it.name}</span>
                  <span className="text-[13px] text-ink-muted">{it.mods ?? 'No modifiers'}</span>
                </span>
              </div>
            ))}
          </section>

          <section className="flex flex-col gap-1 rounded-2xl bg-[#FFF6E3] px-4 py-3.5">
            <h2 className="m-0 text-xs font-bold uppercase tracking-[0.14em] text-st-incoming-fg">Customer notes</h2>
            <span className="text-sm">{order.notes}</span>
          </section>

          <section className="flex flex-col gap-2 border-t border-line-soft pt-3 text-sm text-ink-soft">
            <div className="flex justify-between">
              <span>Order total</span>
              <strong className="text-ink">{money(order.total)}</strong>
            </div>
            <div className="flex justify-between">
              <span>Platform fee</span>
              <span>− {money(PLATFORM_FEE)}</span>
            </div>
            <div className="flex items-baseline justify-between text-[15px] font-bold text-ink">
              <span>Due to you</span>
              <span className="font-sans text-2xl text-good">{money(dueToYou(order.total))}</span>
            </div>
          </section>
        </div>

        {hasActions && (
          <div className="flex gap-2.5 border-t border-line-soft px-6 pb-6 pt-4">
            <OrderActions order={order} variant="card" {...handlers} />
          </div>
        )}
      </aside>
    </div>
  );
}
