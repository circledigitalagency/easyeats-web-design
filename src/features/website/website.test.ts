import { describe, expect, it } from 'vitest';
import { whatsappUrl } from './config';
import { cssVars, TOKENS } from './theme';

describe('website config', () => {
  it('builds a WhatsApp link from any way of writing the number', () => {
    expect(whatsappUrl('+27 82 123 4567')).toBe('https://wa.me/27821234567?text=Hi');
    expect(whatsappUrl('27821234567', 'Hi there')).toBe('https://wa.me/27821234567?text=Hi%20there');
  });
});

describe('site theme', () => {
  it('defines every colour in both themes', () => {
    expect(Object.keys(TOKENS.dark).sort()).toEqual(Object.keys(TOKENS.light).sort());
  });
  it('turns the tokens into css variables', () => {
    expect(cssVars('dark')).toMatchObject({ '--s-page': '#0F0F0F', '--s-btn-fg': '#141414', colorScheme: 'dark' });
  });
});
