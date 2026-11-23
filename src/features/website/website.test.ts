import { describe, expect, it } from 'vitest';
import { whatsappUrl } from './config';

describe('website config', () => {
  it('builds a WhatsApp link from any way of writing the number', () => {
    expect(whatsappUrl('+27 82 123 4567')).toBe('https://wa.me/27821234567?text=Hi');
    expect(whatsappUrl('27821234567', 'Hi there')).toBe('https://wa.me/27821234567?text=Hi%20there');
  });
});
