import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import HomePage from '../website/HomePage';
import MarketingLayout from '../website/MarketingLayout';
import { useAuth } from './AuthContext';
import type { Permission } from './permissions';

/** Everything under it needs a signed-in user. Remembers where they were going. A visitor who is not signed in lands on the public home page instead of the sign-in form. */
export function RequireAuth() {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <div className="grid min-h-screen place-items-center text-ink-muted">Loading…</div>;
  if (status === 'anonymous' && location.pathname === '/')
    return (
      <MarketingLayout>
        <HomePage />
      </MarketingLayout>
    );
  if (status === 'anonymous') return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return <Outlet />;
}

/** Sign-in and recovery pages bounce an already signed-in user to the dashboard. */
export function PublicOnly() {
  const { status } = useAuth();
  if (status === 'authenticated') return <Navigate to="/" replace />;
  return <Outlet />;
}

/** Route-level permission check. Hiding a menu link is not security, so routes check as well. */
export function RequirePermission({ permission, children }: { permission: Permission; children: ReactNode }) {
  const { can } = useAuth();
  if (!can(permission)) return <NoAccess />;
  return <>{children}</>;
}

/** Inline gate for buttons and sections. */
export function Can({ permission, children, fallback = null }: { permission: Permission; children: ReactNode; fallback?: ReactNode }) {
  const { can } = useAuth();
  return <>{can(permission) ? children : fallback}</>;
}

export function NoAccess() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-start gap-3 px-8 py-20">
      <h1 className="font-heading text-3xl font-normal tracking-tight">You don't have access to this page</h1>
      <p className="text-ink-soft">Your role doesn't include it. If you think that's wrong, ask the franchise owner or contact support.</p>
    </div>
  );
}
