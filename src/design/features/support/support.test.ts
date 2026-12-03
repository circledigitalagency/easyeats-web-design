import { describe, expect, it, vi } from 'vitest';

vi.mock('../../lib/delay', () => ({ delay: () => Promise.resolve() }));

import { mockSupportApi as api } from './mockSupportApi';
import { CONSENT_VERSION, SupportError, type SupportRequestInput } from './types';
import { validate, type FormValues } from './validate';

const good: FormValues = { fullName: 'A B', email: 'a@b.co', business: '', topic: 'general', subject: 'Hi', message: 'Help', existingRef: '', consent: true, file: null };
const file = (name: string, size = 100) => ({ name, size }) as unknown as File;
const input = (subject: string): SupportRequestInput => ({ fullName: 'A', email: 'a@b.co', topic: 'general', subject, message: 'm', consentVersion: CONSENT_VERSION });

describe('support validation', () => {
  it('accepts a complete request', () => expect(validate(good)).toEqual({}));
  it('trims whitespace before checking', () => expect(Object.keys(validate({ ...good, fullName: '   ', subject: ' ', message: '\n' })).sort()).toEqual(['fullName', 'message', 'subject']));
  it('checks email syntax, topic and consent', () => {
    const e = validate({ ...good, email: 'nope', topic: 'forged', consent: false });
    expect(Object.keys(e).sort()).toEqual(['consent', 'email', 'topic']);
  });
  it('rejects bad files', () => {
    expect(validate({ ...good, file: file('a.exe') }).file).toBeTruthy();
    expect(validate({ ...good, file: file('a.pdf', 10_000_001) }).file).toBeTruthy();
    expect(validate({ ...good, file: file('a.pdf', 10_000_000) }).file).toBeUndefined();
  });
  it('checks tracking ID shape only when given', () => {
    expect(validate({ ...good, existingRef: 'EZ-7K3QPX' }).existingRef).toBeUndefined();
    expect(validate({ ...good, existingRef: 'abc' }).existingRef).toBeTruthy();
  });
});

describe('mock support api', () => {
  it('returns an EZ- tracking ID without ambiguous characters', async () => {
    const r = await api.submit(input('x'), 'k1');
    expect(r.trackingId).toMatch(/^EZ-[A-HJKMNP-Z2-9]{6}$/);
  });
  it('replaying the same key returns the original receipt, never a second request', async () => {
    const a = await api.submit(input('x'), 'k2');
    const b = await api.submit(input('x'), 'k2');
    expect(b.trackingId).toBe(a.trackingId);
  });
  it('an uncertain timeout can be resolved to the accepted request', async () => {
    await expect(api.submit(input('demo-timeout'), 'k3')).rejects.toBeInstanceOf(SupportError);
    expect((await api.resolve('k3'))?.trackingId).toMatch(/^EZ-/);
    expect(await api.resolve('never-sent')).toBeNull();
  });
});
