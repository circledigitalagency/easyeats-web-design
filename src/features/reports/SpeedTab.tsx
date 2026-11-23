import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { reportsApi } from './api';
import { csv, downloadText, fulfilmentSummary, n } from './calc';
import { ACTION, Delta, Loading, Reveal, Section, SortHead, type SortDir } from './parts';
import { SLOW_MIN, type Range } from './types';
import { useReport } from './useReport';

export default function SpeedTab({ ids, range }: { ids: string[]; range: Range }) {
  const { data, failed, retry } = useReport(() => reportsApi.fulfilment(ids, range), `${ids.join()}|${range}`);
  const [sort, setSort] = useState<{ key: 'total' | 'prep' | 'handoff'; dir: SortDir }>({ key: 'total', dir: 'asc' });
  const s = useMemo(() => (data ? fulfilmentSummary(data.rows) : null), [data]);
  if (!data || !s) return <Loading failed={failed} retry={retry} />;
  const rows = [...data.rows].sort((a, b) => (a[sort.key] - b[sort.key]) * (sort.dir === 'asc' ? 1 : -1));
  const click = (key: typeof sort.key) => setSort((p) => ({ key, dir: p.key === key && p.dir === 'asc' ? 'desc' : 'asc' }));
  const diff = s.total - s.yesterday;
  const slow = s.hourly.map((v, i) => (v !== null && v > SLOW_MIN ? i : -1)).filter((i) => i >= 0);
  const hh = (i: number) => `${String(i).padStart(2, '0')}:00`;
  const slowText = slow.length ? `Orders take longest at ${slow.map(hh).join(', ').replace(/, ([^,]*)$/, ' and $1')}, when they pass ${SLOW_MIN} minutes.` : `No hour went over ${SLOW_MIN} minutes today.`;
  const slowest = [...data.rows].sort((a, b) => b.total - a.total)[0];
  const max = 40;

  function exportCsv() {
    downloadText('order-fulfilment.csv', csv([['Location', 'Total (min)', 'Prep (min)', 'Handoff (min)', 'Orders'], ...data!.rows.map((r) => [r.name, r.total, r.prep, r.handoff, r.orders])]));
  }

  return (
    <>
      <Section aside={<button type="button" onClick={exportCsv} className={ACTION}>Export CSV</button>}>
        <div className="flex flex-wrap items-end gap-x-10 gap-y-3">
          <div>
            <div className="flex items-baseline gap-2">
              <span data-testid="total" className="font-sans text-4xl font-bold leading-none tabular-nums">{s.total.toFixed(1)}</span>
              <span className="text-sm text-ink-soft">min on average</span>
            </div>
            <p className="m-0 mt-2 text-sm text-ink-muted">From the moment you accept an order to the moment it is collected.</p>
          </div>
          {/* Down is good for time (BRULE-ANL-013). Arrow plus words, never colour alone. */}
          <span className={`text-sm font-bold ${diff <= 0 ? 'text-[#1F7A3A]' : 'text-[#C62828]'}`}>
            {diff <= 0 ? '▼' : '▲'} {Math.abs(diff).toFixed(1)} min {diff <= 0 ? 'faster' : 'slower'} than yesterday
          </span>
        </div>
      </Section>

      <Section title="Where the time goes">
        <div className="flex h-3 overflow-hidden rounded-full bg-[#EDE7DD]" role="img" aria-label={`${s.prep.toFixed(1)} minutes preparing, ${s.handoff.toFixed(1)} minutes waiting to be handed over`}>
          <span style={{ width: `${(s.prep / s.total) * 100}%`, backgroundColor: '#F28C28' }} />
          <span style={{ width: `${(s.handoff / s.total) * 100}%`, backgroundColor: '#3B82F6' }} />
        </div>
        <div className="grid gap-4 text-sm sm:grid-cols-2">
          <div className="flex flex-col gap-0.5">
            <span><b className="font-sans text-lg tabular-nums">{s.prep.toFixed(1)} min</b> <span className="text-ink-soft">preparing the order</span></span>
            <Delta value={s.prep - s.yesterdayPrep} unit=" min" goodWhenUp={false} suffix="vs yesterday" />
          </div>
          <div className="flex flex-col gap-0.5">
            <span><b className="font-sans text-lg tabular-nums">{s.handoff.toFixed(1)} min</b> <span className="text-ink-soft">waiting to be handed over</span></span>
            <Delta value={s.handoff - s.yesterdayHandoff} unit=" min" goodWhenUp={false} suffix="vs yesterday" />
          </div>
        </div>
      </Section>

      <Section title="When you are slowest today">
        <div className="flex h-[150px] items-end gap-1" role="img" aria-label={slowText}>
          {s.hourly.map((v, i) => (
            <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
              {v !== null && v > SLOW_MIN && <span className="text-[10px] font-bold tabular-nums text-[#C62828]">{Math.round(v)}</span>}
              <span className="w-full rounded-t" style={{ height: v === null ? 0 : `${(v / max) * 100}%`, backgroundColor: v !== null && v > SLOW_MIN ? '#EF4444' : '#DDD6CB' }} />
            </div>
          ))}
        </div>
        <div className="flex gap-1 text-[10px] font-semibold text-ink-muted" aria-hidden="true">
          {s.hourly.map((_, i) => (
            <span key={i} className="flex-1 text-center">{i % 3 === 0 ? String(i).padStart(2, '0') : ''}</span>
          ))}
        </div>
        <div className="flex flex-wrap gap-4 text-xs text-ink-muted">
          <span><span aria-hidden="true" className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-[#DDD6CB]" />Under {SLOW_MIN} min</span>
          <span><span aria-hidden="true" className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-[#EF4444]" />Over {SLOW_MIN} min, number shown</span>
        </div>
        <p className="m-0 rounded-xl bg-page px-4 py-3 text-sm text-ink-soft">
          {slowText} {data.rows.length > 1 ? `${slowest.name} is your slowest store at ${slowest.total} minutes.` : ''}{' '}
          <Link to="/transactions" className="font-bold text-brand-deep hover:underline">View active orders →</Link>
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
