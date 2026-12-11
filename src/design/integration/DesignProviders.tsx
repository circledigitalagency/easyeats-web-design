import { useEffect, useMemo, useState, type ReactNode } from 'react';
import api from '../../lib/api';
import { useAuth as useTheirAuth } from '../../components/context/AuthContext';
import { StoreProvider } from '../components/StoreContext';
import { AuthBridge, type AuthCtx } from '../features/auth/AuthContext';
import { can, type Permission } from '../features/auth/permissions';
import type { Role, Store, User } from '../features/auth/types';

/** Their role names to ours. STORESALES is the name we expect for the new sales role. Change it here if the backend uses another. */
export const ROLE_MAP: Record<string, Role> = {
  STOREOWNER: 'owner',
  STOREMANAGER: 'manager',
  STORESALES: 'sales',
  ADMINISTRATOR: 'admin',
};

/** The parts of their AuthContext (plain JavaScript) that we read. */
interface TheirAuth {
  user: { role: string; userId: string; name: string; email: string } | null;
  authReady: boolean;
  logout: () => void;
}

interface ApiFranchise {
  id: number | string;
  name?: string;
  status?: string;
}
interface ApiMe {
  name?: string;
  firstName?: string;
  surname?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  cellphone?: string;
  companyName?: string;
}

const initialsOf = (name: string): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join('') || 'ST';

/** Stores for the store switcher. Franchises still waiting for approval or rejected cannot take orders, so they are left out. */
export function toStores(list: ApiFranchise[]): Store[] {
  return list
    .filter((f) => !f.status || f.status.toUpperCase() === 'ACTIVE')
    .map((f) => {
      const name = f.name?.trim() || 'Unnamed franchise';
      return { id: String(f.id), name, initials: initialsOf(name) };
    });
}

/**
 * Connects our screens to their sign-in. Their AuthContext stays the only place that signs people in and
 * out. This reads who is signed in, loads their stores from /api/franchises and their name from /api/users/me,
 * and hands both to our screens in the shape they expect.
 */
export default function DesignProviders({ children }: { children: ReactNode }) {
  const { user: their, authReady, logout } = useTheirAuth() as unknown as TheirAuth;
  const [stores, setStores] = useState<Store[] | null>(null);
  const [me, setMe] = useState<ApiMe | null>(null);

  useEffect(() => {
    if (!their) return;
    let alive = true;
    Promise.resolve(api.get('/api/franchises'))
      .then((r) => alive && setStores(toStores(Array.isArray(r?.data) ? r.data : (r?.data?.content ?? []))))
      .catch(() => alive && setStores([]));
    Promise.resolve(api.get('/api/users/me'))
      .then((r) => alive && setMe(r?.data ?? {}))
      .catch(() => alive && setMe({}));
    return () => {
      alive = false;
    };
  }, [their]);

  const value = useMemo<AuthCtx | null>(() => {
    if (!their) return null;
    const role: Role = ROLE_MAP[String(their.role).toUpperCase()] ?? 'manager';
    const full = (me?.name || their.name || '').trim();
    const [first, ...rest] = full.split(/\s+/);
    const user: User = {
      id: their.userId,
      firstName: me?.firstName || first || 'User',
      surname: me?.surname || me?.lastName || rest.join(' ') || '',
      email: me?.email || their.email,
      phone: me?.phone || me?.cellphone || null,
      role,
      organisation: me?.companyName,
      status: 'active',
      stores: stores ?? [],
    };
    return {
      status: 'authenticated',
      user,
      endedReason: null,
      signIn: () => Promise.reject(new Error('Sign in is handled by the portal login.')),
      signOut: async () => {
        logout(); // theirs clears the session and heads for the website...
        window.location.href = '/login'; // ...we send people to sign-in instead; the last address set wins.
      },
      // Their session timer listens for these. Counts as activity (FR-137).
      keepAlive: () => window.dispatchEvent(new Event('mousemove')),
      // Settings returns what changed. Keep it so the menu and header show the new name or number.
      updateUser: (next) => setMe((m) => ({ ...m, firstName: next.firstName, surname: next.surname, phone: next.phone ?? undefined })),
      can: (p: Permission) => can(role, p),
    };
  }, [their, me, stores, logout]);

  if (!authReady || !their || !value || stores === null) return <div className="grid min-h-screen place-items-center text-ink-muted">Loading…</div>;
  return (
    <AuthBridge value={value}>
      <StoreProvider>{children}</StoreProvider>
    </AuthBridge>
  );
}
