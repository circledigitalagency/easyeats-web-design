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
