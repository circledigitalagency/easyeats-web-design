import type { ItemImage } from './types';

export interface Placeholder {
  /** Stored on the item. Keep it stable: it is the file name too. */
  id: string;
  label: string;
}

/**
 * The pictures an item can pick from. Each one is public/menu-placeholders/<id>.png (304 x 272, the artwork
 * already carries its name). Add, remove or rename entries here to match the files.
 */
export const PLACEHOLDERS: Placeholder[] = [
  { id: 'pizza', label: 'Pizza' },
  { id: 'drinks', label: 'Drinks' },
  { id: 'salads', label: 'Salads' },
  { id: 'breakfast', label: 'Breakfast' },
  { id: 'sushi', label: 'Sushi' },
  { id: 'burgers', label: 'Burgers' },
  { id: 'mexican', label: 'Mexican' },
  { id: 'chicken', label: 'Chicken' },
  { id: 'sides', label: 'Sides' },
  { id: 'desserts', label: 'Desserts' },
  { id: 'seafood', label: 'Seafood' },
  { id: 'lunch', label: 'Lunch' },
  { id: 'dinner', label: 'Dinner' },
  { id: 'quickstop', label: 'Quickstop' },
  { id: 'milkshake', label: 'Milkshake' },
  { id: 'soft-drink', label: 'Soft Drink' },
  { id: 'fries', label: 'Fries' },
];

/** Ids saved before the artwork arrived, mapped to the closest picture. */
const LEGACY: Record<string, string> = { burger: 'burgers', drink: 'drinks', dessert: 'desserts', salad: 'salads', chips: 'fries', combo: 'lunch', wings: 'chicken', wrap: 'mexican', plain: 'lunch' };

export const findPlaceholder = (id: string): Placeholder | undefined => PLACEHOLDERS.find((p) => p.id === (LEGACY[id] ?? id));

/** The cream the artwork is drawn on, so a tile blends in where the picture does not fill it. */
export const PLACEHOLDER_BG = '#FDFCF8';

export const placeholderSrc = (id: string) => `/menu-placeholders/${findPlaceholder(id)?.id ?? id}.png`;

export const imageSrc = (image?: ItemImage): string | null => (!image ? null : image.kind === 'upload' ? image.url : placeholderSrc(image.id));
