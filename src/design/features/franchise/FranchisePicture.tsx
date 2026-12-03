import { useEffect, useState } from 'react';

/** Put your restaurant placeholder at public/franchise-placeholder.jpg (square works best). */
export const PLACEHOLDER_SRC = '/franchise-placeholder.jpg';

interface Props {
  src?: string;
  name: string;
  /** Size, e.g. "h-12 w-12". Always square. */
  className?: string;
}

/** The franchise picture cropped square, the placeholder when there is none, and a letter tile if even that file is missing. */
export default function FranchisePicture({ src, name, className = 'h-12 w-12' }: Props) {
  const shown = src ?? PLACEHOLDER_SRC;
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [shown]);
  if (!failed) return <img src={shown} alt="" loading="lazy" onError={() => setFailed(true)} className={`flex-none rounded-xl object-cover ${className}`} />;
  return (
    <span className={`flex flex-none items-center justify-center rounded-xl bg-brand-tint font-sans font-bold text-brand-deep ${className}`}>
      {name.trim().charAt(0).toUpperCase() || '?'}
    </span>
  );
}
