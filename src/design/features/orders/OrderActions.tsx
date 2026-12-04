import Icon from '../../components/Icon';
import { useAuth } from '../auth/AuthContext';
import type { Order } from './types';

export interface OrderHandlers {
  onAccept: (id: string) => void;
  onDecline: (id: string) => void; // opens the reason modal
  onReady: (id: string) => void;
  onComplete: (id: string) => void;
}

interface Props extends OrderHandlers {
  order: Order;
  /** card = full width stacked buttons, row = compact table buttons */
  variant: 'card' | 'row';
}

/** The action buttons for each state (TXN FR-109, FR-123, MC FR-270). */
export default function OrderActions({ order, variant, onAccept, onDecline, onReady, onComplete }: Props) {
  const { can } = useAuth();
  if (!can('orders.act')) return null; // sales is view only
  const base = 'inline-flex min-h-[48px] items-center justify-center gap-2 font-bold';
  const size = variant === 'card' ? `${base} flex-1 rounded-[14px] text-[15px] uppercase tracking-wide` : `${base} min-h-[44px] rounded-xl px-4 text-sm`;

  if (order.status === 'incoming') {
    return (
      <>
        <button type="button" onClick={() => onAccept(order.id)} className={`${size} bg-good text-white`}>
          Accept
        </button>
        <button
          type="button"
          onClick={() => onDecline(order.id)}
          className={`${size} ${variant === 'card' ? 'border-2 border-bad text-bad' : 'border border-[#D9D1C5] text-ink'} bg-white hover:bg-page`}
        >
          Decline
        </button>
      </>
    );
  }
  if (order.status === 'accepted') {
    return (
      <button type="button" onClick={() => onReady(order.id)} className={`${size} bg-[#2563EB] text-white`}>
        Ready
      </button>
    );
  }
  if (order.status === 'ready') {
    // Solid grey, white text, check icon, min 48px tall (MC FR-275).
    return (
      <button type="button" onClick={() => onComplete(order.id)} className={`${size} bg-[#6B7280] text-white`}>
        <Icon name="check" size={variant === 'card' ? 18 : 16} strokeWidth={2.6} />
        Mark Completed
      </button>
    );
  }
  return null;
}
