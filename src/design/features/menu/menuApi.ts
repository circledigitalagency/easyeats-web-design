import type { GroupInput, ImportResult, ItemInput, MenuData } from './types';

/**
 * Everything the Menu pages need from a backend. The mock implements it in memory.
 * A real one should enforce the same rules server-side (validate.ts, csv.ts) and create a
 * missing category when an item names one.
 */
export interface MenuApi {
  load(storeId: string): Promise<MenuData>;
  saveItem(storeId: string, item: ItemInput): Promise<void>;
  deleteItem(storeId: string, itemId: string): Promise<void>;
  /** Returns the URL of the stored picture. A real backend should clear uploads no item ends up using. */
  uploadItemImage(storeId: string, file: File): Promise<string>;
  setAvailable(storeId: string, itemId: string, available: boolean): Promise<void>;
  saveGroup(storeId: string, group: GroupInput): Promise<void>;
  addCategory(storeId: string, name: string): Promise<void>;
  /** The newest upload becomes the active catalog. */
  uploadCatalog(storeId: string, file: File): Promise<void>;
  deleteCatalog(storeId: string, catalogId: string): Promise<void>;
  importCsv(storeId: string, file: File): Promise<ImportResult>;
}
