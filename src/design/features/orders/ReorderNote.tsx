import type { Order } from './types';

interface Props {
  order: Order;
  onOpen: (id: string) => void;
  className?: string;
}

const LINK = 'bg-transparent p-0 font-semibold text-brand-deep underline underline-offset-2 hover:no-underline';

/** Links an order to the one it replaces, or to the reorder that replaced it, and warns when a reorder still has the item that was out of stock. */
export default function ReorderNote({ order, onOpen, className = '' }: Props) {
  const from = order.reorderOf;
  const to = order.reorderedAs;
  if (!from && !to) return null;
  const stillHasItem = !!from?.item && order.status === 'incoming' && order.items.some((i) => i.name === from.item);

  return (
    <div className={`flex flex-col gap-2 text-[13px] ${className}`}>
      {from && (
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <span>
            Replaces <strong>#{from.id}</strong>, declined: {from.reason}
          </span>
          <button type="button" onClick={() => onOpen(from.id)} className={LINK}>
            View declined order
          </button>
        </div>
      )}
      {to && (
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <span>
            Reordered as <strong>#{to}</strong>
          </span>
          <button type="button" onClick={() => onOpen(to)} className={LINK}>
            View reorder
          </button>
        </div>
      )}
      {stillHasItem && (
        <div role="note" className="rounded-xl bg-warn-tint px-3.5 py-2.5 font-semibold text-st-incoming-fg">
          This order includes <strong>{from?.item}</strong>, which was out of stock on #{from?.id}. Check stock before accepting.
        </div>
      )}
    </div>
  );
}

export const ReorderChip = () => <span className="inline-flex rounded-full bg-page px-2.5 py-1 text-xs font-bold text-ink-soft">REORDER</span>;
