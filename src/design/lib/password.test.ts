import { describe, expect, it } from 'vitest';
import { checkPassword, isPasswordValid } from './password';

describe('password policy', () => {
  it('accepts a strong password that matches', () => expect(isPasswordValid('Str0ng!Passw0rd', 'Str0ng!Passw0rd')).toBe(true));
  it('rejects under 12 characters', () => expect(isPasswordValid('Sh0rt!pw', 'Sh0rt!pw')).toBe(false));
  it('requires each character class', () => {
    for (const pw of ['alllowercase1!!', 'ALLUPPERCASE1!!', 'NoDigitsHere!!!', 'NoSpecial1234AB']) expect(isPasswordValid(pw, pw)).toBe(false);
  });
  it('requires confirmation to match', () => expect(isPasswordValid('Str0ng!Passw0rd', 'Str0ng!Passw0rD')).toBe(false));
  it('must differ from the current password when given', () => {
    expect(checkPassword('Str0ng!Passw0rd', 'Str0ng!Passw0rd', 'Str0ng!Passw0rd').some((r) => !r.ok)).toBe(true);
  });
});

describe('the password rules of each screen', () => {
  const ok = (p: string, policy: 'owner' | 'staff' | 'recovery' | 'basic') => checkPassword(p, p, undefined, policy).every((r) => r.ok);
  it('follows the policy their screen uses', () => {
    expect(ok('abcdefgh', 'basic')).toBe(true); // reset link and first sign-in: 8 characters
    expect(ok('abcdefg', 'basic')).toBe(false);
    expect(ok('Abcdefg1', 'recovery')).toBe(true); // recovery: upper and lower, a number
    expect(ok('abcdefg1', 'recovery')).toBe(false);
    expect(ok('Abcdef1!', 'staff')).toBe(true); // staff activation: 8 with a special character
    expect(ok('Abcdefg1', 'staff')).toBe(false);
    expect(ok('Abcdef1!', 'owner')).toBe(false); // owner activation: 12
    expect(ok('Abcdefghij1!', 'owner')).toBe(true);
  });
});
