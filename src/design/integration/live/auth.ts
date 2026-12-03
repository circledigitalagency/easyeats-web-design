import api from '../../../lib/api';
import type { AuthApi } from '../../features/auth/authApi';

/**
 * Sign-in and recovery against their backend. Their AuthContext still owns the session: the sign-in form
 * calls its login() through DesignPublic, so signIn, signOut and restore are listed here as connected and do nothing.
 */
const handledByPortal = () => Promise.reject(new Error('Handled by the portal AuthContext (see DesignPublic).'));

export const live: Partial<AuthApi> = {
  signIn: handledByPortal,
  signOut: () => Promise.resolve(),
  restore: () => Promise.resolve(null),
  // Their endpoint answers the same whether or not the account exists, and so does ours. Errors are swallowed on purpose (FR-607).
  requestPasswordReset: (identifier) =>
    api
      .post('/api/auth/forgot-password', { identifier: identifier.trim() })
      .then(() => undefined)
      .catch(() => undefined),
  resetPassword: (token, newPassword) => api.post('/api/auth/reset-password', { token, newPassword }).then(() => undefined),
};
