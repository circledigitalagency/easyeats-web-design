/** Prices are whole cents everywhere. Only the forms deal in "109.99" strings. All prices include 15% VAT. */
export interface Size {
  /** Empty for an item sold in one size. */
  name: string;
  priceCents: number;
}

/** A placeholder is stored by id, so swapping the artwork later updates every item that uses it. */
export type ItemImage = { kind: 'placeholder'; id: string } | { kind: 'upload'; url: string };

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  category: string;
  sizes: Size[];
  /** Option groups ("questions") that apply to this item. */
  groupIds: string[];
  /** Off means sold out. Nothing is deleted. */
  available: boolean;
  /** Optional. Without one, the list shows the item's first letter. */
  image?: ItemImage;
}

export interface OptionChoice {
  name: string;
  extraCents: number;
}

export interface OptionGroup {
  id: string;
  name: string;
  required: boolean;
  multiple: boolean;
  min: number;
  max: number;
  options: OptionChoice[];
}

export interface CatalogFile {
  id: string;
  fileName: string;
  sizeBytes: number;
  uploadedAt: number;
  active: boolean;
  /** Where to view it. Absent until the backend gives one. */
  url?: string;
}

export interface MenuData {
  items: MenuItem[];
  groups: OptionGroup[];
  categories: string[];
  catalogs: CatalogFile[];
}

/** What the forms send. No id means create. */
export type ItemInput = Omit<MenuItem, 'id'> & { id?: string };
export type GroupInput = Omit<OptionGroup, 'id'> & { id?: string };

export interface ImportResult {
  kind: 'menu' | 'groups';
  added: number;
  updated: number;
  errors: { row: number; message: string }[];
}
