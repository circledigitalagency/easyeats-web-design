import type { ReactNode } from 'react';
import Icon from '../../components/Icon';

interface Props {
  label: string;
  value: ReactNode;
  caption: string;
  /** Tailwind class for the 3px top border, e.g. border-t-brand */
  accent: string;
  footer?: ReactNode;
  /** A small status chip beside the label, e.g. "Critical". */
  badge?: ReactNode;
  /** Daily values drawn as a small line at the bottom of the card. */
  spark?: number[];
  sparkColour?: string;
  /** Under the value, before the change: the ticket target and its bar. */
  extra?: ReactNode;
  /** This card's analytics are showing below. */
  selected?: boolean;
  onSelect?: () => void;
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

/** A line of the daily values. Flat when there is nothing to draw. */
export function Spark({ values, colour }: { values: number[]; colour: string }) {
  const v = values.length > 1 ? values : [0, 0];
  const max = Math.max(...v);
  const min = Math.min(...v);
  const span = max - min || 1;
  const pts = v.map((n, i) => `${((i / (v.length - 1)) * 100).toFixed(1)},${(28 - ((n - min) / span) * 24).toFixed(1)}`).join(' ');
  return (
    <svg viewBox="0 0 100 32" preserveAspectRatio="none" className="h-8 w-16 flex-none" aria-hidden="true">
      <polyline points={pts} fill="none" stroke={colour} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export default function KpiCard({ label, value, caption, accent, footer, badge, spark, sparkColour = '#3E9B4F', extra, selected, onSelect }: Props) {
  const head = (
    <>
      <span className="flex items-center justify-between gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
        {label}
        {badge}
      </span>
      <span className="font-sans text-[34px] font-bold leading-[1.1] tracking-tight">{value}</span>
    </>
  );
  const box = `flex flex-col gap-2 rounded-[18px] border border-t-[3px] bg-white p-5 text-left shadow-card transition-shadow ${accent} ${
    selected ? 'border-brand ring-2 ring-brand/40' : 'border-line'
  } ${onSelect ? 'cursor-pointer hover:shadow-pop' : ''}`;
  return (
    <article className={box} onClick={onSelect}>
      {onSelect ? (
        <button
          type="button"
          aria-pressed={!!selected}
          aria-label={`${label}: show analytics`}
          onClick={(e) => {
            e.stopPropagation();
            onSelect();
          }}
          className="flex flex-col gap-2 bg-transparent p-0 text-left"
        >
          {head}
        </button>
      ) : (
        head
      )}
      <span className="text-[13px] text-ink-muted">{caption}</span>
      {extra}
      {(footer || spark) && (
        <div className="mt-auto flex items-end justify-between gap-3 pt-1">
          <span className="flex min-w-0 flex-col">{footer}</span>
          {spark && <Spark values={spark} colour={sparkColour} />}
        </div>
      )}
    </article>
  );
}
