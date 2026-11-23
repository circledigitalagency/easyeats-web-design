import type { ItemImage } from './types';

export interface Placeholder {
  /** Stored on the item. Keep it stable: it is the file name too. */
  id: string;
  label: string;
  /** Background of the stand-in tile shown while a picture file is missing. */
  tint: string;
}

/**
 * The pictures an item can pick from. Put one file per entry in public/menu-placeholders/<id>.jpg
 * (square, about 600 x 600). Add, remove or rename entries here to match your artwork.
 */
export const PLACEHOLDERS: Placeholder[] = [
  { id: 'pizza', label: 'Pizza', tint: '#FDEBD6' },
  { id: 'burger', label: 'Burger', tint: '#FCE3C8' },
  { id: 'chicken', label: 'Chicken', tint: '#FBE7B5' },
  { id: 'wings', label: 'Wings', tint: '#F9D9C4' },
  { id: 'wrap', label: 'Wrap', tint: '#E7EFD3' },
  { id: 'chips', label: 'Chips', tint: '#FFF0B8' },
  { id: 'salad', label: 'Salad', tint: '#D9EBD3' },
  { id: 'dessert', label: 'Dessert', tint: '#F6DDE6' },
  { id: 'drink', label: 'Drink', tint: '#D8E8F6' },
  { id: 'combo', label: 'Combo', tint: '#EADCF3' },
  { id: 'plain', label: 'Plain', tint: '#E7E2DA' },
];

export const placeholderSrc = (id: string) => `/menu-placeholders/${id}.jpg`;

export const imageSrc = (image?: ItemImage): string | null => (!image ? null : image.kind === 'upload' ? image.url : placeholderSrc(image.id));
