import { useCallback, useEffect, useState } from 'react';
import type { NotificationPrefs } from './types';

const KEY = 'ee.notify';
export const DEFAULT_PREFS: NotificationPrefs = { push: true, sound: true, review: false };

/** Per browser. Storage can throw (private windows) or be empty, so every access is guarded. */
export function loadPrefs(): NotificationPrefs {
  try {
    const raw = localStorage.getItem(KEY);
    return { ...DEFAULT_PREFS, ...(raw ? (JSON.parse(raw) as Partial<NotificationPrefs>) : {}) };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}
export function savePrefs(p: NotificationPrefs) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* the switch still works for this visit */
  }
}

export type Permission = 'granted' | 'denied' | 'default' | 'unsupported';
export const permissionNow = (): Permission => (typeof Notification === 'undefined' ? 'unsupported' : Notification.permission);

/** Preferences of this browser, plus what the browser itself allows. The order alerts read the same values. */
export function useNotificationPrefs() {
  const [prefs, setPrefs] = useState(loadPrefs);
  const [permission, setPermission] = useState<Permission>(permissionNow);

  useEffect(() => {
    const on = () => setPermission(permissionNow());
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, []);

  const set = useCallback((patch: Partial<NotificationPrefs>) => {
    setPrefs((p) => {
      const next = { ...p, ...patch };
      savePrefs(next);
      return next;
    });
  }, []);

  const ask = useCallback(async () => {
    if (typeof Notification === 'undefined') return;
    setPermission((await Notification.requestPermission()) as Permission);
  }, []);

  return { prefs, set, permission, ask };
}
