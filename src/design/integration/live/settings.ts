import api from '../../../lib/api';
import { SettingsError, type CodeChallenge, type SettingsErrorCode } from '../../features/settings/types';
import type { SettingsApi } from '../../features/settings/settingsApi';
import { maskPhone } from '../../lib/phone';

/**
 * Settings against their backend. Their Settings page uses /api/users/me, /api/users/verify-password,
 * /api/auth/request-email-change, /api/auth/request-password-change, /api/auth/set-new-password and
 * /api/users/cellphone/*. The calls still missing (pending email, sessions, security dates, store language) are
 * listed on the "API needed" tag, see src/design/integration/needs.ts.
 */

/** Their codes last about this long. Their responses carry no expiry, so the countdown is an estimate. */
const CODE_MS = 10 * 60 * 1000;

interface Failure {
  response?: { status?: number; data?: { message?: string; error?: string } };
}

/** Their messages are free text, so match on the words. */
export function settingsErrorFrom(e: unknown, fallback: SettingsErrorCode = 'failed'): SettingsError {
  if (e instanceof SettingsError) return e;
  const r = (e as Failure).response;
  const msg = String(r?.data?.message ?? r?.data?.error ?? '').toLowerCase();
  if (r?.status === 403) return new SettingsError('forbidden');
  if (r?.status === 429 || /locked|too many|attempts/.test(msg)) return new SettingsError('code_locked');
  if (/expired/.test(msg)) return new SettingsError('code_expired');
  if (/taken|already (in use|exists|registered)|exists/.test(msg)) return new SettingsError('email_taken');
  if (/weak|strength|complexity|at least \d+ char/.test(msg)) return new SettingsError('weak_password');
  if (/password/.test(msg) && /(incorrect|wrong|invalid|does not match)/.test(msg)) return new SettingsError('wrong_password');
  if (r?.status === 400 || r?.status === 401 || r?.status === 422) return new SettingsError(fallback === 'failed' ? 'invalid' : fallback);
  return new SettingsError(fallback);
}

/** a.person@example.com -> a•••@example.com */
export function maskEmail(email: string): string {
  const [name = '', host = ''] = email.split('@');
  return host ? `${name.slice(0, 1)}•••@${host}` : email;
}

/** Their email change wants the current password in the same request as the new address. We check it first, so keep it until then. */
let verifiedPassword = '';

interface ApiMe {
  name?: string;
  firstName?: string;
  surname?: string;
  lastName?: string;
  phone?: string;
  cellphone?: string;
  phoneNumber?: string;
  email?: string;
}

const me = async () => ((await api.get('/api/users/me')).data ?? {}) as ApiMe;

export const live: Partial<SettingsApi> = {
  async updateName(_userId, firstName, surname) {
    const current = await me();
    try {
      // Their endpoint also takes the email. Send it back unchanged: email changes have their own verified flow.
      const r = await api.put('/api/users/me', { name: firstName.trim(), surname: surname.trim(), email: String(current.email ?? '').toLowerCase() });
      const d = (r.data ?? {}) as ApiMe;
      return { firstName: d.name ?? d.firstName ?? firstName.trim(), surname: d.surname ?? d.lastName ?? surname.trim() };
    } catch (e) {
      throw settingsErrorFrom(e);
    }
  },

  /** Their endpoint answers true or false. */
  async verifyPassword(_userId, password) {
    let ok = false;
    try {
      ok = (await api.post('/api/users/verify-password', { password })).data === true;
    } catch {
      throw new SettingsError('failed');
    }
    if (!ok) throw new SettingsError('wrong_password');
    verifiedPassword = password;
  },

  async requestEmailChange(_userId, email) {
    const newEmail = email.trim().toLowerCase();
    try {
      await api.post('/api/auth/request-email-change', { currentPassword: verifiedPassword, newEmail, confirmEmail: newEmail, phoneRecoveryVerified: false });
    } catch (e) {
      throw settingsErrorFrom(e);
    } finally {
      verifiedPassword = '';
    }
    return { pendingEmail: newEmail };
  },

  async requestPhoneChange(_userId, target, phone, currentPassword) {
    // Their cellphone flow changes the signed-in person's own number. A store's number has no call yet.
    if (target.kind !== 'profile') throw new SettingsError('failed');
    try {
      await api.post('/api/users/cellphone/initiate', { currentPassword: currentPassword ?? '', newPhoneNumber: phone });
    } catch (e) {
      throw settingsErrorFrom(e);
    }
    return { expiresAt: Date.now() + CODE_MS, sentTo: maskPhone(phone) };
  },

  async confirmPhoneChange(_userId, code) {
    try {
      await api.post('/api/users/cellphone/verify', { code });
    } catch (e) {
      throw settingsErrorFrom(e, 'code_invalid');
    }
    const d = await me().catch(() => ({}) as ApiMe);
    const phone = d.phone ?? d.cellphone ?? d.phoneNumber;
    return { user: phone ? { phone } : {} };
  },

  async getStore(storeId) {
    const d = ((await api.get(`/api/franchises/${storeId}`)).data ?? {}) as { phone_number?: string; phoneNumber?: string };
    // Their backend has no order-message language yet, so every store reads as English.
    return { storeId, phone: d.phone_number ?? d.phoneNumber ?? '', language: 'English' };
  },

  async requestPasswordChange(_userId, current) {
    try {
      await api.post('/api/auth/request-password-change', { currentPassword: current });
    } catch (e) {
      throw settingsErrorFrom(e);
    }
    const d = await me().catch(() => ({}) as ApiMe);
    return { expiresAt: Date.now() + CODE_MS, sentTo: maskEmail(String(d.email ?? '')) } satisfies CodeChallenge;
  },

  async changePassword(_userId, token, next) {
    const t = token.trim();
    // Their page checks the token first, then sets the password with it.
    try {
      await api.post(`/api/auth/confirm-password-change-token?token=${encodeURIComponent(t)}`);
    } catch (e) {
      throw settingsErrorFrom(e, 'code_invalid');
    }
    try {
      await api.post('/api/auth/set-new-password', { token: t, newPassword: next, confirmPassword: next });
    } catch (e) {
      throw settingsErrorFrom(e);
    }
  },
};
