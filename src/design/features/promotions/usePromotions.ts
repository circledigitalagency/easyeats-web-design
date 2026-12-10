import { useCallback, useEffect, useRef, useState } from 'react';
import { promotionsApi } from './api';
import type { MenuPick, Promotion } from './types';

/** One store's promotions. Clears when the store changes so another store's list is never shown. */
export function usePromotions(storeId: string) {
  const [data, setData] = useState<Promotion[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const seq = useRef(0);

  const reload = useCallback(async () => {
    const mine = ++seq.current;
    try {
      const list = await promotionsApi.list(storeId);
      if (mine === seq.current) (setData(list), setError(null));
    } catch {
      if (mine === seq.current) setError('We could not load your promotions. Please try again.');
    }
  }, [storeId]);

  useEffect(() => {
    setData(null);
    void reload();
  }, [reload]);

  return { data, error, reload };
}

/** The menu categories a promotion at this store can apply to. */
export function useMenuTargets(storeId: string) {
  const [targets, setTargets] = useState<string[] | null>(null);
  useEffect(() => {
    let live = true;
    setTargets(null);
    promotionsApi.menuTargets(storeId).then(
      (t) => live && setTargets(t),
      () => live && setTargets([]),
    );
    return () => {
      live = false;
    };
  }, [storeId]);
  return targets;
}

/** The items on this store's menu, for promotions that apply to specific items. */
export function useMenuItems(storeId: string) {
  const [items, setItems] = useState<MenuPick[] | null>(null);
  useEffect(() => {
    let live = true;
    setItems(null);
    promotionsApi.menuItems(storeId).then(
      (t) => live && setItems(t),
      () => live && setItems([]),
    );
    return () => {
      live = false;
    };
  }, [storeId]);
  return items;
}
