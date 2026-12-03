import { useEffect, useState } from 'react';
import type { PromoImage, PromoType } from './types';

export interface Preset {
  id: string;
  label: string;
  /** Gradient used by the stand-in tile while the real file is missing. */
  from: string;
  to: string;
  glyph: string;
}

/**
 * The ready-made pictures. Put one square file per entry in public/promo-presets/<id>.jpg (1080 x 1080, the same square WhatsApp shows). They are shown small in the picker.
 * Until a file exists, a generated tile stands in. Add, remove or rename entries to match your artwork.
 */
export const PRESETS: Preset[] = [
  { id: 'generic', label: 'Promotions', from: '#FFFDF9', to: '#FFFDF9', glyph: '%' },
  { id: 'percentage', label: '% Discount', from: '#FFFDF9', to: '#FFFDF9', glyph: '%' },
  { id: 'coupon', label: 'Coupon Code', from: '#FFFDF9', to: '#FFFDF9', glyph: 'CODE' },
  { id: 'buy-x-get-y', label: 'BOGO', from: '#FFFDF9', to: '#FFFDF9', glyph: '1+1' },
  { id: 'happy-hour', label: 'Happy Hour', from: '#FFFDF9', to: '#FFFDF9', glyph: '12' },
];

/** The picture each type starts with. */
export const TYPE_PRESET: Record<PromoType, PromoImage> = {
  Percentage: { kind: 'preset', id: 'percentage' },
  'Happy Hour': { kind: 'preset', id: 'happy-hour' },
  Coupon: { kind: 'preset', id: 'coupon' },
  'Buy X Get Y': { kind: 'preset', id: 'buy-x-get-y' },
};

export const presetSrc = (id: string) => `/promo-presets/${id}.jpg`;

const tile = (p: Preset) =>
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p.from}"/><stop offset="1" stop-color="${p.to}"/></linearGradient></defs><rect width="240" height="240" fill="url(#g)"/><text x="120" y="150" font-size="64" text-anchor="middle" fill="#14110E" opacity="0.75" font-family="sans-serif" font-weight="800">${p.glyph}</text></svg>`,
  );

export const imageUrl = (img?: PromoImage) => (!img ? undefined : img.kind === 'upload' ? img.url : presetSrc(img.id));

interface Props {
  image?: PromoImage;
  /** Size classes, for example "h-24 w-44". */
  className?: string;
  }

/** The picture, with the generated tile when a preset file is missing. Decorative: the promotion name sits beside it. */
export default function PromoPicture({ image, className = '' }: Props) {
  const src = imageUrl(image);
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  const shape = 'aspect-square';
  if (!src) return null;
  if (image?.kind === 'preset' && failed) {
    const p = PRESETS.find((x) => x.id === image.id);
    if (p) return <img src={tile(p)} alt="" className={`${shape} rounded-xl object-cover ${className}`} />;
  }
  return <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} className={`${shape} rounded-xl object-cover ${className}`} />;
}
