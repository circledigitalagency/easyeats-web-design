import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { menuApi } from './api';
import type { GroupInput, ImportResult, ItemInput, MenuData } from './types';

/** Loads one store's menu and wraps every change so the page only deals with "did it work". */
export function useMenu(storeId: string) {
  const [data, setData] = useState<MenuData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const seq = useRef(0);

  const reload = useCallback(async () => {
    const mine = ++seq.current;
    try {
      const d = await menuApi.load(storeId);
      if (mine === seq.current) (setData(d), setError(null));
    } catch {
      if (mine === seq.current) setError('We could not load the menu. Please try again.');
    }
  }, [storeId]);

  useEffect(() => {
    setData(null); // never show another store's menu while this one loads
    void reload();
  }, [reload]);

  /** Runs a change, reloads, and reports success. */
  async function act(fn: () => Promise<unknown>, failure: string): Promise<boolean> {
    try {
      await fn();
      await reload();
      return true;
    } catch {
      setError(failure);
      return false;
    }
  }

  /** How many items use each option group. Derived, so it can never drift. */
  const usage = useMemo(() => {
    const m = new Map<string, number>();
    data?.items.forEach((i) => i.groupIds.forEach((g) => m.set(g, (m.get(g) ?? 0) + 1)));
    return m;
  }, [data]);

  return {
    data,
    error,
    clearError: () => setError(null),
    usage,
    saveItem: (item: ItemInput) => act(() => menuApi.saveItem(storeId, item), 'We could not save the item. Nothing was changed.'),
    deleteItem: (id: string) => act(() => menuApi.deleteItem(storeId, id), 'We could not delete the item.'),
    saveGroup: (g: GroupInput) => act(() => menuApi.saveGroup(storeId, g), 'We could not save the option group. Nothing was changed.'),
    addCategory: (name: string) => act(() => menuApi.addCategory(storeId, name), 'We could not add the category.'),
    uploadCatalog: (f: File) => act(() => menuApi.uploadCatalog(storeId, f), 'We could not upload the catalog.'),
    deleteCatalog: (id: string) => act(() => menuApi.deleteCatalog(storeId, id), 'We could not delete the catalog.'),
    async uploadItemImage(f: File): Promise<string | undefined> {
      try {
        return await menuApi.uploadItemImage(storeId, f);
      } catch {
        setError('We could not upload the picture.');
        return undefined;
      }
    },
    /** Flips straight away so the switch feels instant, and puts it back if the server says no. */
    async setAvailable(id: string, available: boolean) {
      setData((d) => d && { ...d, items: d.items.map((i) => (i.id === id ? { ...i, available } : i)) });
      try {
        await menuApi.setAvailable(storeId, id, available);
        return true;
      } catch {
        setError('We could not change availability. It has been put back.');
        void reload();
        return false;
      }
    },
    async importCsv(file: File): Promise<ImportResult | undefined> {
      try {
        const r = await menuApi.importCsv(storeId, file);
        await reload();
        return r;
      } catch {
        setError('We could not import that file.');
        return undefined;
      }
    },
  };
}
