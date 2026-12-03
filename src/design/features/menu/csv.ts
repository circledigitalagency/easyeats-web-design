import { parseMoney } from './money';
import type { GroupInput, ItemInput } from './types';
import { limitsProblem } from './validate';

/**
 * Group columns are the ones in the design. The MENU columns are a PROPOSAL: the design only fixed
 * the group file. Rows sharing a Name are sizes of one item.
 */
export const GROUP_HEADERS = ['Question', 'Required', 'Allow Multiple', 'Min Selections', 'Max Selections', 'Option Name', 'Additional Price', 'Display Order'];
export const MENU_HEADERS = ['Name', 'Description', 'Category', 'Size', 'Price', 'Option Groups', 'Available'];

export const TEMPLATE: Record<'menu' | 'groups', string> = {
  menu: [MENU_HEADERS.join(','), 'Margherita Pizza,"Tomato, mozzarella, basil",Pizzas,Small,69.99,Choose Drink;Add Sauce,yes', 'Margherita Pizza,,,Large,109.99,,'].join('\r\n') + '\r\n',
  groups: [GROUP_HEADERS.join(','), 'Choose Drink,no,no,0,1,Coke 330ml,0.00,1', 'Choose Drink,no,no,0,1,Sprite 330ml,0.00,2', 'Add Sauce,no,yes,0,3,BBQ,5.00,1', 'Add Sauce,no,yes,0,3,Peri-peri,5.00,2', 'Add Sauce,no,yes,0,3,Garlic mayo,5.00,3'].join('\r\n') + '\r\n',
};

/** RFC 4180-ish: quotes, escaped quotes, commas and newlines inside quotes, CRLF, a leading BOM. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  const src = text.replace(/^﻿/, '');
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') (cell += '"', i++);
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') (row.push(cell), (cell = ''));
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += c;
  }
  if (cell !== '' || row.length) (row.push(cell), rows.push(row));
  return rows.filter((r) => r.some((x) => x.trim() !== ''));
}

export interface RowError {
  row: number;
  message: string;
}
export interface Parsed<T> {
  rows: T[];
  errors: RowError[];
}

const norm = (s: string) => s.trim().toLowerCase();

/** Which kind of file this is, from its header row. */
export function detectKind(text: string): 'menu' | 'groups' | null {
  const head = (parseCsv(text)[0] ?? []).map(norm);
  if (head.includes('question') && head.includes('option name')) return 'groups';
  if (head.includes('name') && head.includes('price')) return 'menu';
  return null;
}

function table(text: string, required: string[]): { get: (r: string[], col: string) => string; body: string[][]; missing: string[] } {
  const all = parseCsv(text);
  const head = (all[0] ?? []).map(norm);
  const missing = required.filter((h) => !head.includes(norm(h)));
  return { body: all.slice(1), missing, get: (r, col) => (r[head.indexOf(norm(col))] ?? '').trim() };
}

function bool(v: string): boolean | null {
  const t = norm(v);
  if (['yes', 'y', 'true', '1'].includes(t)) return true;
  if (['no', 'n', 'false', '0', ''].includes(t)) return false;
  return null;
}

/** Row numbers are the line in the file, so the header is row 1. */
export function parseGroupsCsv(text: string): Parsed<GroupInput> {
  const t = table(text, ['Question', 'Option Name']);
  if (t.missing.length) return { rows: [], errors: [{ row: 1, message: `Missing column: ${t.missing.join(', ')}` }] };
  const errors: RowError[] = [];
  const byName = new Map<string, { first: number; rows: { line: number; r: string[] }[] }>();
  t.body.forEach((r, i) => {
    const q = t.get(r, 'Question');
    if (!q) return errors.push({ row: i + 2, message: 'Question is empty' });
    const g = byName.get(norm(q)) ?? { first: i + 2, rows: [] };
    g.rows.push({ line: i + 2, r });
    byName.set(norm(q), g);
  });
  const rows: GroupInput[] = [];
  byName.forEach((g) => {
    const first = g.rows[0].r;
    const required = bool(t.get(first, 'Required'));
    const multiple = bool(t.get(first, 'Allow Multiple'));
    const min = Number(t.get(first, 'Min Selections') || 0);
    const max = Number(t.get(first, 'Max Selections') || 1);
    if (required === null || multiple === null) return errors.push({ row: g.first, message: 'Required and Allow Multiple must be yes or no' });
    const opts: { name: string; extraCents: number; order: number; line: number }[] = [];
    for (const { r, line } of g.rows) {
      const name = t.get(r, 'Option Name');
      const extra = t.get(r, 'Additional Price') === '' ? 0 : parseMoney(t.get(r, 'Additional Price'));
      if (!name) errors.push({ row: line, message: 'Option Name is empty' });
      else if (extra === null) errors.push({ row: line, message: `"${t.get(r, 'Additional Price')}" is not a price` });
      else opts.push({ name, extraCents: extra, order: Number(t.get(r, 'Display Order')) || opts.length + 1, line });
    }
    if (opts.length !== g.rows.length) return; // errors for this group were already recorded
    const problem = limitsProblem(required, multiple, min, max, opts.length);
    if (problem) return errors.push({ row: g.first, message: `${t.get(first, 'Question')}: ${problem}` });
    opts.sort((a, b) => a.order - b.order);
    rows.push({ name: t.get(first, 'Question'), required, multiple, min, max, options: opts.map(({ name, extraCents }) => ({ name, extraCents })) });
  });
  return { rows: rows, errors: errors.sort((a, b) => a.row - b.row) };
}

/** `groupIdByName` is keyed by lower-case group name. Unknown groups are an error, so import groups first. */
export function parseMenuCsv(text: string, groupIdByName: Map<string, string>): Parsed<ItemInput> {
  const t = table(text, ['Name', 'Price']);
  if (t.missing.length) return { rows: [], errors: [{ row: 1, message: `Missing column: ${t.missing.join(', ')}` }] };
  const errors: RowError[] = [];
  const byName = new Map<string, { line: number; r: string[] }[]>();
  t.body.forEach((r, i) => {
    const n = t.get(r, 'Name');
    if (!n) return errors.push({ row: i + 2, message: 'Name is empty' });
    byName.set(norm(n), [...(byName.get(norm(n)) ?? []), { line: i + 2, r }]);
  });
  const rows: ItemInput[] = [];
  byName.forEach((list) => {
    const before = errors.length;
    const first = list[0].r;
    const sizes = list.map(({ r, line }) => {
      const price = parseMoney(t.get(r, 'Price'));
      if (!((price ?? 0) > 0)) errors.push({ row: line, message: `"${t.get(r, 'Price')}" is not a price above R0.00` });
      if (list.length > 1 && !t.get(r, 'Size')) errors.push({ row: line, message: 'Size is needed when an item has several rows' });
      return { name: list.length > 1 ? t.get(r, 'Size') : '', priceCents: price ?? 0 };
    });
    const category = t.get(first, 'Category');
    if (!category) errors.push({ row: list[0].line, message: 'Category is empty' });
    const groupIds: string[] = [];
    for (const g of t.get(first, 'Option Groups').split(';').map((x) => x.trim()).filter(Boolean)) {
      const id = groupIdByName.get(norm(g));
      if (id) groupIds.push(id);
      else errors.push({ row: list[0].line, message: `Option group "${g}" does not exist. Import option groups first.` });
    }
    const available = bool(t.get(first, 'Available') || 'yes');
    if (available === null) errors.push({ row: list[0].line, message: 'Available must be yes or no' });
    if (errors.length > before) return;
    rows.push({ name: t.get(first, 'Name'), description: t.get(first, 'Description'), category, sizes, groupIds, available: available! });
  });
  return { rows, errors: errors.sort((a, b) => a.row - b.row) };
}

/** Browser-side: hands the user a template file. */
export function downloadTemplate(kind: 'menu' | 'groups') {
  const url = URL.createObjectURL(new Blob([TEMPLATE[kind]], { type: 'text/csv' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: kind === 'menu' ? 'menu-template.csv' : 'option-groups-template.csv' });
  a.click();
  URL.revokeObjectURL(url);
}
