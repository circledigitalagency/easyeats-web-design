import { describe, expect, it } from 'vitest';
import { normaliseZaPhone } from './phone';

describe('ZA phone', () => {
  it('normalises common forms to E.164', () => {
    for (const v of ['082 555 0147', '0825550147', '+27 82 555 0147', '27825550147', '82 555 0147']) expect(normaliseZaPhone(v)).toBe('+27825550147');
  });
  it('rejects junk', () => {
    for (const v of ['', '123', 'abc', '+1 415 555 2671']) expect(normaliseZaPhone(v)).toBeNull();
  });
});
