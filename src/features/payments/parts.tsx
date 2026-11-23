import type { ReactNode } from 'react';

export function Figure({ label, value, tone, big }: { label: string; value: string; tone?: string; big?: boolean }) {
  return (
    <div>
      <div className="text-[13px] text-ink-soft">{label}</div>
      <div className={`font-sans font-bold tabular-nums ${big ? 'text-4xl leading-tight' : 'text-xl'}`} style={tone ? { color: tone } : undefined}>
        {value}
      </div>
    </div>
  );
}

export const Op = ({ children }: { children: string }) => (
  <span aria-hidden="true" className="text-2xl text-ink-muted">
    {children}
  </span>
);

export const FIELD = 'min-h-[44px] rounded-xl border border-line-strong bg-white px-3 text-sm font-medium';

/** A flat label and value pair for short facts. */
export function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs font-bold uppercase tracking-wider text-ink-muted">{label}</dt>
      <dd className="m-0 text-[15px] font-semibold">{children}</dd>
    </div>
  );
}
