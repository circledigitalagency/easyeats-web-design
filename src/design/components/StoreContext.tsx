import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { useAuth } from '../features/auth/AuthContext';
import type { Store } from '../features/auth/types';

export type { Store };

interface StoreCtx {
  /** Stores the signed-in user may see: all owned (owner) or the one assigned (manager, FR-117). */
  stores: Store[];
  store: Store;
  setStoreId: (id: string) => void;
  /** False when there is nothing to switch to. */
  canSwitch: boolean;
}

const Ctx = createContext<StoreCtx | null>(null);

/** Must sit below <AuthProvider> and only render for a signed-in user. */
export function StoreProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const stores = useMemo(() => user?.stores ?? [], [user]);
  const [storeId, setStoreId] = useState<string | null>(null);
  const value = useMemo<StoreCtx>(() => {
    const store = stores.find((s) => s.id === storeId) ?? stores[0];
    return { stores, store, setStoreId, canSwitch: stores.length > 1 };
  }, [stores, storeId]);
  if (!value.store) return <div className="grid min-h-screen place-items-center p-8 text-ink-soft">No store is linked to this account yet. Contact support.</div>;
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): StoreCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore must be used inside <StoreProvider>');
  return v;
}
