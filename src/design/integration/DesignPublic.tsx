import { useEffect, useMemo, type ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth as useTheirAuth } from '../../components/context/AuthContext';
import { clearSession } from '../../lib/api';
import { AuthBridge, type AuthCtx } from '../features/auth/AuthContext';
import { AuthError, type AuthErrorCode } from '../features/auth/types';
import AboutPage from '../features/website/AboutPage';
import HomePage from '../features/website/HomePage';
import MarketingLayout from '../features/website/MarketingLayout';
import TermsPage from '../features/website/TermsPage';
import PrivacyPage from '../features/website/PrivacyPage';
import BecomeMemberPage from '../features/membership/BecomeMemberPage';
import SupportPage from '../features/support/SupportPage';
import ForgotPasswordPage from '../features/auth/pages/ForgotPasswordPage';
import LoginPage from '../features/auth/pages/LoginPage';
import ActivatePage from '../features/auth/pages/ActivatePage';
import ChangePasswordPage from '../features/auth/pages/ChangePasswordPage';
import ResetPasswordPage from '../features/auth/pages/ResetPasswordPage';
import RecoverAccountPage from '../features/auth/pages/RecoverAccountPage';
import ApiNeeded from './ApiNeeded';

type TheirAuth = {
  user: unknown;
  authReady: boolean;
  login: (identifier: string, password: string, remember?: boolean) => Promise<{ success: boolean; status?: number; message?: string }>;
};

function failureCode(status?: number): AuthErrorCode {
  if (status === 423) return 'account_locked';
  if (status === 429) return 'rate_limited';
  if (status === 403) return 'account_inactive';
  return 'invalid_credentials';
}

/**
 * The frame for every page a visitor sees before signing in. Our sign-in form calls their login(), so their
 * AuthContext remains the only place that signs people in. Also scopes our styles (.ee-design).
 */
export function PublicFrame() {
  const { user, authReady, login } = useTheirAuth() as unknown as TheirAuth;
  const timedOut = new URLSearchParams(useLocation().search).get('reason') === 'timeout';
  useEffect(() => {
    document.documentElement.classList.add('ee-compact');
    return () => document.documentElement.classList.remove('ee-compact');
  }, []);
  const value = useMemo<AuthCtx>(
    () => ({
      status: !authReady ? 'loading' : user ? 'authenticated' : 'anonymous',
      user: null,
      endedReason: timedOut ? 'idle' : null,
      signIn: async ({ email, password, remember }) => {
        const res = await login(email.trim(), password, remember);
        if (!res?.success) throw new AuthError(failureCode(res?.status));
      },
      signOut: async () => undefined,
      keepAlive: () => undefined,
      updateUser: () => undefined,
      can: () => false,
    }),
    [user, authReady, login, timedOut],
  );
  return (
    <AuthBridge value={value}>
      <div className="ee-design min-h-screen">
        <Outlet />
      </div>
    </AuthBridge>
  );
}

/** Signed-in people go to the portal. Everyone else sees the public home page. */
export function DesignHome() {
  const { user, authReady } = useTheirAuth() as unknown as TheirAuth;
  const { search } = useLocation();
  if (!authReady) return null;
  if (user) return <Navigate to="/dashboard" replace />;
  // Their session timer sends people to /?reason=timeout. Our sign-in page explains it.
  if (new URLSearchParams(search).get('reason') === 'timeout') return <Navigate to={`/login${search}`} replace />;
  return (
    <MarketingLayout>
      <HomePage />
    </MarketingLayout>
  );
}

/** Sign-in and recovery pages send a signed-in person to the portal. */
export function DesignAnonymousOnly() {
  const { user, authReady } = useTheirAuth() as unknown as TheirAuth;
  if (authReady && user) return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}

const withApi = (feature: string, page: ReactNode, only?: string[]) => (
  <ApiNeeded feature={feature} only={only}>
    {page}
  </ApiNeeded>
);

export const DesignLogin = () => withApi('auth', <LoginPage />, ['signIn']);
export const DesignForgotPassword = () => withApi('auth', <ForgotPasswordPage />, ['requestPasswordReset']);
export const DesignResetPassword = () => withApi('auth', <ResetPasswordPage />, ['resetPassword']);
export const DesignActivateLink = () => withApi('auth', <ActivatePage flow="link" />, ['validateActivation', 'activate']);
export const DesignActivateOwner = () => withApi('auth', <ActivatePage flow="code" />, ['validateActivation', 'sendActivationCode', 'activate']);

/** Only for someone signed in with a temporary password. Everyone else goes home. */
export function DesignChangePassword() {
  const leave = (to = '/login') => {
    clearSession();
    sessionStorage.removeItem('cp_identifier');
    sessionStorage.removeItem('cp_currentPassword');
    window.location.href = to;
  };
  const { user, authReady } = useTheirAuth() as unknown as TheirAuth & { user: { token?: string; firstLogin?: boolean } | null };
  if (!authReady) return null;
  if (!user?.token || !user?.firstLogin) return <Navigate to="/" replace />;
  return withApi(
    'auth',
    <ChangePasswordPage
      onChanged={() => leave()}
      onBack={() => leave()}
      onHome={() => leave('/')}
    />,
    ['changeFirstPassword'],
  );
}
export const DesignRecover = () => withApi('auth', <RecoverAccountPage />, ['startPhoneRecovery', 'resendRecoveryCode', 'verifyRecoveryCode', 'completeRecovery', 'confirmRecoveryEmail']);
export const DesignMarketing = MarketingLayout; // layout route: renders <Outlet />
export const DesignAbout = () => <AboutPage />;
export const DesignTerms = () => <TermsPage />;
export const DesignPrivacy = () => <PrivacyPage />;
export const DesignBecomeMember = () => withApi('membership', <BecomeMemberPage />);
export const DesignSupport = () => withApi('support', <SupportPage />);

