import { useState, type ReactNode } from 'react';
import { backendChanges, featureLabel, missingApis, overlaysHidden } from './featureApi';

interface Props {
  feature: string;
  /** Only these methods, for a part of a feature such as one modal. */
  only?: readonly string[];
  children: ReactNode;
}

/**
 * Wraps a screen or component that still runs on sample data. Draws a dashed outline and a small tag
 * that lists the endpoints the backend still has to provide (the ones their backend does not have).
 * Calls their backend already has, but that are not connected in code yet, are kept out of that list: a grey
 * "Sample data" tag marks the screen and a folded note lists them for whoever does the connecting.
 * When every method for it has a live implementation, it renders the children and nothing else.
 */
export default function ApiNeeded({ feature, only, children }: Props) {
  const [open, setOpen] = useState(false);
  const all = missingApis(feature, only);
  const missing = all.filter((m) => !m.need.existing); // the backend has to build these
  const toConnect = all.filter((m) => m.need.existing); // the backend has these, the code does not call them yet
  const changes = backendChanges(feature, only); // connected, but the backend has to change
  if ((all.length === 0 && changes.length === 0) || overlaysHidden()) return <>{children}</>;
  const needsBackend = missing.length + changes.length > 0;

  return (
    <div className="relative min-h-full" data-api-needed={feature}>
      <div aria-hidden="true" className={`pointer-events-none absolute inset-0 z-30 border-2 border-dashed ${needsBackend ? 'border-[#E0A24A]' : 'border-line-strong'}`} />
      <div className="absolute right-3 top-3 z-40 flex flex-col items-end gap-2">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className={`inline-flex min-h-[32px] items-center gap-2 rounded-full px-3 text-[13px] font-bold shadow-card ${needsBackend ? 'bg-[#FEF0D3] text-[#7A3E06] hover:bg-[#FCE3B4]' : 'bg-page text-ink-soft hover:bg-line-soft'}`}
        >
          <span aria-hidden="true" className={`h-2 w-2 rounded-full ${needsBackend ? 'bg-[#E0A24A]' : 'bg-ink-muted'}`} />
          {needsBackend ? `API needed · ${missing.length + changes.length}` : 'Sample data'}
        </button>
        {open && (
          <div role="dialog" aria-label={`APIs needed for ${featureLabel(feature)}`} className="w-[min(420px,calc(100vw-2rem))] rounded-2xl border border-[#E0A24A] bg-white p-4 shadow-pop">
            <p className="m-0 text-[15px] font-bold text-ink">{featureLabel(feature)}</p>
            <p className="m-0 mt-1 text-[13px] text-ink-soft">
              {needsBackend ? (missing.length > 0 ? 'Part of this screen is showing sample data. The backend does not have these calls yet.' : 'This screen is connected, but the backend has to change before all of it works.') : 'Part of this screen is showing sample data. Their backend has the calls, they are not connected in code yet.'}
            </p>
            <ul className="m-0 mt-3 flex max-h-[50vh] list-none flex-col gap-3 overflow-y-auto p-0">
              {missing.map(({ key, need }) => (
                <li key={key} className="flex flex-col gap-0.5">
                  <code className="break-all text-[13px] font-bold text-ink">
                    {need.method} {need.path}
                  </code>
                  <span className="text-[13px] text-ink-soft">{need.purpose}</span>
                </li>
              ))}
            </ul>
            {changes.length > 0 && (
              <ul className="m-0 mt-3 flex list-none flex-col gap-3 border-t border-line-soft p-0 pt-3">
                {changes.map(({ key, need }) => (
                  <li key={key} className="flex flex-col gap-0.5">
                    <span className="text-[11px] font-bold uppercase tracking-wide text-[#7A3E06]">Backend change needed</span>
                    <code className="break-all text-[13px] font-bold text-ink">
                      {need.method} {need.path}
                    </code>
                    <span className="text-[13px] text-ink-soft">{need.change}</span>
                  </li>
                ))}
              </ul>
            )}
            {toConnect.length > 0 && (
              <details className="mt-3 text-[12px] text-ink-muted">
                <summary className="cursor-pointer font-semibold">Already in their backend, not connected yet ({toConnect.length})</summary>
                <ul className="m-0 mt-2 flex list-none flex-col gap-1.5 p-0">
                  {toConnect.map(({ key, need }) => (
                    <li key={key}>
                      <code className="break-all">{need.existing}</code> · {need.purpose}
                    </li>
                  ))}
                </ul>
              </details>
            )}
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
