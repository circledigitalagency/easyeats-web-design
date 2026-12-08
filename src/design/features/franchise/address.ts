import { PROVINCES } from './types';

export interface AddressParts {
  street: string;
  suburb: string;
  city: string;
  province: string;
  postal: string;
}

export const blankParts = (): AddressParts => ({ street: '', suburb: '', city: '', province: '', postal: '' });

/** The parts as one line, the way the backend stores an address. */
export const joinAddress = (p: AddressParts): string =>
  [p.street, p.suburb, p.city, p.province, p.postal].map((s) => s.trim()).filter(Boolean).join(', ');

/** Best effort the other way, for an address saved as one line. Anything it cannot place stays in Street so nothing is lost. */
export function splitAddress(line: string): AddressParts {
  const parts = line.split(',').map((s) => s.trim()).filter(Boolean);
  const p = blankParts();
  if (parts.length && /^\d{4}$/.test(parts[parts.length - 1])) p.postal = parts.pop() as string;
  if (parts.length && (PROVINCES as readonly string[]).includes(parts[parts.length - 1])) p.province = parts.pop() as string;
  if (parts.length >= 3) {
    p.city = parts.pop() as string;
    p.suburb = parts.pop() as string;
  } else if (parts.length === 2) p.city = parts.pop() as string;
  p.street = parts.join(', ');
  return p;
}
