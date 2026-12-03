import type { ReactNode } from 'react';
import Icon from '../../components/Icon';

interface Props {
  label: string;
  value: ReactNode;
  caption: string;
  /** Tailwind class for the 3px top border, e.g. border-t-brand */
  accent: string;
  footer: ReactNode;
}

/** Change against the previous period. Down is drawn as a warning, never as good news. */
export function Trend({ change }: { change?: number }) {
  if (change === undefined || change === null || Number.isNaN(Number(change))) return null;
  const n = Number(change);
  const text = `${Math.abs(n).toFixed(1).replace(/\.0$/, '')}% vs prev. period`;
  if (n < 0) return <WarnChip text={`Down ${text}`} />;
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-good">
      <Icon name="arrowUp" size={14} strokeWidth={2.6} />
      {text}
    </span>
  );
}

export function WarnChip({ text }: { text: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-warn-tint px-2.5 py-1 text-[13px] font-semibold text-warn-fg">
      <Icon name="warning" size={13} strokeWidth={2.4} />
      {text}
    </span>
  );
}

export default function KpiCard({ label, value, caption, accent, footer }: Props) {
  return (
    <article className={`flex flex-col gap-2 rounded-[18px] border border-line border-t-[3px] bg-white p-5 shadow-card ${accent}`}>
      <span className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">{label}</span>
      <span className="font-sans text-[38px] font-bold leading-[1.1] tracking-tight">{value}</span>
      <span className="text-[13px] text-ink-muted">{caption}</span>
      {footer}
    </article>
  );
}
