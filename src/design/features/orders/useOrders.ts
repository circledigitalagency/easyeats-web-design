import { useCallback, useEffect, useReducer, useState } from 'react';
import { isLive } from '../../integration/featureApi';
import { ordersApi } from './api';
import { AUTO_REJECT_SECS, declineSummary, OrdersError, type DeclineInput, type Order } from './types';

type Action =
  | { type: 'loaded'; orders: Order[] }
  | { type: 'tick' }
  | { type: 'patch'; id: string; patch: Partial<Order> };

function reducer(state: Order[], action: Action): Order[] {
  switch (action.type) {
    case 'loaded':
      return action.orders;
    case 'patch':
      return state.map((o) => (o.id === action.id ? { ...o, ...action.patch } : o));
    case 'tick': {
      if (!state.some((o) => o.status === 'incoming')) return state;
      // Each incoming order has its own independent timer (FR-135). The server is authoritative;
      // this client tick only drives the countdown display and a local auto-reject preview.
      return state.map((o) => {
        if (o.status !== 'incoming') return o;
        const elapsedSecs = o.elapsedSecs + 1;
        if (elapsedSecs >= AUTO_REJECT_SECS) {
          return { ...o, elapsedSecs, status: 'declined', declineReason: 'Auto-rejected: no response within 5 minutes' };
        }
        return { ...o, elapsedSecs };
      });
    }
    default:
      return state;
  }
}

export function useOrders(storeId: string) {
  const [orders, dispatch] = useReducer(reducer, []);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    ordersApi.list(storeId).then((list) => {
      if (!active) return;
      dispatch({ type: 'loaded', orders: list });
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [storeId]);

  // Their live socket (STOMP) is not wired in yet. Against the real backend the list is fetched again every 15 seconds instead.
  useEffect(() => {
    if (!isLive('orders', 'list')) return;
    const t = window.setInterval(() => {
      ordersApi.list(storeId).then((list) => dispatch({ type: 'loaded', orders: list }), () => undefined);
    }, 15_000);
    return () => window.clearInterval(t);
  }, [storeId]);

  useEffect(() => {
    const t = window.setInterval(() => dispatch({ type: 'tick' }), 1000);
    return () => window.clearInterval(t);
  }, []);

  // Optimistic updates. TODO: on a 409 Conflict, refetch and show an inline error (FR-126, FR-129).
  const accept = useCallback((id: string) => {
    dispatch({ type: 'patch', id, patch: { status: 'accepted' } });
    void ordersApi.accept(id);
  }, []);

  /** Waits for the server before the order moves to Declined, so a lost connection or an order someone else took is reported, not hidden. */
  const decline = useCallback(async (id: string, reason: DeclineInput) => {
    try {
      await ordersApi.decline(id, reason);
    } catch (e) {
      if (e instanceof OrdersError && e.code === 'taken') ordersApi.list(storeId).then((list) => dispatch({ type: 'loaded', orders: list }), () => undefined);
      throw e;
    }
    dispatch({ type: 'patch', id, patch: { status: 'declined', declineReason: `Declined: ${declineSummary(reason)}` } });
  }, [storeId]);

  const markReady = useCallback((id: string) => {
    dispatch({ type: 'patch', id, patch: { status: 'ready' } });
    void ordersApi.ready(id);
  }, []);

  /** True when the order closed. False when the typed code was wrong, and the order stays Ready. */
  const complete = useCallback(async (id: string, code?: string): Promise<boolean> => {
    try {
      if (code === undefined) await ordersApi.complete(id);
      else await ordersApi.completeWithCode(id, code);
    } catch (e) {
      if (e instanceof OrdersError && e.code === 'code_wrong') return false;
      throw e;
    }
    dispatch({ type: 'patch', id, patch: { status: 'completed', completedVia: code === undefined ? 'manual' : 'code' } });
    return true;
  }, []);

  return { orders, loading, accept, decline, markReady, complete };
}
