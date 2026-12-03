import { beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../lib/delay', () => ({ delay: () => Promise.resolve() }));
import { mockAuthApi } from '../auth/mockAuthApi';
import { DEFAULT_PREFS, loadPrefs, savePrefs } from './notifications';
import { DEMO_EMAIL_TOKEN, DEMO_PHONE_CODE, mockSettingsApi as api, resetMockSettings } from './mockSettingsApi';

const OWNER = 'u1';
beforeEach(() => {
  resetMockSettings();
  localStorage.clear();
});

describe('profile', () => {
  it('updates the name', async () => {
    const u = await api.updateName(OWNER, ' Kagiso ', 'Mokoena-Dlamini');
    expect(u.surname).toBe('Mokoena-Dlamini');
    await expect(api.updateName(OWNER, '', 'X')).rejects.toMatchObject({ code: 'invalid' });
    await api.updateName(OWNER, 'Kagiso', 'Mokoena');
  });
  it('email change stays pending, and an address already in use is refused', async () => {
    await expect(api.requestEmailChange(OWNER, 'thabo@pizzapalace.co.za')).rejects.toMatchObject({ code: 'email_taken' });
    await expect(api.requestEmailChange(OWNER, 'nope')).rejects.toMatchObject({ code: 'invalid' });
    expect((await api.requestEmailChange(OWNER, 'New@Pizzapalace.co.za')).pendingEmail).toBe('new@pizzapalace.co.za');
    expect(await api.pendingEmail(OWNER)).toBe('new@pizzapalace.co.za');
    await api.cancelEmailChange(OWNER);
    expect(await api.pendingEmail(OWNER)).toBeNull();
  });
});

describe('phone verification', () => {
  it('nothing changes until the right code is entered', async () => {
    await expect(api.requestPhoneChange(OWNER, { kind: 'profile' }, '123', 'Password123!')).rejects.toMatchObject({ code: 'invalid' });
    const c = await api.requestPhoneChange(OWNER, { kind: 'profile' }, '083 555 0199', 'Password123!');
    expect(c.sentTo).toBe('+27 ••• ••• 0199');
    await expect(api.confirmPhoneChange(OWNER, '000000')).rejects.toMatchObject({ code: 'code_invalid', meta: { attemptsLeft: 4 } });
    const r = await api.confirmPhoneChange(OWNER, DEMO_PHONE_CODE);
    expect(r.user?.phone).toBe('+27835550199');
    await api.requestPhoneChange(OWNER, { kind: 'profile' }, '82 555 0147', 'Password123!');
    await api.confirmPhoneChange(OWNER, DEMO_PHONE_CODE);
  });
  it('locks after five wrong codes', async () => {
    await api.requestPhoneChange(OWNER, { kind: 'profile' }, '83 555 0199', 'Password123!');
    for (let i = 0; i < 4; i++) await expect(api.confirmPhoneChange(OWNER, '111111')).rejects.toMatchObject({ code: 'code_invalid' });
    await expect(api.confirmPhoneChange(OWNER, '111111')).rejects.toMatchObject({ code: 'code_locked' });
    await expect(api.confirmPhoneChange(OWNER, DEMO_PHONE_CODE)).rejects.toMatchObject({ code: 'code_locked' });
  });
  it('writes a verified store phone to that store only', async () => {
    await api.requestPhoneChange(OWNER, { kind: 'store', storeId: 'sandton' }, '11 555 0999');
    const r = await api.confirmPhoneChange(OWNER, DEMO_PHONE_CODE);
    expect(r.store).toMatchObject({ storeId: 'sandton', phone: '+27115550999' });
    expect((await api.getStore('midrand')).phone).toBe('+27115550100');
  });
});

describe('store', () => {
  it('sets the reminder call language per store', async () => {
    expect((await api.setStoreLanguage('midrand', 'isiZulu')).language).toBe('isiZulu');
    expect((await api.getStore('sandton')).language).toBe('English');
    await expect(api.getStore('nope')).rejects.toMatchObject({ code: 'failed' });
  });
});

describe('security', () => {
  it('checks the current password before emailing a token', async () => {
    await expect(api.verifyPassword(OWNER, 'wrong')).rejects.toBeTruthy();
    await expect(api.verifyPassword(OWNER, 'Password123!')).resolves.toBeUndefined();
    await expect(api.requestPhoneChange(OWNER, { kind: 'profile' }, '82 555 0147', 'wrong')).rejects.toMatchObject({ code: 'wrong_password' });
    await expect(api.requestPasswordChange(OWNER, 'wrong')).rejects.toBeTruthy();
    const c = await api.requestPasswordChange(OWNER, 'Password123!');
    expect(c.sentTo).toContain('•');
  });
  it('reports last login and last password change', async () => {
    const i = await api.securityInfo(OWNER);
    expect(new Date(i.lastLoginAt).getTime()).not.toBeNaN();
    expect(new Date(i.passwordChangedAt).getTime()).not.toBeNaN();
  });
  it('rejects a wrong token, a weak password and a reused one, then signs other devices out', async () => {
    await api.requestPasswordChange(OWNER, 'Password123!');
    await expect(api.changePassword(OWNER, '000000', 'NewPassword456!')).rejects.toMatchObject({ code: 'code_invalid' });
    await expect(api.changePassword(OWNER, DEMO_EMAIL_TOKEN, 'short')).rejects.toMatchObject({ code: 'weak_password' });
    await expect(api.changePassword(OWNER, DEMO_EMAIL_TOKEN, 'Password123!')).rejects.toMatchObject({ code: 'weak_password' });
    expect((await api.listSessions(OWNER)).filter((s) => !s.current)).toHaveLength(1);
    await api.changePassword(OWNER, DEMO_EMAIL_TOKEN, 'NewPassword456!');
    expect((await api.listSessions(OWNER)).filter((s) => !s.current)).toHaveLength(0);
    await expect(mockAuthApi.signIn({ email: 'kagiso@pizzapalace.co.za', password: 'NewPassword456!', remember: false })).resolves.toBeTruthy();
  });
  it('signs out other devices on request and always lists this device first', async () => {
    const before = await api.listSessions('u2');
    expect(before[0].current).toBe(true);
    expect(before).toHaveLength(2);
    await api.signOutOthers('u2');
    expect(await api.listSessions('u2')).toHaveLength(1);
  });
});

describe('notification preferences', () => {
  it('defaults, persists and survives broken storage', () => {
    expect(loadPrefs()).toEqual(DEFAULT_PREFS);
    savePrefs({ push: false, sound: true, review: true });
    expect(loadPrefs()).toEqual({ push: false, sound: true, review: true });
    localStorage.setItem('ee.notify', '{bad json');
    expect(loadPrefs()).toEqual(DEFAULT_PREFS);
  });
});
