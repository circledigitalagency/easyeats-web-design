import api from '../../../lib/api';
import { AuthError, type ActivationDetails, type LinkProblem, type RecoveryChallenge } from '../../features/auth/types';
import type { AuthApi } from '../../features/auth/authApi';
import { normaliseZaPhone } from '../../lib/phone';

/**
 * Sign-in and recovery against their backend. Their AuthContext still owns the session: the sign-in form
 * calls its login() through DesignPublic, so signIn, signOut and restore are listed here as connected and do nothing.
 */
const handledByPortal = () => Promise.reject(new Error('Handled by the portal AuthContext (see DesignPublic).'));

/** Their SMS codes last this long when the response does not say. */
const CODE_SECONDS = 180;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_RESENDS = 3;

interface Failure {
  response?: { status?: number; data?: { message?: string; attemptsLeft?: number; remainingAttempts?: number } };
}
const failure = (e: unknown) => {
  const r = (e as Failure).response;
  return { status: r?.status, msg: String(r?.data?.message ?? '').toLowerCase(), left: r?.data?.attemptsLeft ?? r?.data?.remainingAttempts };
};

/** Where the person is in an SMS recovery. Their steps lean on each other: the identifier and number go with every call, and the token from verify authorises the reset. */
let recovery: { identifier: string; phoneNumber: string; token: string; resendsLeft: number } | null = null;

export function challengeOf(expiresInSeconds: unknown, resendsLeft: number, now = Date.now()): RecoveryChallenge {
  const secs = Number(expiresInSeconds) > 0 ? Number(expiresInSeconds) : CODE_SECONDS;
  return { expiresAt: now + secs * 1000, resendAvailableAt: now + RESEND_COOLDOWN_MS, resendsLeft };
}

const sendCode = (r: NonNullable<typeof recovery>) => api.post('/api/otp/recovery/send-phone', { identifier: r.identifier, phoneNumber: r.phoneNumber });

interface ApiActivation {
  name?: string;
  surname?: string;
  email?: string;
  phoneNumber?: string;
  role?: string;
  franchiseName?: string;
}

const ROLE_WORDS: Record<string, string> = { STOREOWNER: 'Franchise owner', STOREMANAGER: 'Store manager', STORESALES: 'Sales', ADMINISTRATOR: 'Administrator' };

export function toActivation(d: ApiActivation): ActivationDetails {
  return { name: d.name ?? '', surname: d.surname ?? '', email: d.email ?? '', phone: d.phoneNumber || undefined, role: d.role ? (ROLE_WORDS[d.role.toUpperCase()] ?? d.role) : undefined, store: d.franchiseName || undefined };
}

/** Their invite check says why a link failed in `reason`. */
export function linkProblem(e: unknown): LinkProblem {
  const r = String((e as { response?: { data?: { reason?: string } } }).response?.data?.reason ?? '').toUpperCase();
  return r === 'EXPIRED' ? 'expired' : r === 'USED' ? 'used' : r === 'INVALIDATED' ? 'invalidated' : 'not_found';
}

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
  // Their reset page never checks the link first, it only submits. So the check passes and a bad link is caught on submit.
  validateResetToken: (token) => Promise.resolve(token.trim().length > 0),
  async resetPassword(token, newPassword) {
    try {
      await api.post('/api/auth/reset-password', { token, newPassword });
    } catch (e) {
      const { status, msg } = failure(e);
      if (/weak|strength|complexity|at least/.test(msg)) throw new AuthError('weak_password');
      throw new AuthError(status === 400 || status === 404 || status === 410 || /token|link|expired|invalid/.test(msg) ? 'token_invalid' : 'weak_password');
    }
  },
  async startPhoneRecovery(phone, identifier = '') {
    const next = { identifier: identifier.trim(), phoneNumber: normaliseZaPhone(phone) ?? phone, token: '', resendsLeft: MAX_RESENDS };
    try {
      const res = await sendCode(next);
      recovery = next;
      return { status: 'sent', challenge: challengeOf(res.data?.expiresInSeconds, MAX_RESENDS) };
    } catch (e) {
      const { status, msg } = failure(e);
      if (status === 404 || /no verified|not registered|no (phone|cellphone)/.test(msg)) return { status: 'no_phone' };
      throw new AuthError('sms_unavailable');
    }
  },

  async resendRecoveryCode() {
    if (!recovery) throw new AuthError('recovery_session_expired');
    if (recovery.resendsLeft <= 0) throw new AuthError('resend_limit');
    try {
      const res = await sendCode(recovery);
      recovery.resendsLeft -= 1;
      return challengeOf(res.data?.expiresInSeconds, recovery.resendsLeft);
    } catch (e) {
      throw new AuthError(failure(e).status === 429 ? 'resend_limit' : 'sms_unavailable');
    }
  },

  async verifyRecoveryCode(code) {
    if (!recovery) throw new AuthError('recovery_session_expired');
    try {
      const res = await api.post('/api/otp/recovery/verify-phone', { identifier: recovery.identifier, phoneNumber: recovery.phoneNumber, code });
      recovery.token = String(res.data?.recoverySessionToken ?? '');
    } catch (e) {
      const { status, msg, left } = failure(e);
      if (status === 429 || /locked|too many/.test(msg)) throw new AuthError('code_locked');
      if (/expired/.test(msg)) throw new AuthError('code_expired');
      throw new AuthError('code_invalid', { attemptsLeft: left });
    }
  },

  async completeRecovery({ newEmail, newPassword }) {
    if (!recovery?.token) throw new AuthError('recovery_session_expired');
    const headers = { Authorization: `Bearer ${recovery.token}` };
    const expired = (e: unknown) => failure(e).status === 401;
    try {
      // The email goes first. The password reset ends the recovery session.
      if (newEmail) {
        const email = newEmail.trim().toLowerCase();
        await api.post('/api/auth/request-email-change', { currentPassword: '', newEmail: email, confirmEmail: email, phoneRecoveryVerified: true }, { headers });
      }
      await api.post('/api/otp/recovery/reset-password', { identifier: recovery.identifier, phoneNumber: recovery.phoneNumber, newPassword }, { headers });
    } catch (e) {
      if (expired(e)) throw new AuthError('recovery_session_expired');
      const { msg } = failure(e);
      if (/taken|already|exists/.test(msg)) throw new AuthError('email_taken');
      if (/weak|strength|complexity/.test(msg)) throw new AuthError('weak_password');
      throw e;
    }
    recovery = null;
    return { emailToConfirm: newEmail ? newEmail.trim().toLowerCase() : null };
  },

  // The confirm call is public. The token is the proof.
  async confirmRecoveryEmail(token) {
    try {
      await api.post(`/api/auth/confirm-email-change?token=${encodeURIComponent(token.trim())}`);
    } catch (e) {
      throw new AuthError(/expired/.test(failure(e).msg) ? 'code_expired' : 'code_invalid');
    }
  },

  async validateActivation(token, flow) {
    try {
      const path = flow === 'link' ? '/api/auth/validate-activation' : '/api/auth/activate/validate';
      return toActivation(((await api.get(path, { params: { token } })).data ?? {}) as ApiActivation);
    } catch (e) {
      throw new AuthError('token_invalid', { reason: linkProblem(e) });
    }
  },

  async sendActivationCode(token, channel) {
    try {
      await api.post('/api/auth/activate/send-otp', { token, method: channel });
    } catch (e) {
      throw new AuthError(failure(e).status === 429 ? 'resend_limit' : 'sms_unavailable');
    }
    return challengeOf(undefined, MAX_RESENDS);
  },

  async activate({ token, flow, password, code }) {
    try {
      if (flow === 'link') await api.post('/api/auth/complete-activation', { token, password, confirmPassword: password });
      else {
        const res = await api.post('/api/auth/activate', { token, otpCode: code, password });
        if (res.data?.success === false) throw new AuthError('code_invalid');
      }
    } catch (e) {
      if (e instanceof AuthError) throw e;
      const { status, msg } = failure(e);
      if (status === 429 || /locked|too many/.test(msg)) throw new AuthError('code_locked');
      if (/expired/.test(msg) && /otp|code/.test(msg)) throw new AuthError('code_expired');
      if (/otp|code/.test(msg)) throw new AuthError('code_invalid');
      if (/weak|strength|complexity|at least|requirements/.test(msg)) throw new AuthError('weak_password');
      throw new AuthError('token_invalid', { reason: 'expired' });
    }
  },

  async changeFirstPassword(newPassword) {
    try {
      await api.post('/api/auth/change-password-first-login', { newPassword });
    } catch (e) {
      throw new AuthError(/weak|strength|complexity|at least|requirements/.test(failure(e).msg) ? 'weak_password' : 'token_invalid');
    }
  },
};
