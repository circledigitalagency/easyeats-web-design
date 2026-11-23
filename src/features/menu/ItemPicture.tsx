import { useEffect, useState } from 'react';
import { imageSrc, PLACEHOLDERS } from './placeholders';
import type { ItemImage } from './types';

interface Props {
  image?: ItemImage;
  /** Used for the first-letter fallback. The picture itself is decorative, the name sits beside it. */
  name: string;
  /** Size and text size, e.g. "h-11 w-11 text-lg". */
  className?: string;
}

/** The item's picture, or a tinted first-letter tile when there is none or the file is missing. A placeholder shows its own letter. */
export default function ItemPicture({ image, name, className = 'h-11 w-11' }: Props) {
  const src = imageSrc(image);
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);

  if (src && !failed) return <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} className={`flex-none rounded-xl object-cover ${className}`} />;

  const ph = image?.kind === 'placeholder' ? PLACEHOLDERS.find((p) => p.id === image.id) : undefined;
  const tint = ph?.tint;
  const letter = (ph?.label ?? name).trim().charAt(0).toUpperCase() || '?';
  return (
    <span style={tint ? { backgroundColor: tint } : undefined} className={`flex flex-none items-center justify-center rounded-xl font-sans font-bold text-brand-deep ${tint ? '' : 'bg-brand-tint'} ${className}`}>
      {letter}
    </span>
  );
}
