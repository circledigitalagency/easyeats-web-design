import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import PageHeader from '../../components/PageHeader';
import { useStore } from '../../components/StoreContext';
import { todayISO } from '../promotions/dates';
import { lastMonths } from './calc';
import CohortsTab from './CohortsTab';
import RetentionTab from './RetentionTab';
import RevenueTab from './RevenueTab';
import SpeedTab from './SpeedTab';
import { RANGES, type Range } from './types';

type Tab = 'ret' | 'coh' | 'rev' | 'ful';
const TABS: [Tab, string][] = [
  ['ret', 'Customers'],
  ['coh', 'Cohorts'],
  ['rev', 'Money'],
  ['ful', 'Speed'],
];
const FIELD = 'min-h-[44px] rounded-xl border border-line-strong bg-white px-3 text-sm font-medium';

/** One question at a time. Each tab answers it first and keeps the detail behind "See each location". */
export default function ReportsPage() {
  const { stores } = useStore();
  const [params] = useSearchParams();
  const asked = params.get('tab');
  const [tab, setTab] = useState<Tab>(TABS.some(([k]) => k === asked) ? (asked as Tab) : 'ret');
  const [loc, setLoc] = useState('all');
  const [range, setRange] = useState<Range>('30d');
  const months = useMemo(() => lastMonths(todayISO()), []);
  const [month, setMonth] = useState(months[0]);
  const ids = loc === 'all' ? stores.map((s) => s.id) : [loc];
  const many = stores.length > 1;
  // FR-401, FR-450: the revenue card is monthly and the hourly chart is always today, so the range only drives Customers and Speed. Cohorts always look at the last six months.
  const usesRange = tab === 'ret' || tab === 'ful';

  return (
    <>
      <PageHeader title="Reports" description="How your customers, money and kitchen are doing. Worked out from completed orders.">
        {many ? (
          <label className="flex items-center gap-2 text-sm font-semibold">
            Location
            <select aria-label="Location" value={loc} onChange={(e) => setLoc(e.target.value)} className={FIELD}>
              <option value="all">All locations</option>
              {stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <span className="text-sm font-semibold text-ink-soft">{stores[0]?.name}</span>
        )}
      </PageHeader>

      <div className="flex flex-col gap-5 px-4 py-6 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line">
          <div role="tablist" aria-label="Report" className="flex gap-6">
            {TABS.map(([k, label]) => (
              <button key={k} type="button" role="tab" id={`tab-${k}`} aria-selected={tab === k} aria-controls="report-panel" onClick={() => setTab(k)} className={`-mb-px min-h-[44px] border-b-[3px] px-1 text-[15px] font-bold ${tab === k ? 'border-brand text-ink' : 'border-transparent text-ink-soft hover:text-ink'}`}>
                {label}
              </button>
            ))}
          </div>
          {usesRange && (
            <div role="group" aria-label="Date range" className="mb-2 flex gap-0.5 rounded-xl bg-[#EDE7DD] p-1">
              {RANGES.map(([k, label]) => (
                <button key={k} type="button" aria-pressed={range === k} onClick={() => setRange(k)} className={`min-h-[36px] rounded-lg px-3 text-[13px] font-semibold ${range === k ? 'bg-white text-ink shadow-xs' : 'text-ink-soft'}`}>
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div role="tabpanel" id="report-panel" aria-labelledby={`tab-${tab}`} className="overflow-hidden rounded-2xl border border-line bg-white">
          {tab === 'ret' && <RetentionTab ids={ids} range={range} onCohorts={() => setTab('coh')} />}
          {tab === 'coh' && <CohortsTab ids={ids} />}
          {tab === 'rev' && <RevenueTab ids={ids} month={month} months={months} onMonth={setMonth} />}
          {tab === 'ful' && <SpeedTab ids={ids} range={range} />}
        </div>
        {tab === 'ful' && <p className="m-0 text-[13px] text-ink-muted">The hourly chart always shows today, whichever dates you pick.</p>}
      </div>
    </>
  );
}
