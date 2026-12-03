import { delay } from '../../lib/delay';
import { detectKind, parseGroupsCsv, parseMenuCsv } from './csv';
import type { MenuApi } from './menuApi';
import type { CatalogFile, MenuData, MenuItem, OptionGroup } from './types';

let n = 0;
const uid = (p: string) => `${p}${Date.now().toString(36)}${(n++).toString(36)}`;
const c = (x: string) => Math.round(parseFloat(x) * 100);

const SEED_IMAGE: Record<string, string> = { Pizzas: 'pizza', Burgers: 'burgers', Chicken: 'chicken' };

function seed(): MenuData {
  const g = (id: string, name: string, required: boolean, multiple: boolean, min: number, max: number, options: [string, string][]): OptionGroup => ({
    id, name, required, multiple, min, max, options: options.map(([name, p]) => ({ name, extraCents: c(p) })),
  });
  const item = (id: string, name: string, description: string, category: string, sizes: [string, string][], groupIds: string[], available = true): MenuItem => ({
    id, name, description, category, sizes: sizes.map(([name, p]) => ({ name, priceCents: c(p) })), groupIds, available,
    image: SEED_IMAGE[category] ? { kind: 'placeholder', id: SEED_IMAGE[category] } : undefined,
  });
  return {
    categories: ['Pizzas', 'Burgers', 'Chicken', 'Sides', 'Desserts', 'Drinks', 'Combos'],
    groups: [
      g('g-drink', 'Choose Drink', false, false, 0, 1, [['Coke 330ml', '0'], ['Sprite 330ml', '0'], ['Fanta Orange 330ml', '0'], ['Still Water 500ml', '0']]),
      g('g-side', 'Choose Side', false, false, 0, 1, [['Chips', '0'], ['Onion rings', '12'], ['Side salad', '0'], ['Coleslaw', '0'], ['Garlic bread', '15']]),
      g('g-sauce', 'Add Sauce', false, true, 0, 3, [['BBQ', '5'], ['Peri-peri', '5'], ['Garlic mayo', '5'], ['Sweet chilli', '5'], ['Ranch', '5'], ['Tomato', '0']]),
      g('g-top', 'Extra Toppings', false, true, 0, 4, [['Extra cheese', '15'], ['Bacon', '18'], ['Mushrooms', '10'], ['Jalapeños', '8'], ['Olives', '10'], ['Pineapple', '8'], ['Onion', '5'], ['Peppers', '8']]),
      g('g-done', 'Choose Required Extras', true, false, 1, 1, [['Medium rare', '0'], ['Medium', '0'], ['Well done', '0']]),
      g('g-flav', 'Choose Flavour', false, false, 0, 1, [['Peri-peri', '0'], ['BBQ', '0'], ['Lemon and herb', '0'], ['Hot', '0'], ['Mild', '0']]),
    ],
    items: [
      item('i1', 'Margherita Pizza', 'Tomato base, mozzarella, fresh basil', 'Pizzas', [['Small', '69.99'], ['Regular', '89.99'], ['Large', '109.99']], ['g-drink', 'g-side', 'g-sauce']),
      item('i2', 'BBQ Chicken Pizza', 'BBQ base, grilled chicken, red onion, peppers', 'Pizzas', [['', '109.99']], ['g-drink', 'g-side']),
      item('i3', 'Meat Lovers Pizza', 'Tomato base, beef, bacon, pepperoni, chorizo', 'Pizzas', [['', '129.99']], ['g-drink']),
      item('i4', 'Veggie Supreme', 'Tomato base, roasted veg, feta, olives', 'Pizzas', [['', '94.99']], ['g-drink', 'g-sauce'], false),
      item('i5', 'Classic Beef Burger', 'Beef patty, lettuce, tomato, onion, house sauce', 'Burgers', [['', '69.99']], ['g-drink', 'g-side', 'g-sauce']),
      item('i6', 'Double Burger', 'Two beef patties, cheddar cheese, lettuce, sauce', 'Burgers', [['', '99.99']], ['g-drink', 'g-side', 'g-sauce', 'g-top', 'g-done']),
      item('i7', 'Chicken Strips (6pc)', 'Crispy chicken strips with dipping sauce', 'Chicken', [['', '64.99']], ['g-drink', 'g-sauce']),
      item('i8', 'Chicken Wings (8pc)', 'Peri-peri or BBQ glazed wings', 'Chicken', [['', '74.99']], ['g-drink', 'g-sauce', 'g-flav']),
    ],
    catalogs: [{ id: 'c1', fileName: 'pizza_palace_menu_aug2026.pdf', sizeBytes: 12_950, uploadedAt: Date.UTC(2026, 7, 1), active: true }],
  };
}

const stores = new Map<string, MenuData>();
const of = (id: string) => stores.get(id) ?? (stores.set(id, seed()), stores.get(id)!);
const addCat = (d: MenuData, name: string) => {
  if (name && !d.categories.some((x) => x.toLowerCase() === name.toLowerCase())) d.categories.push(name);
};

export const mockMenuApi: MenuApi = {
  async load(storeId) {
    await delay(250);
    return structuredClone(of(storeId));
  },
  async saveItem(storeId, item) {
    await delay();
    const d = of(storeId);
    addCat(d, item.category);
    if (item.id) d.items = d.items.map((x) => (x.id === item.id ? { ...item, id: item.id } : x));
    else d.items.push({ ...item, id: uid('i') });
  },
  async deleteItem(storeId, id) {
    await delay();
    const d = of(storeId);
    d.items = d.items.filter((x) => x.id !== id);
  },
  async uploadItemImage(_storeId, file) {
    await delay(500);
    return URL.createObjectURL(file); // lasts for this browser session only
  },
  async setAvailable(storeId, id, available) {
    await delay(150);
    of(storeId).items.forEach((x) => x.id === id && (x.available = available));
  },
  async saveGroup(storeId, group) {
    await delay();
    const d = of(storeId);
    if (group.id) d.groups = d.groups.map((x) => (x.id === group.id ? { ...group, id: group.id } : x));
    else d.groups.push({ ...group, id: uid('g') });
  },
  async addCategory(storeId, name) {
    await delay(150);
    addCat(of(storeId), name.trim());
  },
  async uploadCatalog(storeId, file) {
    await delay(700);
    const d = of(storeId);
    d.catalogs = d.catalogs.map((x) => ({ ...x, active: false }));
    const cat: CatalogFile = { id: uid('c'), fileName: file.name, sizeBytes: file.size, uploadedAt: Date.now(), active: true, url: URL.createObjectURL(file) };
    d.catalogs.unshift(cat);
  },
  async deleteCatalog(storeId, id) {
    await delay(300);
    const d = of(storeId);
    const was = d.catalogs.find((x) => x.id === id);
    d.catalogs = d.catalogs.filter((x) => x.id !== id);
    if (was?.active && d.catalogs[0]) d.catalogs[0].active = true; // the next newest takes over
  },
  async importCsv(storeId, file) {
    await delay(700);
    const text = await file.text();
    const kind = detectKind(text);
    if (!kind) return { kind: 'menu', added: 0, updated: 0, errors: [{ row: 1, message: 'We could not tell what this file is. Use one of the templates.' }] };
    const d = of(storeId);
    if (kind === 'groups') {
      const { rows, errors } = parseGroupsCsv(text);
      let added = 0;
      let updated = 0;
      for (const g of rows) {
        const existing = d.groups.find((x) => x.name.toLowerCase() === g.name.toLowerCase());
        if (existing) (Object.assign(existing, g, { id: existing.id }), updated++);
        else (d.groups.push({ ...g, id: uid('g') }), added++);
      }
      return { kind, added, updated, errors };
    }
    const { rows, errors } = parseMenuCsv(text, new Map(d.groups.map((g) => [g.name.toLowerCase(), g.id])));
    let added = 0;
    let updated = 0;
    for (const it of rows) {
      addCat(d, it.category);
      const existing = d.items.find((x) => x.name.toLowerCase() === it.name.toLowerCase());
      if (existing) (Object.assign(existing, it, { id: existing.id }), updated++);
      else (d.items.push({ ...it, id: uid('i') }), added++);
    }
    return { kind, added, updated, errors };
  },
};
