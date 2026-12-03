import { delay } from '../../lib/delay';
import { isPasswordValid } from '../../lib/password';
import { normaliseZaPhone } from '../../lib/phone';
import type { AuthApi } from './authApi';
import { AuthError, type RecoveryChallenge, type Session, type User } from './types';

/** Fixed rules from the requirements. Exported so tests and the UI copy stay in sync. */
export const AUTH_RULES = {
  maxFailedLogins: 5, // FR-600
  rememberMs: 30 * 24 * 60 * 60 * 1000, // FR-602
  idleMs: 30 * 60 * 1000, // FR-602
  codeTtlMs: 5 * 60 * 1000, // FR-621
  resendCooldownMs: 60 * 1000, // FR-623
  maxResends: 3, // FR-623
  maxCodeAttempts: 5, // FR-625
  codeLockMs: 15 * 60 * 1000, // FR-625
  recoveryIdleMs: 15 * 60 * 1000, // FR-633
  recoveryMaxMs: 30 * 60 * 1000, // FR-633
} as const;

const STORES = {
  midrand: { id: 'midrand', name: 'Midrand', initials: 'PP' },
  sandton: { id: 'sandton', name: 'Sandton Central', initials: 'PS' },
  rosebank: { id: 'rosebank', name: 'Rosebank Mall', initials: 'PR' },
};

interface Account extends User {
  password: string;
  failedLogins: number;
  passwordExpired?: boolean;
}

/** Demo accounts. Password for all: "Password123!" unless noted. */
const accounts: Account[] = [
  { id: 'u1', firstName: 'Kagiso', surname: 'Mokoena', email: 'kagiso@pizzapalace.co.za', phone: '+27825550147', role: 'owner', status: 'active', stores: [STORES.midrand, STORES.sandton, STORES.rosebank], password: 'Password123!', failedLogins: 0 },
  { id: 'u2', firstName: 'Thabo', surname: 'Nkosi', email: 'thabo@pizzapalace.co.za', phone: '+27715550192', role: 'manager', status: 'active', stores: [STORES.midrand], password: 'Password123!', failedLogins: 0 },
  { id: 'u7', firstName: 'Lerato', surname: 'Sales', email: 'lerato@pizzapalace.co.za', phone: '+27815550177', role: 'sales', status: 'active', stores: [STORES.midrand], password: 'Password123!', failedLogins: 0 },
  { id: 'u3', firstName: 'Locked', surname: 'Owner', email: 'locked@example.com', phone: '+27821110002', role: 'owner', status: 'locked', stores: [STORES.midrand], password: 'Password123!', failedLogins: 5 },
  { id: 'u4', firstName: 'Suspended', surname: 'Owner', email: 'suspended@example.com', phone: '+27821110003', role: 'owner', status: 'suspended', stores: [STORES.midrand], password: 'Password123!', failedLogins: 0 },
  { id: 'u5', firstName: 'Expired', surname: 'Password', email: 'expired@example.com', phone: '+27821110004', role: 'owner', status: 'active', stores: [STORES.midrand], password: 'Password123!', failedLogins: 0, passwordExpired: true },
  { id: 'u6', firstName: 'No', surname: 'Phone', email: 'nophone@example.com', phone: null, role: 'owner', status: 'active', stores: [STORES.midrand], password: 'Password123!', failedLogins: 0 },
];

const KEY = 'ee.session';
const publicUser = ({ password: _p, failedLogins: _f, passwordExpired: _e, ...u }: Account): User => u;

/** Phone numbers that trigger demo failure states. */
const DEMO_SMS_DOWN = '+27821110001';
export const DEMO_RECOVERY_CODE = '123456';
let pendingEmail: { account: { email: string }; email: string } | null = null;

interface RecoveryState {
  account: Account;
  startedAt: number;
  lastActivity: number;
  code: string;
  expiresAt: number;
  resendAvailableAt: number;
  resends: number;
  failedAttempts: number;
  lockedUntil: number;
  verified: boolean;
}
let recovery: RecoveryState | null = null;
const resetTokens = new Map<string, { accountId: string; expiresAt: number; used: boolean }>();

function challengeOf(r: RecoveryState): RecoveryChallenge {
  return { expiresAt: r.expiresAt, resendAvailableAt: r.resendAvailableAt, resendsLeft: AUTH_RULES.maxResends - r.resends };
}

function readStored(): Session | null {
  try {
    const raw = localStorage.getItem(KEY) ?? sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

/**
 * The account fields the Settings page changes. Settings has its own mock API but the accounts live here, so
 * sign-in keeps working with the new password, email and name. Not part of the real contract.
 */
export const mockAccountOps = {
  user: (id: string): User | undefined => {
    const a = accounts.find((x) => x.id === id);
    return a && publicUser(a);
  },
  setName(id: string, firstName: string, surname: string) {
    const a = accounts.find((x) => x.id === id);
    if (a) Object.assign(a, { firstName, surname });
  },
  setEmail(id: string, email: string) {
    const a = accounts.find((x) => x.id === id);
    if (a) a.email = email;
  },
  setPhone(id: string, phone: string) {
    const a = accounts.find((x) => x.id === id);
    if (a) a.phone = phone;
  },
  emailTaken: (email: string, exceptId: string) => accounts.some((a) => a.id !== exceptId && a.email.toLowerCase() === email.trim().toLowerCase()),
  passwordOf: (id: string) => accounts.find((x) => x.id === id)?.password,
  setPassword(id: string, password: string) {
    const a = accounts.find((x) => x.id === id);
    if (a) a.password = password;
  },
};

/** Sample invite links. Anything else is a valid link. */
const DEMO_LINKS: Record<string, 'expired' | 'used' | 'invalidated' | 'not_found'> = { expired: 'expired', used: 'used', invalidated: 'invalidated', missing: 'not_found' };

export const mockAuthApi: AuthApi = {
  async signIn({ email, password, remember }) {
    await delay();
    const acct = accounts.find((a) => a.email.toLowerCase() === email.trim().toLowerCase());
    if (acct?.status === 'locked') throw new AuthError('account_locked');
    if (acct && (acct.status === 'suspended' || acct.status === 'unapproved')) throw new AuthError('account_inactive');
    if (!acct || acct.password !== password) {
      if (acct) {
        acct.failedLogins += 1;
        if (acct.failedLogins >= AUTH_RULES.maxFailedLogins) acct.status = 'locked';
      }
      throw new AuthError(acct?.status === 'locked' ? 'account_locked' : 'invalid_credentials');
    }
    if (acct.passwordExpired) throw new AuthError('password_expired');
    acct.failedLogins = 0;
    const session: Session = {
      user: publicUser(acct),
      token: `mock.${acct.id}.${Date.now()}`,
      expiresAt: Date.now() + (remember ? AUTH_RULES.rememberMs : AUTH_RULES.idleMs),
      remember,
    };
    (remember ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(session));
    return session;
  },

  async signOut() {
    localStorage.removeItem(KEY);
    sessionStorage.removeItem(KEY);
  },

  async restore() {
    const s = readStored();
    if (!s || s.expiresAt < Date.now()) {
      localStorage.removeItem(KEY);
      sessionStorage.removeItem(KEY);
      return null;
    }
    const acct = accounts.find((a) => a.id === s.user.id);
    return acct && acct.status === 'active' ? { ...s, user: publicUser(acct) } : null;
  },

  async requestPasswordReset(identifier) {
    await delay();
    const acct = accounts.find((a) => a.email.toLowerCase() === identifier.trim().toLowerCase());
    // Locked, suspended and unapproved accounts get no email but the same response (FR-616).
    if (acct && acct.status === 'active') {
      const token = `demo-${acct.id}`;
      resetTokens.set(token, { accountId: acct.id, expiresAt: Date.now() + 60 * 60 * 1000, used: false });
      console.info(`[mock] reset link: /reset-password/${token}`);
    }
  },

  async validateResetToken(token) {
    await delay(200);
    const t = resetTokens.get(token);
    return !!t && !t.used && t.expiresAt > Date.now();
  },

  async resetPassword(token, newPassword) {
    await delay();
    const t = resetTokens.get(token);
    if (!t || t.used || t.expiresAt < Date.now()) throw new AuthError('token_invalid');
    const acct = accounts.find((a) => a.id === t.accountId)!;
    if (!isPasswordValid(newPassword, newPassword, acct.password, 'basic')) throw new AuthError('weak_password');
    acct.password = newPassword;
    acct.passwordExpired = false;
    acct.failedLogins = 0;
    t.used = true;
    await mockAuthApi.signOut(); // revoke existing sessions (FR-612)
  },

  async startPhoneRecovery(phone) {
    await delay();
    const e164 = normaliseZaPhone(phone);
    if (e164 === DEMO_SMS_DOWN) throw new AuthError('sms_unavailable');
    const matches = e164 ? accounts.filter((a) => a.phone === e164) : [];
    const now = Date.now();
    // Unknown or ambiguous numbers look exactly like success (FR-632). Only a matched account without
    // a verified phone gets the manual-instructions screen (FR-626).
    if (matches.length === 1) {
      const acct = matches[0];
      recovery = { account: acct, startedAt: now, lastActivity: now, code: DEMO_RECOVERY_CODE, expiresAt: now + AUTH_RULES.codeTtlMs, resendAvailableAt: now + AUTH_RULES.resendCooldownMs, resends: 0, failedAttempts: 0, lockedUntil: 0, verified: false };
      return { status: 'sent', challenge: challengeOf(recovery) };
    }
    recovery = null;
    const t = now;
    return { status: 'sent', challenge: { expiresAt: t + AUTH_RULES.codeTtlMs, resendAvailableAt: t + AUTH_RULES.resendCooldownMs, resendsLeft: AUTH_RULES.maxResends } };
  },

  async resendRecoveryCode() {
    await delay(200);
    const now = Date.now();
    if (!recovery) return { expiresAt: now + AUTH_RULES.codeTtlMs, resendAvailableAt: now + AUTH_RULES.resendCooldownMs, resendsLeft: AUTH_RULES.maxResends - 1 };
    if (now < recovery.resendAvailableAt) throw new AuthError('resend_cooldown', { retryAfterSec: Math.ceil((recovery.resendAvailableAt - now) / 1000) });
    if (recovery.resends >= AUTH_RULES.maxResends) throw new AuthError('resend_limit');
    recovery.resends += 1; // the new code replaces the old one (FR-623)
    recovery.expiresAt = now + AUTH_RULES.codeTtlMs;
    recovery.resendAvailableAt = now + AUTH_RULES.resendCooldownMs;
    return challengeOf(recovery);
  },

  async verifyRecoveryCode(code) {
    await delay(250);
    const now = Date.now();
    if (!recovery) throw new AuthError('code_invalid', { attemptsLeft: AUTH_RULES.maxCodeAttempts - 1 });
    if (now < recovery.lockedUntil) throw new AuthError('code_locked', { retryAfterSec: Math.ceil((recovery.lockedUntil - now) / 1000) });
    if (now > recovery.expiresAt) throw new AuthError('code_expired');
    if (code !== recovery.code) {
      recovery.failedAttempts += 1;
      if (recovery.failedAttempts >= AUTH_RULES.maxCodeAttempts) {
        recovery.lockedUntil = now + AUTH_RULES.codeLockMs;
        throw new AuthError('code_locked', { retryAfterSec: AUTH_RULES.codeLockMs / 1000 });
      }
      throw new AuthError('code_invalid', { attemptsLeft: AUTH_RULES.maxCodeAttempts - recovery.failedAttempts });
    }
    // Success: unlock a locked account, clear the counter and open a restricted session (FR-627, FR-635).
    recovery.verified = true;
    recovery.lastActivity = now;
    recovery.account.failedLogins = 0;
    if (recovery.account.status === 'locked') recovery.account.status = 'active';
  },

  async completeRecovery({ newEmail, newPassword }) {
    await delay();
    const now = Date.now();
    const r = recovery;
    if (!r || !r.verified || now - r.lastActivity > AUTH_RULES.recoveryIdleMs || now - r.startedAt > AUTH_RULES.recoveryMaxMs) {
      recovery = null;
      throw new AuthError('recovery_session_expired');
    }
    if (!isPasswordValid(newPassword, newPassword, r.account.password, 'recovery')) throw new AuthError('weak_password');
    const email = newEmail?.trim().toLowerCase();
    if (email && accounts.some((a) => a.id !== r.account.id && a.email.toLowerCase() === email)) throw new AuthError('email_taken');
    r.account.password = newPassword;
    // The new email only takes effect once the token sent to it is confirmed.
    pendingEmail = email ? { account: r.account, email } : null;
    recovery = null; // code and restricted session end here (FR-629)
    await mockAuthApi.signOut();
    return { emailToConfirm: email ?? null };
  },
  async confirmRecoveryEmail(token) {
    await delay();
    if (!pendingEmail) throw new AuthError('code_expired');
    if (token.trim() !== DEMO_RECOVERY_CODE) throw new AuthError('code_invalid');
    pendingEmail.account.email = pendingEmail.email;
    pendingEmail = null;
  },
  async validateActivation(token) {
    await delay();
    const reason = DEMO_LINKS[token];
    if (reason) throw new AuthError('token_invalid', { reason });
    return { name: 'Naledi', surname: 'Khumalo', email: 'naledi@pizzapalace.co.za', phone: '+27 82 555 0199', role: 'Store manager', store: 'Pizza Palace Midrand' };
  },
  async sendActivationCode() {
    await delay();
    const now = Date.now();
    return { expiresAt: now + AUTH_RULES.codeTtlMs, resendAvailableAt: now + AUTH_RULES.resendCooldownMs, resendsLeft: AUTH_RULES.maxResends };
  },
  async activate({ flow, password, code }) {
    await delay();
    if (flow === 'code' && code !== DEMO_RECOVERY_CODE) throw new AuthError('code_invalid');
    if (!isPasswordValid(password, password, undefined, flow === 'code' ? 'owner' : 'staff')) throw new AuthError('weak_password');
  },
  async changeFirstPassword(newPassword) {
    await delay();
    if (!isPasswordValid(newPassword, newPassword, undefined, 'basic')) throw new AuthError('weak_password');
  },
};
