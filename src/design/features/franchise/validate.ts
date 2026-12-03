import { imageProblem } from '../menu/validate';
import type { Bank, CoreFields, DocZone, NewOwner, SpecialDay, WeeklyHours } from './types';

export type Errors = Record<string, string>;

export const MAX_DOC_BYTES = 10 * 1024 * 1024;

const LABEL: Record<keyof CoreFields, string> = {
  restaurantName: 'Restaurant name',
  foodType: 'Type of food',
  address: 'Street address',
  companyName: 'Company name',
  companyAddress: 'Company address',
  regNo: 'Company registration number',
  taxNo: 'Tax number',
  bankId: 'Bank',
  accountNo: 'Account number',
  accountType: 'Account type',
};

/** Tax number is the only optional core field (FR-566). */
const OPTIONAL: (keyof CoreFields)[] = ['taxNo'];

/**
 * One rule set for the wizard and for editing an Active franchise, so "same validation rules as registration"
 * (FR-598) cannot drift. Pass only the keys that are on screen.
 */
export function validateCore(keys: (keyof CoreFields)[], v: CoreFields, banks: Bank[]): Errors {
  const e: Errors = {};
  for (const k of keys) {
    if (OPTIONAL.includes(k)) continue;
    if (!v[k].trim()) e[k] = `${LABEL[k]} is required`;
  }
  // ASSUMPTION: digits only, 6 to 16 long. The requirements say "required" and nothing more; confirm with the BA.
  if (keys.includes('accountNo') && !e.accountNo && !/^\d{6,16}$/.test(v.accountNo.trim())) e.accountNo = 'Account number must be 6 to 16 digits';
  if (keys.includes('bankId') && !e.bankId && !banks.some((b) => b.id === v.bankId)) e.bankId = 'Choose a bank from the list';
  return e;
}

export function validateNewOwner(o: NewOwner): Errors {
  const e: Errors = {};
  if (!o.name.trim()) e.name = 'First name is required';
  if (!o.surname.trim()) e.surname = 'Surname is required';
  if (!/^\S+@\S+\.\S+$/.test(o.email.trim())) e.email = 'Enter a valid email address';
  if (!/^[1-9]\d\s?\d{3}\s?\d{4}$/.test(o.phone.trim())) e.phone = 'Enter a valid South African number, like 82 555 0147';
  return e;
}

/** VAL-FRN-020: halal certified and alcohol cannot go together, whichever is chosen first. */
export const HALAL_ALCOHOL_CONFLICT = 'A halal certified restaurant cannot also serve alcohol. Change one of these answers.';
export const hasHalalAlcoholConflict = (alcohol: boolean, halal: boolean) => alcohol && halal;

/** PDF only, up to 10 MB (FR-568). Returns the message to show, or null when the file is fine. */
export function documentProblem(f: { name: string; type?: string; size: number }): string | null {
  // Both the extension and (when the browser gives one) the type must say PDF.
  const pdf = /\.pdf$/i.test(f.name) && (!f.type || f.type === 'application/pdf');
  if (!pdf) return 'Only PDF files are accepted.';
  if (f.size > MAX_DOC_BYTES) return 'This file is over 10 MB. Choose a smaller file.';
  return null;
}

export const DOC_REQUIRED: Record<DocZone, string> = {
  food: 'Food compliance certificate is required',
  licence: 'Liquor licence document is required',
  halal: 'Halal certificate is required',
  tax: 'Tax certificate is required',
  cipc: 'Company registration (CIPC) certificate is required',
  banking: 'Proof of banking is required',
  id: 'An ID document is required for each owner',
};

export const fileSize = (bytes: number) => `${(bytes / 1048576).toFixed(1)} MB`;

// ---- Operating hours -------------------------------------------------------------------------------

/** Per-day message, keyed by day index. Empty means the week can be saved (FR-581). */
export function hoursProblems(hours: WeeklyHours): Record<number, string> {
  const out: Record<number, string> = {};
  hours.forEach((d, i) => {
    if (!d.open) return;
    if (d.slots.some((s) => !s.from || !s.to || s.to <= s.from)) out[i] = 'Closing time must be after opening time';
    // ASSUMPTION: a split shift's second window starts after the first one ends. Not in the requirements.
    else if (d.slots.length > 1 && d.slots[1].from < d.slots[0].to) out[i] = 'The second window must start after the first one ends';
  });
  return out;
}

export function specialProblem(s: Pick<SpecialDay, 'date' | 'closed' | 'from' | 'to'>, existing: SpecialDay[]): string | null {
  if (!s.date) return 'Choose a date';
  if (existing.some((x) => x.date === s.date)) return 'That date already has special hours';
  if (!s.closed && (!s.from || !s.to || s.to <= s.from)) return 'Closing time must be after opening time';
  return null;
}

/** Same rules as menu pictures (jpg, png, webp, up to 5 MB), so owners learn one rule. Square is shown, not enforced. */
export const pictureProblem = imageProblem;
