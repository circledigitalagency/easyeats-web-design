import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { reportsApi } from './api';
import { csv, downloadText, fulfilmentSummary, n } from './calc';
import { ACTION, Delta, Kpi, Loading, Reveal, Section, SortHead, type SortDir } from './parts';
import { SLOW_MIN, type Range } from './types';
import { useReport } from './useReport';
import { dash } from '../../integration/routes';

export default function SpeedTab({ ids, range }: { ids: string[]; range: Range }) {
  const { data, failed, retry } = useReport(() => reportsApi.fulfilment(ids, range), `${ids.join()}|${range}`);
  const [sort, setSort] = useState<{ key: 'total' | 'prep' | 'handoff'; dir: SortDir }>({ key: 'total', dir: 'asc' });
  const s = useMemo(() => (data ? fulfilmentSummary(data.rows) : null), [data]);
  if (!data || !s) return <Loading failed={failed} retry={retry} />;
  if (s.orders === 0) return <Section><p className="m-0 py-10 text-center text-sm text-ink-muted">No orders have been collected yet today, so there are no times to show.</p></Section>;
  const rows = [...data.rows].sort((a, b) => (a[sort.key] - b[sort.key]) * (sort.dir === 'asc' ? 1 : -1));
  const click = (key: typeof sort.key) => setSort((p) => ({ key, dir: p.key === key && p.dir === 'asc' ? 'desc' : 'asc' }));
  const diff = s.total - s.yesterday;
  const slow = s.hourly.map((v, i) => (v !== null && v > SLOW_MIN ? i : -1)).filter((i) => i >= 0);
  const hh = (i: number) => `${String(i).padStart(2, '0')}:00`;
  const slowText = slow.length ? `Orders take longest at ${slow.map(hh).join(', ').replace(/, ([^,]*)$/, ' and $1')}, when they pass ${SLOW_MIN} minutes.` : `No hour went over ${SLOW_MIN} minutes today.`;
  const slowest = [...data.rows].sort((a, b) => b.total - a.total)[0];
  // The scale grows with the data, so a 55 minute hour is never cut off. Never below 40, so a quiet day still looks quiet.
  const max = Math.max(40, Math.ceil((Math.max(0, ...s.hourly.filter((v): v is number => v !== null)) + 5) / 10) * 10);
  const share = (v: number) => (s.total > 0 ? (v / s.total) * 100 : 0);

  function exportCsv() {
    downloadText('order-fulfilment.csv', csv([['Location', 'Total (min)', 'Prep (min)', 'Handoff (min)', 'Orders'], ...data!.rows.map((r) => [r.name, r.total, r.prep, r.handoff, r.orders])]));
  }

  return (
    <>
      <Section aside={<button type="button" onClick={exportCsv} className={ACTION}>Export CSV</button>}>
        <div className="grid gap-3 sm:grid-cols-3">
          <Kpi label="Average time" testId="total" value={s.total.toFixed(1)} note="min">
            <p className="m-0 text-[13px] leading-snug text-ink-muted">From the moment you accept an order to the moment it is collected.</p>
            {/* Down is good for time (BRULE-ANL-013). Arrow plus words, never colour alone. */}
            <Delta value={diff} unit=" min" suffix="vs yesterday" goodWhenUp={false} />
          </Kpi>
          <Kpi label="Preparing the order" value={s.prep.toFixed(1)} note="min">
            <Delta value={s.prep - s.yesterdayPrep} unit=" min" goodWhenUp={false} suffix="vs yesterday" />
          </Kpi>
          <Kpi label="Waiting to be handed over" value={s.handoff.toFixed(1)} note="min">
            <Delta value={s.handoff - s.yesterdayHandoff} unit=" min" goodWhenUp={false} suffix="vs yesterday" />
          </Kpi>
        </div>
      </Section>

      <Section title="Where the time goes">
        <div className="flex h-3 overflow-hidden rounded-full bg-[#EDE7DD]" role="img" aria-label={`${s.prep.toFixed(1)} minutes preparing, ${s.handoff.toFixed(1)} minutes waiting to be handed over`}>
          <span style={{ width: `${share(s.prep)}%`, backgroundColor: '#F28C28' }} />
          <span style={{ width: `${share(s.handoff)}%`, backgroundColor: '#2E241C' }} />
        </div>
        <div className="flex flex-wrap gap-x-8 gap-y-1 text-sm text-ink-soft">
          <span className="inline-flex items-center gap-2"><span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-brand" />Preparing <b className="tabular-nums text-ink">{Math.round((s.prep / s.total) * 100)}%</b></span>
          <span className="inline-flex items-center gap-2"><span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-[#2E241C]" />Waiting to be handed over <b className="tabular-nums text-ink">{Math.round((s.handoff / s.total) * 100)}%</b></span>
        </div>
      </Section>

      <Section title="When you are slowest today">
        <div className="relative">
        <div className="flex h-[170px] items-end gap-1" role="img" aria-label={slowText}>
          {s.hourly.map((v, i) => (
            <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
              {v !== null && v > SLOW_MIN && <span className="text-[10px] font-bold tabular-nums text-[#C62828]">{Math.round(v)}</span>}
              <span className="w-full rounded-t-md" style={{ height: v === null ? 0 : `${(v / max) * 100}%`, backgroundColor: v !== null && v > SLOW_MIN ? '#EF4444' : '#DDD6CB' }} />
            </div>
          ))}
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 border-t border-dashed border-[#E0A29B]" style={{ bottom: `${(SLOW_MIN / max) * 100}%` }}>
          <span className="absolute right-0 -top-5 text-[11px] font-semibold text-[#A33A30]">{SLOW_MIN} min</span>
        </div>
        </div>
        <div className="flex gap-1 text-[10px] font-semibold text-ink-muted" aria-hidden="true">
          {s.hourly.map((_, i) => (
            <span key={i} className="flex-1 text-center">{i % 3 === 0 ? String(i).padStart(2, '0') : ''}</span>
          ))}
        </div>
        <div className="flex flex-wrap gap-4 text-xs text-ink-muted">
          <span><span aria-hidden="true" className="mr-1 inline-block h-2.5 w-2.5 rounded-xs bg-[#DDD6CB]" />Under {SLOW_MIN} min</span>
          <span><span aria-hidden="true" className="mr-1 inline-block h-2.5 w-2.5 rounded-xs bg-[#EF4444]" />Over {SLOW_MIN} min, number shown</span>
        </div>
        <p className="m-0 rounded-xl bg-page px-4 py-3 text-sm text-ink-soft">
          {slowText} {data.rows.length > 1 ? `${slowest.name} is your slowest store at ${slowest.total} minutes.` : ''}{' '}
          <Link to={dash("/orders")} className="font-bold text-brand-deep hover:underline">View active orders →</Link>
        </p>
        {data.rows.length > 1 && (
          <Reveal openLabel="See each location" closeLabel="Hide locations">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-line">
                  <SortHead label="Location" active={false} dir="asc" />
                  <SortHead label="Total" active={sort.key === 'total'} dir={sort.dir} onSort={() => click('total')} align="right" />
                  <SortHead label="Prep" active={sort.key === 'prep'} dir={sort.dir} onSort={() => click('prep')} align="right" />
                  <SortHead label="Handoff" active={sort.key === 'handoff'} dir={sort.dir} onSort={() => click('handoff')} align="right" />
                  <SortHead label="Orders" active={false} dir="asc" align="right" />
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.storeId} className="border-b border-line-soft">
                    <td className="px-3 py-3 font-semibold">{r.name}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{r.total} min</td>
                    <td className="px-3 py-3 text-right tabular-nums">{r.prep} min</td>
                    <td className="px-3 py-3 text-right tabular-nums">{r.handoff} min</td>
                    <td className="px-3 py-3 text-right tabular-nums">{n(r.orders)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Reveal>
        )}
      </Section>
    </>
  );
}
