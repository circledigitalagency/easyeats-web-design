import { useCallback, useEffect, useRef, useState } from 'react';
import type { Order } from './types';

const KEY = 'orders.push';
const supported = () => typeof window !== 'undefined' && 'Notification' in window;

const readOn = () => {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
};

export type PushState = { on: boolean; blocked: boolean; supported: boolean; set: (next: boolean) => void };

/**
 * A browser notification when a new order arrives. It works while the portal is open in a tab, even a background one.
 * It does not reach a closed browser: that needs the backend to send web push (listed in the orders API needs).
 */
export function usePushAlerts(orders: Order[], loading: boolean): PushState {
  const [on, setOn] = useState(readOn);
  const [blocked, setBlocked] = useState(() => supported() && Notification.permission === 'denied');
  const seen = useRef<Set<string> | null>(null);

  // Remember which incoming orders were already there, so only a new one rings.
  useEffect(() => {
    if (loading) return;
    const ids = orders.filter((o) => o.status === 'incoming').map((o) => o.id);
    if (seen.current === null) {
      seen.current = new Set(ids);
      return;
    }
    const fresh = orders.filter((o) => o.status === 'incoming' && !seen.current!.has(o.id));
    ids.forEach((id) => seen.current!.add(id));
    if (!on || !supported() || Notification.permission !== 'granted') return;
    for (const o of fresh) {
      try {
        new Notification(`New order #${o.id}`, { body: `${o.items.length} ${o.items.length === 1 ? 'item' : 'items'} · accept or decline within 2 minutes`, tag: `order-${o.id}` });
      } catch {
        /* some browsers only allow notifications from a service worker */
      }
    }
  }, [orders, loading, on]);

  const set = useCallback(async (next: boolean) => {
    if (!next) {
      setOn(false);
      try {
        localStorage.setItem(KEY, '0');
      } catch {
        /* nothing to do */
      }
      return;
    }
    if (!supported()) return;
    const result = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
    setBlocked(result === 'denied');
    if (result !== 'granted') return;
    setOn(true);
    try {
      localStorage.setItem(KEY, '1');
    } catch {
      /* nothing to do */
    }
  }, []);

  return { on: on && !blocked, blocked, supported: supported(), set: (n) => void set(n) };
}
