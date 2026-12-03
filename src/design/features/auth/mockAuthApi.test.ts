import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../lib/delay', () => ({ delay: () => Promise.resolve() }));

import { AUTH_RULES, DEMO_RECOVERY_CODE, mockAuthApi as api } from './mockAuthApi';
import { AuthError } from './types';

const PW = 'Password123!';
const code = async (p: Promise<unknown>) => {
  try {
    await p;
    return null;
  } catch (e) {
    return e instanceof AuthError ? e.code : 'other';
  }
};

beforeEach(async () => {
  await api.signOut();
});

describe('sign in', () => {
  it('signs an owner in with all stores, a manager with one', async () => {
    expect((await api.signIn({ email: 'kagiso@pizzapalace.co.za', password: PW, remember: false })).user.stores).toHaveLength(3);
    expect((await api.signIn({ email: 'thabo@pizzapalace.co.za', password: PW, remember: false })).user.stores).toHaveLength(1);
  });
  it('gives the same error for unknown email and wrong password', async () => {
    expect(await code(api.signIn({ email: 'nobody@x.co', password: 'x', remember: false }))).toBe('invalid_credentials');
    expect(await code(api.signIn({ email: 'thabo@pizzapalace.co.za', password: 'x', remember: false }))).toBe('invalid_credentials');
  });
  it('locked and suspended accounts are refused', async () => {
    expect(await code(api.signIn({ email: 'locked@example.com', password: PW, remember: false }))).toBe('account_locked');
    expect(await code(api.signIn({ email: 'suspended@example.com', password: PW, remember: false }))).toBe('account_inactive');
  });
  it('remember me lasts 30 days, otherwise idle window', async () => {
    const a = await api.signIn({ email: 'kagiso@pizzapalace.co.za', password: PW, remember: true });
    expect(a.expiresAt - Date.now()).toBeGreaterThan(AUTH_RULES.rememberMs - 5000);
    const b = await api.signIn({ email: 'kagiso@pizzapalace.co.za', password: PW, remember: false });
    expect(b.expiresAt - Date.now()).toBeLessThanOrEqual(AUTH_RULES.idleMs);
  });
  it('restores a stored session and clears it on sign out', async () => {
    await api.signIn({ email: 'kagiso@pizzapalace.co.za', password: PW, remember: true });
    expect((await api.restore())?.user.email).toBe('kagiso@pizzapalace.co.za');
    await api.signOut();
    expect(await api.restore()).toBeNull();
  });
});

describe('lockout', () => {
  it('locks after 5 failed attempts, even with the right password afterwards', async () => {
    const email = 'nophone@example.com';
    for (let i = 0; i < AUTH_RULES.maxFailedLogins - 1; i++) expect(await code(api.signIn({ email, password: 'bad', remember: false }))).toBe('invalid_credentials');
    expect(await code(api.signIn({ email, password: 'bad', remember: false }))).toBe('account_locked');
    expect(await code(api.signIn({ email, password: PW, remember: false }))).toBe('account_locked');
  });
});

describe('forgot password', () => {
  it('responds identically for known and unknown emails', async () => {
    const known = await api.requestPasswordReset('kagiso@pizzapalace.co.za');
    const unknown = await api.requestPasswordReset('ghost@example.com');
    expect(known).toEqual(unknown);
  });
  it('rejects an unknown reset token', async () => {
    expect(await api.validateResetToken('nope')).toBe(false);
    expect(await code(api.resetPassword('nope', 'Str0ng!Passw0rd'))).toBe('token_invalid');
  });
});

describe('phone recovery', () => {
  it('unknown numbers look like success', async () => {
    const r = await api.startPhoneRecovery('0831112222');
    expect(r.status).toBe('sent');
  });
  it('matched account without a phone code path: sms outage is reported', async () => {
    expect(await code(api.startPhoneRecovery('+27821110001'))).toBe('sms_unavailable');
  });
  it('locks after 5 wrong codes', async () => {
    await api.startPhoneRecovery('0715550192');
    for (let i = 0; i < AUTH_RULES.maxCodeAttempts - 1; i++) expect(await code(api.verifyRecoveryCode('000000'))).toBe('code_invalid');
    expect(await code(api.verifyRecoveryCode('000000'))).toBe('code_locked');
    expect(await code(api.verifyRecoveryCode(DEMO_RECOVERY_CODE))).toBe('code_locked');
  });
  it('resend is blocked during the 60s cooldown', async () => {
    await api.startPhoneRecovery('0715550192');
    expect(await code(api.resendRecoveryCode())).toBe('resend_cooldown');
  });
  it('cannot set details before verifying, and a weak password is refused after', async () => {
    await api.startPhoneRecovery('0715550192');
    expect(await code(api.completeRecovery({ newPassword: 'Str0ng!Passw0rd' }))).toBe('recovery_session_expired');
    await api.startPhoneRecovery('0715550192');
    await api.verifyRecoveryCode(DEMO_RECOVERY_CODE);
    expect(await code(api.completeRecovery({ newPassword: 'weak' }))).toBe('weak_password');
    await api.completeRecovery({ newPassword: 'Str0ng!Passw0rd' });
    expect(await code(api.completeRecovery({ newPassword: 'Str0ng!Passw0rd' }))).toBe('recovery_session_expired');
    const s = await api.signIn({ email: 'thabo@pizzapalace.co.za', password: 'Str0ng!Passw0rd', remember: false });
    expect(s.user.role).toBe('manager');
  });
  it('refuses a new email that belongs to another account', async () => {
    await api.startPhoneRecovery('0715550192');
    await api.verifyRecoveryCode(DEMO_RECOVERY_CODE);
    expect(await code(api.completeRecovery({ newEmail: 'kagiso@pizzapalace.co.za', newPassword: 'An0ther!Passw0rd' }))).toBe('email_taken');
  });
  it('only changes the email once its token is confirmed', async () => {
    await api.startPhoneRecovery('0715550192');
    await api.verifyRecoveryCode('123456');
    const r = await api.completeRecovery({ newEmail: 'New.Address@example.com', newPassword: 'Fresh!Passw0rd9' });
    expect(r.emailToConfirm).toBe('new.address@example.com');
    expect(await code(api.signIn({ email: 'new.address@example.com', password: 'Fresh!Passw0rd9', remember: false }))).toBe('invalid_credentials');
    expect(await code(api.confirmRecoveryEmail('000000'))).toBe('code_invalid');
    await api.confirmRecoveryEmail('123456');
    expect((await api.signIn({ email: 'new.address@example.com', password: 'Fresh!Passw0rd9', remember: false })).user.email).toBe('new.address@example.com');
  });
});

describe('activation', () => {
  it('says why a link cannot be used', async () => {
    await expect(api.validateActivation('expired', 'link')).rejects.toMatchObject({ code: 'token_invalid', meta: { reason: 'expired' } });
    await expect(api.validateActivation('used', 'code')).rejects.toMatchObject({ meta: { reason: 'used' } });
    expect((await api.validateActivation('abc', 'link')).email).toContain('@');
  });
  it('needs the right code for an owner link, and a strong password', async () => {
    await expect(api.activate({ token: 'abc', flow: 'code', password: 'Str0ng!Passw0rd', code: '000000' })).rejects.toMatchObject({ code: 'code_invalid' });
    await expect(api.activate({ token: 'abc', flow: 'code', password: 'weak', code: '123456' })).rejects.toMatchObject({ code: 'weak_password' });
    await expect(api.activate({ token: 'abc', flow: 'code', password: 'Str0ng!Passw0rd', code: '123456' })).resolves.toBeUndefined();
    await expect(api.activate({ token: 'abc', flow: 'link', password: 'Str0ng!Passw0rd' })).resolves.toBeUndefined();
  });
});
