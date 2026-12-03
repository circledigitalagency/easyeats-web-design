import { describe, expect, it, vi } from 'vitest';
vi.mock('./../../lib/delay', () => ({ delay: () => Promise.resolve() }));
import { mockOrdersApi as ordersApi } from './mockOrdersApi';
import { generateReadyCode, isCompleteCode, normaliseCode } from './readyCode';

describe('ready code', () => {
  it('is four digits, with leading zeros kept', () => {
    expect(generateReadyCode(new Set(), () => 0.0042)).toBe('0042');
    expect(generateReadyCode(new Set(), () => 0.9999)).toBe('9999');
  });
  it('skips a code another waiting order already uses', () => {
    const seq = [0.1234, 0.5678];
    expect(generateReadyCode(new Set(['1234']), () => seq.shift() as number)).toBe('5678');
  });
  it('accepts spaces and dashes when typed', () => {
    expect(normaliseCode('38 17')).toBe('3817');
    expect(isCompleteCode('38-17')).toBe(true);
    expect(isCompleteCode('381')).toBe(false);
  });
});

describe('completing with a code', () => {
  it('refuses a wrong code and accepts the right one', async () => {
    await expect(ordersApi.completeWithCode('4815', '0000')).rejects.toMatchObject({ code: 'code_wrong' });
    await expect(ordersApi.completeWithCode('4815', '38 17')).resolves.toEqual({ id: '4815' });
  });
  it('a freshly ready order gets a code of its own', async () => {
    await ordersApi.ready('4817');
    await expect(ordersApi.completeWithCode('4817', '1')).rejects.toMatchObject({ code: 'code_wrong' });
  });
  it('the manual fallback needs no code', async () => {
    await expect(ordersApi.complete('4812')).resolves.toEqual({ id: '4812' });
  });
});
