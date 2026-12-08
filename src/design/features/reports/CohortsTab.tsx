import { useMemo, useState } from 'react';
import { reportsApi } from './api';
import { cohortSummary, csv, downloadText, monthLabel, n } from './calc';
import { ACTION, Kpi, Loading, Section, Segmented } from './parts';
import type { Acquisition } from './types';
import { useReport } from './useReport';

const ACQ: [Acquisition, string][] = [
  ['all', 'All new customers'],
  ['promo', 'First order with a promotion'],
  ['full', 'First order at full price'],
];
const LATER = ['1 month later', '2 months later', '3 months later', '4 months later', '5 months later'];

/** Cell colour only supports the number, which is always printed (FR-404). */
const tint = (pct: number) => `rgba(242, 140, 40, ${Math.min(0.62, 0.06 + (pct / 60) * 0.56)})`;

export default function CohortsTab({ ids }: { ids: string[] }) {
  const [acq, setAcq] = useState<Acquisition>('all');
  const { data, failed, retry } = useReport(() => reportsApi.cohorts(ids, acq), `${ids.join()}|${acq}`);
  const s = useMemo(() => (data ? cohortSummary(data.cohorts) : null), [data]);
  if (!data || !s) return <Loading failed={failed} retry={retry} />;
  if (data.cohorts.every((c) => !c.size))
    return (
      <Section>
        <p className="m-0 py-10 text-center text-sm text-ink-muted">No first-time customers yet. Cohorts appear here once customers start ordering.</p>
      </Section>
    );

  const insight = s.best && s.worst && s.best.month !== s.worst.month
    ? `${monthLabel(s.best.month)} customers came back the most (${(s.rate(s.best, 0) as number).toFixed(1)}% ordered again the next month). ${monthLabel(s.worst.month)} came back the least (${(s.rate(s.worst, 0) as number).toFixed(1)}%).`
    : 'More months of orders are needed before the groups can be compared.';

  function exportCsv() {
    downloadText('cohorts.csv', csv([['First order month', 'New customers', ...LATER.map((l) => `Ordered again ${l} (%)`)], ...data!.cohorts.map((c) => [monthLabel(c.month), c.size, ...c.again.map((_, k) => (s!.rate(c, k) == null ? '' : (s!.rate(c, k) as number).toFixed(1)))])]));
  }

  // average curve, 5 points
  const X0 = 50, X1 = 850, Y0 = 24, Y1 = 170;
  const known = s.curve.filter((v): v is number => v != null);
  const hi = Math.max(40, Math.ceil((Math.max(...known, 0) + 6) / 10) * 10);
  const px = (i: number) => X0 + (i / 4) * (X1 - X0);
  const py = (v: number) => Y1 - (v / hi) * (Y1 - Y0);

  return (
    <>
      <Section>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Segmented label="How they first ordered" value={acq} options={ACQ} onChange={setAcq} />
          <button type="button" onClick={exportCsv} className={ACTION}>Export CSV</button>
        </div>
        <Kpi label="Came back the next month" testId="month1" value={s.avgMonth1 == null ? '—' : `${s.avgMonth1.toFixed(1)}%`} note="ordered again the month after their first order">
          <p className="m-0 text-[13px] text-ink-muted">Average of the last {s.total} months of first-time customers, grouped by when they first ordered.</p>
        </Kpi>
      </Section>

      <Section title="How quickly customers drop off">
        <svg viewBox="0 0 900 210" role="img" aria-label={`Share of first-time customers still ordering: ${s.curve.map((v, i) => (v == null ? '' : `${LATER[i]} ${v.toFixed(0)} percent`)).filter(Boolean).join(', ')}`} className="h-auto w-full">
          {[0, hi / 2, hi].map((v) => (
            <g key={v}>
              <line x1={X0} x2={X1} y1={py(v)} y2={py(v)} stroke="#E6DFD3" />
              <text x={X0 - 8} y={py(v) + 4} textAnchor="end" fontSize="12" fill="#6F655A">{Math.round(v)}%</text>
            </g>
          ))}
          <polyline fill="none" stroke="#F28C28" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" points={s.curve.map((v, i) => (v == null ? '' : `${px(i)},${py(v)}`)).filter(Boolean).join(' ')} />
          {s.curve.map((v, i) =>
            v == null ? null : (
              <g key={i}>
                <circle cx={px(i)} cy={py(v)} r="5" fill="#F28C28" />
                <text x={px(i)} y={py(v) - 10} textAnchor="middle" fontSize="12" fontWeight="700" fill="#2B241D">{v.toFixed(0)}%</text>
              </g>
            ),
          )}
          {LATER.map((l, i) => (
            <text key={l} x={px(i)} y={200} textAnchor="middle" fontSize="12" fill="#6F655A">{l.replace(' later', '')}</text>
          ))}
        </svg>
        <p className="m-0 text-[13px] text-ink-muted">Share of a month's first-time customers who ordered again, months after their first order. Most customers who stay past month two tend to keep ordering.</p>
      </Section>

      <Section title="By first-order month">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-separate border-spacing-y-1 text-sm">
            <thead>
              <tr className="text-xs font-bold uppercase tracking-wide text-ink-muted">
                <td colSpan={2} />
                <th scope="colgroup" colSpan={5} className="border-b border-line px-1 pb-1.5 text-center">Ordered again, months after the first order</th>
              </tr>
              <tr className="text-xs font-bold uppercase tracking-wide text-ink-muted">
                <th scope="col" className="px-3 py-2 text-left">First ordered</th>
                <th scope="col" className="px-3 py-2 text-right">New customers</th>
                {LATER.map((l, i) => (
                  <th key={l} scope="col" className="px-1 py-2 text-center">{i + 1} {i ? 'months' : 'month'}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.cohorts.map((c) => (
                <tr key={c.month} data-testid={`cohort-${c.month}`}>
                  <th scope="row" className="px-3 py-1 text-left font-semibold">{monthLabel(c.month)}</th>
                  <td className="px-3 py-1 text-right tabular-nums">{n(c.size)}</td>
                  {c.again.map((_, k) => {
                    const p = s.rate(c, k);
                    return p == null ? (
                      <td key={k} className="px-1 py-1 text-center text-ink-muted" title="Not yet, this month has not happened"><span aria-label="Not yet">–</span></td>
                    ) : (
                      <td key={k} className="px-1 py-1">
                        <span className="flex h-10 items-center justify-center rounded-lg font-bold tabular-nums" style={{ backgroundColor: tint(p) }} title={`${n(c.again[k] as number)} of ${n(c.size)} customers`}>{p.toFixed(0)}%</span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="m-0 rounded-xl bg-page px-4 py-3 text-sm text-ink-soft">{insight}</p>
      </Section>
    </>
  );
}
