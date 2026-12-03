import api from '../../../lib/api';
import type { MenuApi } from '../../features/menu/menuApi';
import type { CatalogFile, MenuData, MenuItem, OptionGroup } from '../../features/menu/types';

/** Their menu pieces, as /api/franchises/{id}/menus, /option-groups, /categories and /catalogs return them. Prices are in rands. */
type Raw = Record<string, unknown> & { id?: number | string };
const arr = (d: unknown): Raw[] => (Array.isArray(d) ? (d as Raw[]) : Array.isArray((d as { content?: Raw[] })?.content) ? (d as { content: Raw[] }).content : []);
const cents = (rands: unknown) => Math.round(Number(rands ?? 0) * 100);
const rands = (c: number) => Math.round(c) / 100;
const s = (v: unknown) => (v === null || v === undefined ? '' : String(v));

function toItem(m: Raw): MenuItem {
  const multiple = String(m.sizeVariantType ?? '').toUpperCase() === 'MULTIPLE_SIZES';
  const sizes = multiple ? arr(m.sizes).map((z) => ({ name: s(z.sizeName ?? z.name), priceCents: cents(z.price) })) : [{ name: '', priceCents: cents(m.price) }];
  const groupIds = (m.optionGroupIds ?? m.menuOptionGroupIds ?? arr(m.optionGroups).map((g) => g.id)) as unknown[];
  return {
    id: s(m.id),
    name: s(m.itemName ?? m.name),
    description: s(m.description),
    category: s(m.categoryName ?? (m.category as { categoryName?: string; name?: string } | undefined)?.categoryName ?? (m.category as { name?: string } | undefined)?.name),
    sizes,
    groupIds: groupIds.filter(Boolean).map(String),
    available: m.available !== false,
    image: m.imageUrl ? { kind: 'upload', url: s(m.imageUrl) } : undefined,
  };
}

function toGroup(g: Raw): OptionGroup {
  const max = Number(g.maxSelections ?? 1);
  return {
    id: s(g.id),
    name: s(g.question ?? g.questionText ?? g.name),
    required: typeof g.required === 'boolean' ? g.required : Boolean(g.isRequired),
    multiple: Boolean(g.allowMultiple) || Boolean(g.multipleSelections) || max > 1,
    min: Number(g.minSelections ?? 0),
    max,
    options: arr(g.options).map((o) => ({ name: s(o.name ?? o.optionName ?? o.label), extraCents: cents(o.additionalPrice) })),
  };
}

function toCatalog(c: Raw): CatalogFile {
  return {
    id: s(c.id),
    fileName: s(c.fileName ?? c.originalFileName ?? c.name),
    sizeBytes: Number(c.sizeBytes ?? c.fileSize ?? c.size ?? 0),
    uploadedAt: new Date(s(c.uploadedAt ?? c.createdAt) || Date.now()).getTime(),
    active: c.active === true,
    url: c.url ? s(c.url) : c.fileUrl ? s(c.fileUrl) : undefined,
  };
}

const base = (storeId: string) => `/api/franchises/${storeId}`;

/** Their payload for an item. Their backend wants the category's id, ours has its name. */
async function payload(storeId: string, item: Omit<MenuItem, 'id'>) {
  const categories = arr((await api.get(`${base(storeId)}/categories`)).data);
  const cat = categories.find((c) => s(c.categoryName ?? c.name) === item.category);
  if (!cat) throw new Error(`Unknown category ${item.category}`);
  const multiple = item.sizes.length > 1 || (item.sizes[0]?.name ?? '') !== '';
  const sizes = item.sizes.map((z, i) => ({ sizeName: z.name, price: rands(z.priceCents), displayOrder: i + 1 }));
  return {
    categoryId: Number(cat.id),
    itemName: item.name.trim(),
    name: item.name.trim(),
    description: item.description.trim(),
    imageUrl: item.image?.kind === 'upload' ? item.image.url : '',
    available: item.available,
    sizeVariantType: multiple ? 'MULTIPLE_SIZES' : 'SINGLE_SIZE',
    price: multiple ? Math.min(...sizes.map((z) => z.price)) : (sizes[0]?.price ?? 0),
    sizes: multiple ? sizes : [],
    optionGroupIds: item.groupIds.map(Number),
  };
}

export const live: Partial<MenuApi> = {
  async load(storeId): Promise<MenuData> {
    const get = (path: string) => api.get(`${base(storeId)}/${path}`).then((r) => arr(r.data), () => [] as Raw[]);
    const [items, groups, categories, catalogs] = await Promise.all([get('menus'), get('option-groups'), get('categories'), get('catalogs')]);
    return {
      items: items.map(toItem),
      groups: groups.map(toGroup),
      categories: categories.map((c) => s(c.categoryName ?? c.name)).filter(Boolean),
      catalogs: catalogs.map(toCatalog),
    };
  },
  async saveItem(storeId, item) {
    const body = await payload(storeId, item);
    if (item.id) await api.put(`/api/franchises/menus/${item.id}`, body);
    else await api.post(`${base(storeId)}/menus`, body);
  },
  async deleteItem(_storeId, itemId) {
    await api.delete(`/api/franchises/menus/${itemId}`);
  },
  async setAvailable(storeId, itemId, available) {
    // Their API has no availability call. The whole item is sent again, as their page does.
    const all = arr((await api.get(`${base(storeId)}/menus`)).data).map(toItem);
    const item = all.find((i) => i.id === itemId);
    if (!item) throw new Error('Item not found');
    await api.put(`/api/franchises/menus/${itemId}`, await payload(storeId, { ...item, available }));
  },
  async addCategory(storeId, name) {
    await api.post(`${base(storeId)}/categories`, { categoryName: name });
  },
  async deleteCatalog(storeId, catalogId) {
    await api.delete(`${base(storeId)}/catalogs/${catalogId}`);
  },
};
