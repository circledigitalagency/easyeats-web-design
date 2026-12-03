import api from '../../../lib/api';
import { detectKind } from '../../features/menu/csv';
import type { MenuApi } from '../../features/menu/menuApi';
import type { CatalogFile, ImportResult, MenuData, MenuItem, OptionGroup } from '../../features/menu/types';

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
  /** Their catalog is one picture per store. The newest upload replaces the active one. */
  async uploadCatalog(storeId, file) {
    const body = new FormData();
    body.append('file', file);
    await api.post(`${base(storeId)}/catalog`, body, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  /** Their backend reads the file. A bad file comes back as 400 or 422 with a report, which is shown as the result, not thrown. */
  async importCsv(storeId, file) {
    const kind = detectKind(await file.text());
    if (!kind) return { kind: 'menu', added: 0, updated: 0, errors: [{ row: 1, message: 'We could not tell what this file is. Use one of the templates.' }] };
    const body = new FormData();
    body.append('file', file);
    try {
      const r = await api.post(`${base(storeId)}/${kind === 'menu' ? 'menus' : 'option-groups'}/upload-csv`, body, { headers: { 'Content-Type': 'multipart/form-data' } });
      return toImportResult(kind, r.data);
    } catch (e) {
      const res = (e as { response?: { status?: number; data?: unknown } }).response;
      const d = res?.data as (ApiImport & { importId?: unknown }) | undefined;
      if ((res?.status === 400 || res?.status === 422) && d && typeof d === 'object' && (d.report || d.importId)) return toImportResult(kind, d, true);
      throw e;
    }
  },
};

interface ApiImport {
  itemsCreated?: number;
  itemsUpdated?: number;
  groupsCreated?: number;
  created?: number;
  updated?: number;
  report?: Raw[];
  message?: string;
}

/** Their upload answers with counts, or with a report of the rows that failed. Rows are one-based like ours. */
export function toImportResult(kind: ImportResult['kind'], d: ApiImport, failed = false): ImportResult {
  const errors = (Array.isArray(d.report) ? d.report : []).map((r, i) => ({
    row: Number(r.row ?? r.rowNumber ?? r.line ?? i + 1),
    message: s(r.message ?? r.error ?? r.reason ?? 'This row could not be read.'),
  }));
  if (failed && !errors.length) errors.push({ row: 1, message: d.message ?? 'The file was not accepted. Nothing was changed.' });
  return { kind, added: failed ? 0 : Number(d.itemsCreated ?? d.groupsCreated ?? d.created ?? 0), updated: failed ? 0 : Number(d.itemsUpdated ?? d.updated ?? 0), errors };
}
