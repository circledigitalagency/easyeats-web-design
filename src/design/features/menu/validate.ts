import { centsToInput, parseMoney } from './money';
import type { GroupInput, ItemImage, ItemInput, MenuItem, OptionGroup } from './types';

/** ASSUMED to match the promotion pictures rule. Change here if promotions differ. */
export const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'];
export const MAX_IMAGE_BYTES = 5_000_000;

export function imageProblem(f: File): string | null {
  const ext = f.name.split('.').pop()?.toLowerCase() ?? '';
  if (!IMAGE_EXTENSIONS.includes(ext)) return 'Use a JPG, PNG or WebP picture.';
  if (f.size > MAX_IMAGE_BYTES) return 'That picture is larger than 5 MB.';
  return null;
}

/* ---------- items ---------- */

export interface SizeDraft {
  name: string;
  price: string;
}
export interface ItemDraft {
  id?: string;
  name: string;
  description: string;
  category: string;
  multi: boolean;
  sizes: SizeDraft[];
  groupIds: string[];
  available: boolean;
  image?: ItemImage;
}
export interface ItemErrors {
  name?: string;
  category?: string;
  sizes?: string;
}

export const blankItem = (): ItemDraft => ({ name: '', description: '', category: '', multi: false, sizes: [{ name: '', price: '' }], groupIds: [], available: true });

export const itemToDraft = (i: MenuItem): ItemDraft => ({
  id: i.id,
  name: i.name,
  description: i.description,
  category: i.category,
  multi: i.sizes.length > 1,
  sizes: i.sizes.map((s) => ({ name: s.name, price: centsToInput(s.priceCents) })),
  groupIds: [...i.groupIds],
  available: i.available,
  image: i.image,
});

export function validateItem(d: ItemDraft): ItemErrors {
  const e: ItemErrors = {};
  if (!d.name.trim()) e.name = 'Item name is required';
  if (!d.category) e.category = 'Choose a category';
  const bad = d.sizes.some((s) => !((parseMoney(s.price) ?? 0) > 0) || (d.multi && !s.name.trim()));
  const names = d.sizes.map((s) => s.name.trim().toLowerCase());
  if (bad) e.sizes = 'Every size needs a name and a price above R0.00';
  else if (d.multi && new Set(names).size !== names.length) e.sizes = 'Two sizes have the same name';
  return e;
}

/** Call only after validateItem returned no errors. */
export function draftToItem(d: ItemDraft): ItemInput {
  const sizes = d.multi ? d.sizes.map((s) => ({ name: s.name.trim(), priceCents: parseMoney(s.price)! })) : [{ name: '', priceCents: parseMoney(d.sizes[0].price)! }];
  return { id: d.id, name: d.name.trim(), description: d.description.trim(), category: d.category, sizes, groupIds: d.groupIds, available: d.available, image: d.image };
}

/* ---------- option groups ---------- */

export interface GroupDraft {
  id?: string;
  name: string;
  required: boolean;
  multiple: boolean;
  min: string;
  max: string;
  options: { name: string; extra: string }[];
}
export interface GroupErrors {
  name?: string;
  options?: string;
  limits?: string;
}

export const blankGroup = (): GroupDraft => ({ name: '', required: false, multiple: false, min: '0', max: '1', options: [{ name: '', extra: '0.00' }] });

export const groupToDraft = (g: OptionGroup): GroupDraft => ({
  id: g.id,
  name: g.name,
  required: g.required,
  multiple: g.multiple,
  min: String(g.min),
  max: String(g.max),
  options: g.options.map((o) => ({ name: o.name, extra: centsToInput(o.extraCents) })),
});

/** The limits rule, shared by the form and the CSV import so both say the same thing. */
export function limitsProblem(required: boolean, multiple: boolean, min: number, max: number, optionCount: number): string | null {
  if (!Number.isInteger(min) || !Number.isInteger(max) || min < 0 || max < 1) return 'Minimum and maximum must be whole numbers, with a maximum of at least 1';
  if (min > max) return "Minimum can't be more than maximum";
  if (optionCount > 0 && max > optionCount) return `Maximum can't be more than the number of options (${optionCount})`;
  if (required && min < 1) return 'A required question needs a minimum of at least 1';
  if (!multiple && max !== 1) return 'Choose-one questions have a maximum of 1';
  return null;
}

export function validateGroup(d: GroupDraft): GroupErrors {
  const e: GroupErrors = {};
  const named = d.options.filter((o) => o.name.trim());
  if (!d.name.trim()) e.name = 'Question is required';
  if (named.length === 0) e.options = 'Add at least one option';
  else if (named.some((o) => parseMoney(o.extra) === null)) e.options = 'Extra prices must be amounts like 12.00';
  else if (new Set(named.map((o) => o.name.trim().toLowerCase())).size !== named.length) e.options = 'Two options have the same name';
  const p = limitsProblem(d.required, d.multiple, Number(d.min), Number(d.max), named.length);
  if (p && d.min.trim() !== '' && d.max.trim() !== '') e.limits = p;
  else if (p) e.limits = 'Enter a minimum and a maximum';
  return e;
}

export function draftToGroup(d: GroupDraft): GroupInput {
  return {
    id: d.id,
    name: d.name.trim(),
    required: d.required,
    multiple: d.multiple,
    min: Number(d.min),
    max: d.multiple ? Number(d.max) : 1,
    options: d.options.filter((o) => o.name.trim()).map((o) => ({ name: o.name.trim(), extraCents: parseMoney(o.extra)! })),
  };
}
