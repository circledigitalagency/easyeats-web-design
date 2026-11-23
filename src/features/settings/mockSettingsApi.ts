import { delay } from '../../lib/delay';
import { checkPassword } from '../../lib/password';
import { maskPhone, normaliseZaPhone } from '../../lib/phone';
import { mockAccountOps } from '../auth/mockAuthApi';
import type { SettingsApi } from './settingsApi';
import { SettingsError, type DeviceSession, type PhoneTarget, type StoreSettings } from './types';

export const DEMO_PHONE_CODE = '123456';
/** The token "emailed" for a password change. */
export const DEMO_EMAIL_TOKEN = '654321';
const CODE_TTL_MS = 5 * 60 * 1000;
const MAX_CODE_ATTEMPTS = 5;

let stores: Record<string, StoreSettings>;
let pendingEmails: Map<string, string>;
let sessions: Map<string, DeviceSession[]>;
let pwTokens: Map<string, { expiresAt: number; attempts: number }>;
let passwordChangedAt: Map<string, string>;
let pending: { userId: string; target: PhoneTarget; phone: string; expiresAt: number; attempts: number } | null;

function seed() {
  stores = {
    midrand: { storeId: 'midrand', phone: '+27115550100', language: 'English' },
    sandton: { storeId: 'sandton', phone: '+27115550101', language: 'English' },
    rosebank: { storeId: 'rosebank', phone: '+27115550102', language: 'Afrikaans' },
  };
  pendingEmails = new Map();
  sessions = new Map();
  pending = null;
  pwTokens = new Map();
  passwordChangedAt = new Map();
}
seed();
export const resetMockSettings = seed;

const others = (): DeviceSession[] => [{ id: 's2', device: 'Safari on iPhone', where: 'Midrand', when: 'Last active 2 hours ago', current: false }];
const sessionsOf = (userId: string) => {
  if (!sessions.has(userId)) sessions.set(userId, others());
  return sessions.get(userId)!;
};
const thisDevice = (): DeviceSession => {
  const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent;
  const browser = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'This browser';
  const os = /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'Mac' : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iPhone' : /Linux/.test(ua) ? 'Linux' : '';
  return { id: 's1', device: os ? `${browser} on ${os}` : browser, where: 'Johannesburg', when: 'Active now', current: true };
};

const NAME = /^\S.{0,59}$/;
const copy = (s: StoreSettings): StoreSettings => ({ ...s });

export const mockSettingsApi: SettingsApi = {
  async updateName(userId, firstName, surname) {
    await delay(400);
    if (!NAME.test(firstName.trim()) || !NAME.test(surname.trim())) throw new SettingsError('invalid');
    mockAccountOps.setName(userId, firstName.trim(), surname.trim());
    return mockAccountOps.user(userId)!;
  },

  async requestEmailChange(userId, email) {
    await delay(500);
    const e = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(e)) throw new SettingsError('invalid');
    if (mockAccountOps.emailTaken(e, userId)) throw new SettingsError('email_taken');
    pendingEmails.set(userId, e);
    console.info(`[mock] email change link for ${e}: /confirm-email/demo-${userId}`);
    return { pendingEmail: e };
  },
  async cancelEmailChange(userId) {
    await delay(200);
    pendingEmails.delete(userId);
  },
  async pendingEmail(userId) {
    await delay(100);
    return pendingEmails.get(userId) ?? null;
  },

  async verifyPassword(userId, password) {
    await delay(400);
    if (mockAccountOps.passwordOf(userId) !== password) throw new SettingsError('wrong_password');
  },

  async requestPhoneChange(userId, target, phone, currentPassword) {
    await delay(500);
    const e164 = normaliseZaPhone(phone);
    if (!e164) throw new SettingsError('invalid');
    if (target.kind === 'profile' && mockAccountOps.passwordOf(userId) !== currentPassword) throw new SettingsError('wrong_password');
    pending = { userId, target, phone: e164, expiresAt: Date.now() + CODE_TTL_MS, attempts: 0 };
    return { expiresAt: pending.expiresAt, sentTo: maskPhone(e164) };
  },
  async confirmPhoneChange(userId, code) {
    await delay(400);
    const p = pending;
    if (!p || p.userId !== userId) throw new SettingsError('code_invalid', { attemptsLeft: MAX_CODE_ATTEMPTS - 1 });
    if (p.attempts >= MAX_CODE_ATTEMPTS) throw new SettingsError('code_locked');
    if (Date.now() > p.expiresAt) throw new SettingsError('code_expired');
    if (code !== DEMO_PHONE_CODE) {
      p.attempts += 1;
      throw p.attempts >= MAX_CODE_ATTEMPTS ? new SettingsError('code_locked') : new SettingsError('code_invalid', { attemptsLeft: MAX_CODE_ATTEMPTS - p.attempts });
    }
    pending = null;
    if (p.target.kind === 'profile') {
      mockAccountOps.setPhone(userId, p.phone);
      return { user: mockAccountOps.user(userId)! };
    }
    const s = stores[p.target.storeId];
    if (!s) throw new SettingsError('failed');
    s.phone = p.phone;
    return { store: copy(s) };
  },

  async getStore(storeId) {
    await delay(200);
    const s = stores[storeId];
    if (!s) throw new SettingsError('failed');
    return copy(s);
  },
  async setStoreLanguage(storeId, language) {
    await delay(300);
    const s = stores[storeId];
    if (!s) throw new SettingsError('failed');
    s.language = language;
    return copy(s);
  },

  async securityInfo(userId) {
    await delay(150);
    return { lastLoginAt: new Date(Date.now() - 20 * 3600_000).toISOString(), passwordChangedAt: passwordChangedAt.get(userId) ?? '2026-08-15T10:12:00+02:00' };
  },

  async requestPasswordChange(userId, current) {
    await delay(500);
    if (mockAccountOps.passwordOf(userId) !== current) throw new SettingsError('wrong_password');
    const expiresAt = Date.now() + CODE_TTL_MS;
    pwTokens.set(userId, { expiresAt, attempts: 0 });
    const email = mockAccountOps.user(userId)?.email ?? '';
    console.info(`[mock] password change token for ${email}: ${DEMO_EMAIL_TOKEN}`);
    return { expiresAt, sentTo: email.replace(/^(.).*(@.*)$/, '$1•••$2') };
  },
  async changePassword(userId, token, next) {
    await delay(600);
    const t = pwTokens.get(userId);
    if (!t) throw new SettingsError('code_invalid', { attemptsLeft: MAX_CODE_ATTEMPTS - 1 });
    if (t.attempts >= MAX_CODE_ATTEMPTS) throw new SettingsError('code_locked');
    if (Date.now() > t.expiresAt) throw new SettingsError('code_expired');
    if (token.trim() !== DEMO_EMAIL_TOKEN) {
      t.attempts += 1;
      throw t.attempts >= MAX_CODE_ATTEMPTS ? new SettingsError('code_locked') : new SettingsError('code_invalid', { attemptsLeft: MAX_CODE_ATTEMPTS - t.attempts });
    }
    const current = mockAccountOps.passwordOf(userId) ?? '';
    if (!checkPassword(next, next, current).every((r) => r.ok)) throw new SettingsError('weak_password');
    mockAccountOps.setPassword(userId, next);
    pwTokens.delete(userId);
    passwordChangedAt.set(userId, new Date().toISOString());
    sessions.set(userId, []); // every other device is signed out
  },
  async listSessions(userId) {
    await delay(200);
    return [thisDevice(), ...sessionsOf(userId)].map((s) => ({ ...s }));
  },
  async signOutOthers(userId) {
    await delay(300);
    sessions.set(userId, []);
  },
};
