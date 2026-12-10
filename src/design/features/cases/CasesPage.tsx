import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import NewCaseModal from './NewCaseModal';
import PageHeader from '../../components/PageHeader';
import { useStore } from '../../components/StoreContext';
import Notice from '../../components/ui/Notice';
import { casesApi } from './api';
import { StatusChip } from './parts';
import { dateText, NEEDS_YOU, STATUS, STILL_OPEN, type SupportCase } from './types';
import { dash } from '../../integration/routes';
import { Pager, usePaged } from '../../components/ui/Pager';

type Tab = 'all' | 'needs' | 'open' | 'closed';
type Sort = 'updated' | 'created';
const TABS: [Tab, string][] = [
  ['all', 'All'],
  ['needs', 'Needs you'],
  ['open', 'Open'],
  ['closed', 'Closed'],
];
const inTab = (c: SupportCase, t: Tab) => t === 'all' || (t === 'needs' ? NEEDS_YOU.includes(c.status) : t === 'open' ? STILL_OPEN.includes(c.status) : c.status === 'closed');

/** Your conversations with the EasyEats team, for the store you have picked. */
export default function CasesPage() {
  const { store } = useStore();
  const [data, setData] = useState<SupportCase[] | null>(null);
  const [error, setError] = useState(false);
  const [tab, setTab] = useState<Tab>('all');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<Sort>('updated');
  const [creating, setCreating] = useState(false);

  const load = () => {
    setData(null);
    setError(false);
    casesApi.list(store.id).then(setData, () => setError(true));
  };
  useEffect(load, [store.id]);

  const count = (t: Tab) => (data ?? []).filter((c) => inTab(c, t)).length;
  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (data ?? [])
      .filter((c) => inTab(c, tab) && (!needle || `${c.title} ${c.ref}`.toLowerCase().includes(needle)))
      .sort((a, b) => (sort === 'updated' ? b.updatedAt.localeCompare(a.updatedAt) : b.createdAt.localeCompare(a.createdAt)));
  }, [data, tab, q, sort]);
  const paged = usePaged(rows, `${tab}|${q}|${sort}`);
  const needs = count('needs');

  return (
    <>
      <PageHeader title="Support" description={`${store.name}. Ask the EasyEats team for help. We usually reply within one business day.`}>
        <span className="flex-1" />
        <button type="button" onClick={() => setCreating(true)} className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-brand px-5 text-[15px] font-bold text-brand-ink hover:bg-[#D9731A]">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
          New case
        </button>
      </PageHeader>

      <div className="flex flex-col gap-5 px-4 py-6 sm:px-8">
        {error && (
          <Notice>
            We could not load your cases.{' '}
            <button type="button" onClick={load} className="font-bold underline">
              Try again
            </button>
          </Notice>
        )}
        {needs > 0 && tab !== 'needs' && (
          <div role="status" className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-[14px] bg-warn-tint px-4 py-2 text-sm font-medium text-st-incoming-fg">
            <span>
              {needs} {needs === 1 ? 'case needs' : 'cases need'} something from you.
            </span>
            <button type="button" onClick={() => setTab('needs')} className="min-h-[44px] text-sm font-bold underline">
              Show {needs === 1 ? 'it' : 'them'}
            </button>
          </div>
        )}

        {!data ? (
          <p className="py-16 text-center text-sm text-ink-muted">{error ? '' : 'Loading your cases…'}</p>
        ) : data.length === 0 ? (
          <div className="flex flex-col items-center gap-3.5 rounded-2xl border border-dashed border-[#D9D1C5] bg-white px-6 py-16 text-center">
            <h2 className="m-0 font-heading text-[22px] font-normal">No cases yet</h2>
            <p className="m-0 max-w-[380px] text-sm text-ink-muted">Something not working, or a question about your account? Start a case and the team will get back to you.</p>
            <button type="button" onClick={() => setCreating(true)} className="inline-flex min-h-[48px] items-center rounded-xl bg-brand px-6 text-[15px] font-bold text-brand-ink hover:bg-[#D9731A]">
              Start your first case
            </button>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div role="tablist" aria-label="Status" className="flex flex-wrap gap-1.5">
                {TABS.map(([k, label]) => (
                  <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`min-h-[44px] rounded-full px-5 text-sm font-semibold ${tab === k ? 'bg-brand-ink text-white' : 'text-ink-soft hover:bg-white'}`}>
                    {label} <span className={`ml-1 tabular-nums ${tab === k ? 'text-side-text' : 'text-ink-muted'}`}>{count(k)}</span>
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input type="search" aria-label="Search cases" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Title or reference" className="min-h-[44px] w-full rounded-xl border border-line-strong bg-white px-3 text-sm sm:w-[220px]" />
                <select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="min-h-[44px] rounded-xl border border-line-strong bg-white px-3 text-sm font-medium">
                  <option value="updated">Recently updated</option>
                  <option value="created">Newest first</option>
                </select>
              </div>
            </div>

            <ul aria-label="Cases" className="m-0 list-none overflow-hidden rounded-2xl border border-line bg-white p-0">
              {rows.length === 0 && <li className="px-5 py-10 text-center text-sm text-ink-muted">{q ? 'No case matches that search.' : 'Nothing here.'}</li>}
              {paged.shown.map((c) => (
                <li key={c.id} className="border-t border-line-soft first:border-t-0" style={{ boxShadow: `inset 6px 0 0 ${STATUS[c.status].bar}` }}>
                  <Link to={dash(`/cases/${c.id}`)} className="group flex items-center gap-4 py-4 pl-7 pr-5 hover:bg-[#FBF9F6]">
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                        <span className="text-[15px] font-bold">{c.title}</span>
                        <StatusChip status={c.status} />
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 text-[13px] text-ink-muted">
                        <span className="font-mono">{c.ref}</span>
                        <span aria-hidden="true">·</span>
                        <span>{c.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>Updated {dateText(c.updatedAt)}</span>
                      </div>
                      <p className="m-0 truncate text-sm text-ink-soft">
                        <b className="font-semibold">{c.preview.by}:</b> {c.preview.text}
                      </p>
                    </div>
                    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="flex-none text-ink-muted group-hover:text-ink">
                      <path d="M9 6l6 6-6 6" />
                    </svg>
                  </Link>
                </li>
              ))}
            </ul>
            {rows.length > 0 && <Pager page={paged.page} pageSize={paged.size} total={paged.total} noun="cases" onPage={paged.setPage} />}
          </>
        )}
      </div>
      {creating && <NewCaseModal onClose={() => setCreating(false)} />}
    </>
  );
}
