import { describe, expect, it, vi } from 'vitest';

vi.mock('../../lib/delay', () => ({ delay: () => Promise.resolve() }));

import { detectKind, parseCsv, parseGroupsCsv, parseMenuCsv, TEMPLATE } from './csv';
import { formatMoney, parseMoney } from './money';
import { mockMenuApi as api } from './mockMenuApi';
import { blankGroup, blankItem, draftToGroup, draftToItem, imageProblem, itemToDraft, limitsProblem, validateGroup, validateItem } from './validate';

describe('money', () => {
  it('parses prices into cents', () => {
    expect(parseMoney('109.99')).toBe(10999);
    expect(parseMoney(' 5,5 ')).toBe(550);
    expect(parseMoney('12')).toBe(1200);
  });
  it('rejects things that are not prices', () => {
    for (const v of ['', 'abc', '1.234', '-5', 'R10']) expect(parseMoney(v)).toBeNull();
  });
  it('formats', () => expect(formatMoney(6999)).toBe('R69.99'));
});

describe('item validation', () => {
  const ok = { ...blankItem(), name: 'Pie', category: 'Sides', sizes: [{ name: '', price: '30' }] };
  it('accepts a simple item', () => expect(validateItem(ok)).toEqual({}));
  it('needs a name, a category and a price above zero', () => {
    expect(Object.keys(validateItem(blankItem())).sort()).toEqual(['category', 'name', 'sizes']);
    expect(validateItem({ ...ok, sizes: [{ name: '', price: '0' }] }).sizes).toBeTruthy();
  });
  it('multi-size items need named, distinct sizes', () => {
    expect(validateItem({ ...ok, multi: true, sizes: [{ name: '', price: '10' }, { name: 'L', price: '20' }] }).sizes).toBeTruthy();
    expect(validateItem({ ...ok, multi: true, sizes: [{ name: 'L', price: '10' }, { name: 'l', price: '20' }] }).sizes).toMatch(/same name/);
  });
  it('a single-size item is saved with no size name', () => {
    const i = draftToItem({ ...ok, sizes: [{ name: 'ignored', price: '30.50' }] });
    expect(i.sizes).toEqual([{ name: '', priceCents: 3050 }]);
  });
});

describe('group validation', () => {
  const ok = { ...blankGroup(), name: 'Drink', options: [{ name: 'Coke', extra: '0' }] };
  it('accepts a simple group', () => expect(validateGroup(ok)).toEqual({}));
  it('needs a name and one option', () => expect(Object.keys(validateGroup(blankGroup())).sort()).toEqual(['name', 'options']));
  it('checks the limits', () => {
    expect(limitsProblem(false, true, 3, 2, 5)).toMatch(/more than maximum/);
    expect(limitsProblem(false, true, 0, 9, 5)).toMatch(/number of options/);
    expect(limitsProblem(true, false, 0, 1, 5)).toMatch(/at least 1/);
    expect(limitsProblem(false, false, 0, 2, 5)).toMatch(/maximum of 1/);
    expect(limitsProblem(true, false, 1, 1, 5)).toBeNull();
  });
  it('choose-one groups are saved with a maximum of 1', () => expect(draftToGroup({ ...ok, max: '4' }).max).toBe(1));
});

describe('csv parsing', () => {
  it('handles quotes, commas, newlines in quotes and CRLF', () => {
    expect(parseCsv('a,"b,c","d ""e"""\r\n1,"x\ny",3\r\n')).toEqual([['a', 'b,c', 'd "e"'], ['1', 'x\ny', '3']]);
  });
  it('detects which template a file is', () => {
    expect(detectKind(TEMPLATE.menu)).toBe('menu');
    expect(detectKind(TEMPLATE.groups)).toBe('groups');
    expect(detectKind('foo,bar\n1,2')).toBeNull();
  });
  it('parses the groups template, ordering options', () => {
    const { rows, errors } = parseGroupsCsv(TEMPLATE.groups);
    expect(errors).toEqual([]);
    expect(rows.map((g) => g.name)).toEqual(['Choose Drink', 'Add Sauce']);
    expect(rows[1]).toMatchObject({ multiple: true, max: 3 });
    expect(rows[1].options.map((o) => o.name)).toEqual(['BBQ', 'Peri-peri', 'Garlic mayo']);
  });
  it('reports bad group rows with their line number and skips only that group', () => {
    const csv = 'Question,Required,Allow Multiple,Min Selections,Max Selections,Option Name,Additional Price,Display Order\nA,no,no,0,1,x,abc,1\nB,no,no,0,1,y,0,1\n';
    const { rows, errors } = parseGroupsCsv(csv);
    expect(rows.map((g) => g.name)).toEqual(['B']);
    expect(errors).toEqual([{ row: 2, message: '"abc" is not a price' }]);
  });
  it('parses the menu template: rows with one name become sizes, groups are looked up', () => {
    const { rows, errors } = parseMenuCsv(TEMPLATE.menu, new Map([['choose drink', 'g1'], ['add sauce', 'g2']]));
    expect(errors).toEqual([]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ name: 'Margherita Pizza', category: 'Pizzas', groupIds: ['g1', 'g2'], available: true });
    expect(rows[0].sizes).toEqual([{ name: 'Small', priceCents: 6999 }, { name: 'Large', priceCents: 10999 }]);
  });
  it('flags unknown option groups so groups get imported first', () => {
    const { rows, errors } = parseMenuCsv(TEMPLATE.menu, new Map());
    expect(rows).toEqual([]);
    expect(errors[0].message).toMatch(/Import option groups first/);
  });
});

describe('mock menu api', () => {
  const file = (text: string) => ({ text: async () => text }) as unknown as File;
  it('importing the same menu twice updates instead of duplicating', async () => {
    await api.importCsv('t1', file(TEMPLATE.groups));
    const a = await api.importCsv('t1', file(TEMPLATE.menu));
    const b = await api.importCsv('t1', file(TEMPLATE.menu));
    expect([a.added, a.updated]).toEqual([0, 1]); // Margherita already exists in the seed
    expect([b.added, b.updated]).toEqual([0, 1]);
    const d = await api.load('t1');
    expect(d.items.filter((i) => i.name === 'Margherita Pizza')).toHaveLength(1);
  });
  it('saving an item with a new category creates the category', async () => {
    await api.saveItem('t2', { name: 'Cake', description: '', category: 'Cakes', sizes: [{ name: '', priceCents: 4000 }], groupIds: [], available: true });
    expect((await api.load('t2')).categories).toContain('Cakes');
  });
  it('stores are independent', async () => {
    await api.setAvailable('s-a', 'i1', false);
    expect((await api.load('s-b')).items[0].available).toBe(true);
  });
});

describe('item pictures', () => {
  const f = (name: string, size = 100) => ({ name, size }) as unknown as File;
  it('accepts jpg, png and webp up to 5 MB', () => {
    for (const n of ['a.jpg', 'a.JPEG', 'a.png', 'a.webp']) expect(imageProblem(f(n))).toBeNull();
    expect(imageProblem(f('a.png', 5_000_000))).toBeNull();
  });
  it('rejects other types and big files', () => {
    expect(imageProblem(f('a.gif'))).toBeTruthy();
    expect(imageProblem(f('a.png', 5_000_001))).toBeTruthy();
  });
  it('the picture survives the draft round trip', () => {
    const item = { id: 'x', name: 'Pie', description: '', category: 'Sides', sizes: [{ name: '', priceCents: 3000 }], groupIds: [], available: true, image: { kind: 'placeholder' as const, id: 'pizza' } };
    expect(draftToItem(itemToDraft(item)).image).toEqual(item.image);
  });
});
