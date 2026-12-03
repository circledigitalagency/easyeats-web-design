import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { authApi } from './api';
import { can, type Permission } from './permissions';
import type { Session, SignInInput, User } from './types';

type Status = 'loading' | 'authenticated' | 'anonymous';

interface AuthCtx {
  status: Status;
  user: User | null;
  /** Why the last session ended, shown once on the sign-in page. */
  endedReason: 'idle' | null;
  signIn: (input: SignInInput) => Promise<void>;
  signOut: () => Promise<void>;
  can: (permission: Permission) => boolean;
  /**
   * Counts as activity. The Orders page calls this while its live connection is healthy so a manager who is
   * only watching incoming orders is not signed out (FR-137).
   */
  keepAlive: () => void;
  /** Replaces the signed-in user after they change their own details in Settings. */
  updateUser: (user: User) => void;
}

const Ctx = createContext<AuthCtx | null>(null);
const IDLE_MS = 30 * 60 * 1000; // FR-602, when "Remember me" is off
const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'scroll'] as const;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [status, setStatus] = useState<Status>('loading');
  const [endedReason, setEndedReason] = useState<'idle' | null>(null);
  const sessionRef = useRef<Session | null>(null);
  sessionRef.current = session;

  useEffect(() => {
    let alive = true;
    authApi.restore().then((s) => {
      if (!alive) return;
      setSession(s);
      setStatus(s ? 'authenticated' : 'anonymous');
    });
    return () => {
      alive = false;
    };
  }, []);

  const signIn = useCallback(async (input: SignInInput) => {
    const s = await authApi.signIn(input);
    setEndedReason(null);
    setSession(s);
    setStatus('authenticated');
  }, []);

  const signOut = useCallback(async () => {
    await authApi.signOut();
    setSession(null);
    setStatus('anonymous');
  }, []);

  const updateUser = useCallback((user: User) => setSession((s) => (s ? { ...s, user } : s)), []);

  const keepAlive = useCallback(() => {
    setSession((s) => (s && !s.remember ? { ...s, expiresAt: Date.now() + IDLE_MS } : s));
  }, []);

  // Idle timeout for sessions without "Remember me". Remembered sessions last 30 days.
  useEffect(() => {
    if (status !== 'authenticated') return;
    let last = 0;
    const onActivity = () => {
      const now = Date.now();
      if (now - last > 5000) {
        last = now;
        keepAlive();
      }
    };
    ACTIVITY_EVENTS.forEach((e) => window.addEventListener(e, onActivity, { passive: true }));
    const timer = window.setInterval(() => {
      const s = sessionRef.current;
      if (s && s.expiresAt < Date.now()) {
        setEndedReason('idle');
        void signOut();
      }
    }, 15_000);
    return () => {
      ACTIVITY_EVENTS.forEach((e) => window.removeEventListener(e, onActivity));
      window.clearInterval(timer);
    };
  }, [status, keepAlive, signOut]);

  const value = useMemo<AuthCtx>(
    () => ({
      status,
      user: session?.user ?? null,
      endedReason,
      signIn,
      signOut,
      keepAlive,
      updateUser,
      can: (p) => can(session?.user.role, p),
    }),
    [status, session, endedReason, signIn, signOut, keepAlive, updateUser],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Lets the merged portal supply the signed-in user from their own login. See src/design/integration/DesignProviders.tsx. */
export const AuthBridge = Ctx.Provider;
export type { AuthCtx };

export function useAuth(): AuthCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth must be used inside <AuthProvider>');
  return v;
}
