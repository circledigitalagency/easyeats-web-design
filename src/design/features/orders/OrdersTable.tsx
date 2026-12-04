import { money, mmss } from '../../lib/format';
import OrderActions, { type OrderHandlers } from './OrderActions';
import { STATUS } from './status';
import { dueToYou, getTimer, type Order } from './types';

export type SortKey = 'id' | 'total';
export type SortDir = 'asc' | 'desc';

interface Props extends OrderHandlers {
  orders: Order[];
  sortKey: SortKey;
  sortDir: SortDir;
  onSort: (key: SortKey) => void;
  onOpen: (id: string) => void;
}

const COLS =
  'grid grid-cols-[96px_72px_minmax(180px,1.6fr)_112px_108px_108px_minmax(150px,1.1fr)_200px] items-center gap-3 px-5';

function SortHeader({ label, active, dir, onClick }: { label: string; active: boolean; dir: SortDir; onClick: () => void }) {
  return (
    <button
      type="button"
      role="columnheader"
      onClick={onClick}
      aria-label={`Sort by ${label.toLowerCase()}`}
      className="inline-flex min-h-[44px] items-center gap-1 bg-transparent p-0 text-left uppercase tracking-widest"
    >
      {label} {active ? (dir === 'asc' ? '↑' : '↓') : ''}
    </button>
  );
}

export default function OrdersTable({ orders, sortKey, sortDir, onSort, onOpen, ...handlers }: Props) {
  return (
    <div className="overflow-x-auto rounded-[20px] border border-line bg-white shadow-card">
      <div role="table" aria-label="Orders" className="min-w-[1100px]">
        <div
          role="row"
          className={`${COLS} border-b border-line-soft bg-[#FBF9F6] py-1.5 text-xs font-bold uppercase tracking-widest text-ink-muted`}
        >
          <SortHeader label="Order" active={sortKey === 'id'} dir={sortDir} onClick={() => onSort('id')} />
          <span role="columnheader">Placed</span>
          <span role="columnheader">Items</span>
          <span role="columnheader">Status</span>
          <SortHeader label="Total" active={sortKey === 'total'} dir={sortDir} onClick={() => onSort('total')} />
          <span role="columnheader">Due to you</span>
          <span role="columnheader">Time left / note</span>
          <span role="columnheader" className="text-right">
            Action
          </span>
        </div>

        {orders.map((o) => {
          const s = STATUS[o.status];
          const timer = getTimer(o);
          const summary = o.items.map((i) => `${i.qty}× ${i.name}`).join(', ');
          return (
            <div
              key={o.id}
              role="row"
              className={`${COLS} border-b border-line-soft py-2.5 text-sm ${s.card} ${s.ink}`}
            >
              <button
                type="button"
                role="cell"
                onClick={() => onOpen(o.id)}
                aria-label={`Open ticket for order ${o.id}`}
                className="min-h-[44px] bg-transparent p-0 text-left font-sans text-base font-bold underline decoration-[#D9D1C5] underline-offset-4"
              >
                #{o.id}
                {o.reorderOf && <span className="ml-2 align-middle text-xs font-bold text-ink-muted no-underline">REORDER</span>}
              </button>
              <span role="cell" className="text-ink-muted">
                {o.placedAt}
              </span>
              <span role="cell" className="min-w-0 truncate" title={summary}>
                {summary}
              </span>
              <span role="cell">
                <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${s.chip}`}>{s.label}</span>
              </span>
              <span role="cell" className="font-semibold">
                {money(o.total)}
              </span>
              <span role="cell" className={`font-semibold ${s.due}`}>
                {money(dueToYou(o.total))}
              </span>
              <span role="cell" className="flex min-w-0 flex-col gap-1">
                {timer && (
                  <>
                    <span className="flex items-baseline gap-2">
                      <strong className="font-sans text-lg font-bold text-st-incoming-fg">
                        {mmss(timer.remainingSecs)}
                      </strong>
                      <span className="text-xs font-semibold text-st-incoming-fg">
                        {timer.phase === 'accept' ? 'left to accept' : 'until auto-reject'}
                      </span>
                    </span>
                    <span className="h-1 overflow-hidden rounded-full bg-[#F3DFB5]">
                      <span
                        className={`block h-full ${timer.phase === 'accept' ? 'bg-st-incoming-accent' : 'bg-st-declined-accent'}`}
                        style={{ width: `${Math.round(timer.fraction * 100)}%` }}
                      />
                    </span>
                  </>
                )}
                {o.status === 'declined' && (
                  <span className="text-[13px] font-semibold text-st-declined-fg">{o.declineReason}</span>
                )}
                {(o.status === 'accepted' || o.status === 'ready' || o.status === 'completed') && (
                  <span className="text-side-label" aria-label="No time limit">
                    —
                  </span>
                )}
              </span>
              <span role="cell" className="flex justify-end gap-2">
                <OrderActions order={o} variant="row" {...handlers} />
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
