import { useState, type ReactNode } from 'react';
import { featureLabel, missingApis, overlaysHidden } from './featureApi';

interface Props {
  feature: string;
  /** Only these methods, for a part of a feature such as one modal. */
  only?: readonly string[];
  children: ReactNode;
}

/**
 * Wraps a screen or component that still runs on sample data. Draws a dashed outline and a small tag
 * that lists the endpoints the backend still has to provide. It never blocks the screen underneath.
 * When every method for it has a live implementation, it renders the children and nothing else.
 */
export default function ApiNeeded({ feature, only, children }: Props) {
  const [open, setOpen] = useState(false);
  const missing = missingApis(feature, only);
  if (missing.length === 0 || overlaysHidden()) return <>{children}</>;

  return (
    <div className="relative min-h-full" data-api-needed={feature}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30 border-2 border-dashed border-[#E0A24A]" />
      <div className="absolute right-3 top-3 z-40 flex flex-col items-end gap-2">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="inline-flex min-h-[32px] items-center gap-2 rounded-full bg-[#FEF0D3] px-3 text-[13px] font-bold text-[#7A3E06] shadow-card hover:bg-[#FCE3B4]"
        >
          <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#E0A24A]" />
          API needed · {missing.length}
        </button>
        {open && (
          <div role="dialog" aria-label={`APIs needed for ${featureLabel(feature)}`} className="w-[min(420px,calc(100vw-2rem))] rounded-2xl border border-[#E0A24A] bg-white p-4 shadow-pop">
            <p className="m-0 text-[15px] font-bold text-ink">{featureLabel(feature)}</p>
            <p className="m-0 mt-1 text-[13px] text-ink-soft">This screen is showing sample data. These calls are not connected yet.</p>
            <ul className="m-0 mt-3 flex max-h-[50vh] list-none flex-col gap-3 overflow-y-auto p-0">
              {missing.map(({ key, need }) => (
                <li key={key} className="flex flex-col gap-0.5">
                  <code className="break-all text-[13px] font-bold text-ink">
                    {need.method} {need.path}
                  </code>
                  <span className="text-[13px] text-ink-soft">{need.purpose}</span>
                  {need.existing && <span className="text-[12px] text-good">Backend already has: {need.existing}. Only the connection is missing.</span>}
                </li>
              ))}
            </ul>
            <p className="m-0 mt-3 border-t border-line-soft pt-3 text-[12px] text-ink-muted">
              Connect them in <code>src/design/integration/live/{feature}.ts</code>. This tag disappears when they are all connected.
            </p>
          </div>
        )}
      </div>
      {children}
    </div>
  );
}
