import { describe, expect, it } from 'vitest';
import { declineSummary, isDeclineReady } from './types';
import { toOrder } from '../../integration/live/orders';

describe('decline reason', () => {
  it('reads as one line for the customer', () => {
    expect(declineSummary({ kind: 'item', item: 'Chicken Burger' })).toBe('Item out of stock: Chicken Burger');
    expect(declineSummary({ kind: 'busy' })).toBe("Currently can't take orders");
    expect(declineSummary({ kind: 'other', text: '  No lettuce ' })).toBe('Other: No lettuce');
  });
  it('needs the detail before it can be sent', () => {
    expect(isDeclineReady(null)).toBe(false);
    expect(isDeclineReady({ kind: 'item', item: '' })).toBe(false);
    expect(isDeclineReady({ kind: 'item', item: 'Cold Drink' })).toBe(true);
    expect(isDeclineReady({ kind: 'other', text: '   ' })).toBe(false);
    expect(isDeclineReady({ kind: 'other', text: 'Fryer broken' })).toBe(true);
    expect(isDeclineReady({ kind: 'busy' })).toBe(true);
  });
  it('their orders carry no reorder links yet', () => {
    const o = toOrder({ id: 1, status: 'DECLINED', declineReason: 'x', items: [] });
    expect(o.reorderOf).toBeUndefined();
    expect(o.reorderedAs).toBeUndefined();
  });
});
