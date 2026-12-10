import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Icon from '../../components/Icon';
import PageHeader from '../../components/PageHeader';
import { useStore } from '../../components/StoreContext';
import Toast, { useToast } from '../../components/Toast';
import { Modal } from '../../components/ui/Dialog';
import { Pager, usePaged } from '../../components/ui/Pager';
import Notice from '../../components/ui/Notice';
import { useAuth } from '../auth/AuthContext';
import { promotionsApi } from './api';
import { csv, downloadText } from '../reports/calc';
import { formatDay, statusFor } from './dates';
import AnalyticsModal from './AnalyticsModal';
import PromotionsOverviewView from './PromotionsOverview';
import PromoPicture, { TYPE_PRESET } from './presets';
import { itemsText, STATUS_STYLE, tags } from './summary';
import { rand } from './AnalyticsModal';
import { AUDIENCE_LABEL, AUDIENCES, PROMO_STATUSES, PROMO_TYPES, PromotionError, type Actor, type Audience, type PromoStatus, type PromoType, type Promotion } from './types';
import { usePromotions } from './usePromotions';
import type { PromotionAnalytics } from './types';
import { dash } from '../../integration/routes';

type Tab = 'all' | PromoStatus;
const FIELD = 'min-h-[44px] rounded-xl border border-line-strong bg-white px-3 text-sm';
const ACTION = 'inline-flex min-h-[44px] items-center rounded-[10px] border border-[#D9D1C5] bg-white px-3.5 text-[13px] font-bold hover:bg-page';

export function useActor(): Actor {
  const { user } = useAuth();
  return { id: user!.id, name: `${user!.firstName} ${user!.surname}`, role: user!.role };
}

/** FR-235: the creator, or a franchise owner. */
export const canChange = (actor: Actor, p: Promotion) => actor.role === 'owner' || actor.role === 'admin' || p.createdBy.id === actor.id;

export default function PromotionsPage() {
  const { store } = useStore();
  const { can } = useAuth();
  const actor = useActor();
  const canManage = can('promotions.manage');
  const { data, error, reload } = usePromotions(store.id);
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [view, setView] = useState<'list' | 'analytics'>('list');
  const [tab, setTab] = useState<Tab>('all');
  const [type, setType] = useState<'all' | PromoType>('all');
  const [segment, setSegment] = useState<'all' | Audience>('all');
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [confirm, setConfirm] = useState<Promotion | null>(null);
  const [analyticsFor, setAnalyticsFor] = useState<Promotion | null>(null);
  const [exporting, setExporting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  // A save on the form sends us back with a message to show.
  useEffect(() => {
    const m = (location.state as { toast?: string } | null)?.toast;
    if (m) {
      toast.show(m);
      navigate(location.pathname, { replace: true, state: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  const all = data ?? [];
  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return all.filter((p) => {
      if (tab !== 'all' && p.status !== tab) return false;
      if (type !== 'all' && p.type !== type) return false;
      if (segment !== 'all' && p.audience !== segment) return false;
      if (needle && !`${p.name} ${p.type === 'Coupon' ? p.code : ''}`.toLowerCase().includes(needle)) return false; // FR-247
      if (from && p.end < from) return false;
      if (to && p.start > to) return false;
      return true;
    });
  }, [all, tab, type, segment, q, from, to]);
  const paged = usePaged(list, `${tab}|${type}|${segment}|${q}|${from}|${to}`);
  const count = (s: Tab) => all.filter((p) => s === 'all' || p.status === s).length;
  /** One row per promotion in the list you are looking at, with its results. */
  async function exportReport() {
    setExporting(true);
    try {
      const rows = await Promise.all(
        list.map(async (p) => {
          const a = await promotionsApi.analytics(store!.id, p.id).catch(() => null);
          return [p.name, p.type, statusFor(p), p.start, p.end, a?.redemptions ?? '', a ? a.redemptionRatePct.toFixed(1) : '', a ? (a.revenueCents / 100).toFixed(2) : '', a ? (a.discountCents / 100).toFixed(2) : '', a ? a.roiPct.toFixed(1) : ''];
        }),
      );
      downloadText(`promotions-report-${store!.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`, csv([['Promotion', 'Type', 'Status', 'Starts', 'Ends', 'Redemptions', 'Redemption rate (%)', 'Revenue (R)', 'Discount given (R)', 'ROI (%)'], ...rows]));
    } finally {
      setExporting(false);
    }
  }

  const filtered = tab !== 'all' || type !== 'all' || segment !== 'all' || q || from || to;
  const clear = () => (setTab('all'), setType('all'), setSegment('all'), setQ(''), setFrom(''), setTo(''));

  async function deactivate() {
    if (!confirm) return;
    setBusy(true);
    try {
      await promotionsApi.deactivate(store.id, actor, confirm.id);
      setConfirm(null);
      toast.show('Promotion deactivated.');
      await reload();
    } catch (e) {
      setConfirm(null);
      setProblem(e instanceof PromotionError && e.code === 'locked' ? 'That promotion has already ended, so it cannot be deactivated.' : 'We could not deactivate that promotion. Please try again.');
      await reload();
    } finally {
      setBusy(false);
    }
  }

  async function downloadCodes(p: Promotion) {
    try {
      const codes = await promotionsApi.downloadCodes(store.id, p.id);
      const url = URL.createObjectURL(new Blob([['code', ...codes].join('\n')], { type: 'text/csv' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `${p.name.replace(/\W+/g, '-').toLowerCase()}-codes.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setProblem('We could not download the codes. Please try again.');
    }
  }

  return (
    <>
      <PageHeader title="Promotions" description="Deals for this franchise. They go live at the start date and are only shown to customers who ask for Promos on WhatsApp.">
        <span className="flex-1" />
        <button type="button" onClick={() => setView('analytics')} className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#D9D1C5] bg-white px-4 text-sm font-bold hover:bg-page">
          <Icon name="reports" size={16} strokeWidth={2} />
          View analytics
        </button>
        <button type="button" onClick={() => void exportReport()} disabled={exporting || list.length === 0} className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#D9D1C5] bg-white px-4 text-sm font-bold hover:bg-page disabled:cursor-not-allowed disabled:opacity-50">
          {exporting ? 'Preparing…' : 'Export report'}
        </button>
        {canManage && (
          <Link to={dash("/promotions/new")} data-tour="promo-create" className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-brand px-5 text-sm font-bold text-brand-ink hover:bg-[#D9731A]">
            Create promotion
          </Link>
        )}
      </PageHeader>

      <div className="flex flex-col gap-5 px-4 py-6 sm:px-8">
        {(error || problem) && <Notice>{error ?? problem}</Notice>}

        <div role="tablist" aria-label="View" className="flex gap-1.5 self-start rounded-full bg-white p-1 shadow-card">
          {([['list', 'Promotions'], ['analytics', 'Analytics']] as const).map(([k, label]) => (
            <button key={k} type="button" role="tab" aria-selected={view === k} onClick={() => setView(k)} className={`min-h-[40px] rounded-full px-5 text-sm font-semibold ${view === k ? 'bg-brand-ink text-white' : 'text-ink-soft hover:bg-page'}`}>
              {label}
            </button>
          ))}
        </div>

        {view === 'analytics' ? (
          <PromotionsOverviewView storeId={store.id} />
        ) : (
        <>
        <div role="tablist" aria-label="Status" className="flex flex-wrap gap-1.5">
          {(['all', ...PROMO_STATUSES] as Tab[]).map((k) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`min-h-[44px] rounded-full px-5 text-sm font-semibold ${tab === k ? 'bg-brand-ink text-white' : 'text-ink-soft hover:bg-white'}`}>
              {k === 'all' ? 'All' : k} <span className={`ml-1 tabular-nums ${tab === k ? 'text-side-text' : 'text-ink-muted'}`}>{count(k)}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <label className="flex min-w-[220px] flex-1 flex-col gap-1 text-xs font-bold uppercase tracking-wide text-ink-muted">
            Search
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name or coupon code" className={`${FIELD} text-base font-normal normal-case tracking-normal text-ink`} />
          </label>
          <label className="flex flex-col gap-1 text-xs font-bold uppercase tracking-wide text-ink-muted">
            Type
            <select value={type} onChange={(e) => setType(e.target.value as 'all' | PromoType)} className={`${FIELD} text-base font-normal normal-case tracking-normal text-ink`}>
              <option value="all">All types</option>
              {PROMO_TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs font-bold uppercase tracking-wide text-ink-muted">
            Segment
            <select value={segment} onChange={(e) => setSegment(e.target.value as 'all' | Audience)} className={`${FIELD} text-base font-normal normal-case tracking-normal text-ink`}>
              <option value="all">All Segments</option>
              {AUDIENCES.map((a) => (
                <option key={a} value={a}>
                  {AUDIENCE_LABEL[a]}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs font-bold uppercase tracking-wide text-ink-muted">
            Runs from
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={`${FIELD} text-base font-normal normal-case tracking-normal text-ink`} />
          </label>
          <label className="flex flex-col gap-1 text-xs font-bold uppercase tracking-wide text-ink-muted">
            to
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={`${FIELD} text-base font-normal normal-case tracking-normal text-ink`} />
          </label>
          {filtered && (
            <button type="button" onClick={clear} className="min-h-[44px] px-2 text-sm font-bold text-brand-deep hover:underline">
              Clear filters
            </button>
          )}
          <span className="ml-auto text-sm text-ink-muted">
            {list.length} {list.length === 1 ? 'promotion' : 'promotions'}
          </span>
        </div>

        {!data ? (
          <p className="py-16 text-center text-sm text-ink-muted">{error ? '' : 'Loading promotions…'}</p>
        ) : list.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D9D1C5] bg-white px-6 py-14 text-center">
            <h2 className="m-0 font-heading text-xl font-normal">{all.length === 0 ? 'No promotions yet' : 'No promotions match'}</h2>
            <p className="mb-0 mt-1 text-sm text-ink-muted">{all.length === 0 ? 'Create one and it goes live at the start date you set.' : 'Try a different status or clear the filters.'}</p>
          </div>
        ) : (
          <>
          <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 2xl:grid-cols-3">
            {paged.shown.map((p) => (
              <Row key={p.id} p={p} storeId={store.id} actor={actor} canManage={canManage} onAnalytics={() => setAnalyticsFor(p)} onDeactivate={() => setConfirm(p)} onCodes={() => downloadCodes(p)} />
            ))}
          </ul>
          <Pager page={paged.page} pageSize={paged.size} total={paged.total} noun="promotions" onPage={paged.setPage} />
          </>
        )}
        </>
        )}
      </div>

      {analyticsFor && <AnalyticsModal promo={analyticsFor} storeId={store.id} onClose={() => setAnalyticsFor(null)} />}

      {confirm && (
        <Modal
          alert
          title="Deactivate this promotion?"
          onClose={() => setConfirm(null)}
          footer={
            <>
              <button type="button" onClick={() => setConfirm(null)} disabled={busy} className="inline-flex min-h-[48px] items-center rounded-xl border border-[#D9D1C5] bg-white px-6 text-[15px] font-bold hover:bg-page">
                Keep it
              </button>
              <button type="button" onClick={deactivate} disabled={busy} className="inline-flex min-h-[48px] items-center rounded-xl bg-bad px-6 text-[15px] font-bold text-white hover:opacity-90 disabled:opacity-60">
                {busy ? 'Deactivating…' : 'Deactivate'}
              </button>
            </>
          }
        >
          <p className="m-0 text-[15px] text-ink-soft">
            “{confirm.name}” disappears from WhatsApp straight away. This cannot be undone. To run it again you would create a new promotion.
          </p>
        </Modal>
      )}
      <Toast message={toast.message} side="left" />
    </>
  );
}

function Row({ p, storeId, actor, canManage, onAnalytics, onDeactivate, onCodes }: { p: Promotion; storeId: string; actor: Actor; canManage: boolean; onAnalytics: () => void; onDeactivate: () => void; onCodes: () => void }) {
  const s = STATUS_STYLE[p.status];
  const mine = canChange(actor, p);
  const live = p.status === 'Active' || p.status === 'Scheduled';
  const draft = p.status === 'Draft';
  const dim = p.status === 'Expired' || p.status === 'Deactivated';
  return (
    <li className={`flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line shadow-card ${dim ? 'bg-[#FBF9F6]' : 'bg-white'}`} style={{ boxShadow: `inset 4px 0 0 ${s.accent}` }}>
      <div className="flex flex-1 flex-col gap-3 py-5 pl-6 pr-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${s.chip}`}>{p.status}</span>
            <span className="text-xs font-semibold text-ink-muted">{p.type}</span>
          </div>
          <PromoPicture image={p.image ?? TYPE_PRESET[p.type]} className="h-12 w-12 flex-none" />
        </div>
        <div className="flex flex-col gap-1">
          <h3 className={`m-0 text-lg font-bold leading-snug ${p.status === 'Expired' ? 'line-through decoration-1' : ''}`}>{p.name}</h3>
          <span className="text-[13px] text-ink-soft">
            {formatDay(p.start)} to {formatDay(p.end)}
          </span>
          <span className="text-[13px] text-ink-soft">{itemsText(p.items)}</span>
          <span className="text-xs text-ink-muted">{tags(p).join(' · ')}</span>
        </div>
        <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-1">
          {!draft && (
            <button type="button" onClick={onAnalytics} className={ACTION}>
              Analytics
            </button>
          )}
          {p.type === 'Coupon' && p.couponMode === 'unique' && live && (
            <button type="button" onClick={onCodes} className={ACTION}>
              Download codes
            </button>
          )}
          {canManage && (
            <Link to={`${dash('/promotions/new')}?from=${encodeURIComponent(p.id)}`} className={`${ACTION} gap-1.5`}>
              <Icon name="copy" size={14} strokeWidth={2} />
              Duplicate
            </Link>
          )}
          {canManage && draft && mine && (
            <Link to={dash(`/promotions/${p.id}/edit`)} className={ACTION}>
              Continue editing
            </Link>
          )}
          {canManage && live && mine && (
            <>
              <Link to={dash(`/promotions/${p.id}/edit`)} className={ACTION}>
                Edit
              </Link>
              <button type="button" onClick={onDeactivate} className={`${ACTION} text-bad`}>
                Deactivate
              </button>
            </>
          )}
          {canManage && p.status === 'Expired' && (
            <span title="Expired promotions are locked. Create a new one instead." className="inline-flex min-h-[44px] items-center px-2 text-xs font-semibold text-ink-muted">
              Locked
            </span>
          )}
          {canManage && live && !mine && (
            <span title="Only the person who created it, or a franchise owner, can change this." className="inline-flex min-h-[44px] items-center px-2 text-xs font-semibold text-ink-muted">
              Created by {p.createdBy.name.split(' ')[0]}
            </span>
          )}
        </div>
      </div>
      {!draft && <PromoFooter storeId={storeId} id={p.id} live={p.status !== 'Scheduled'} />}
    </li>
  );
}

const statsCache = new Map<string, Promise<PromotionAnalytics>>();

/** ROI, revenue and redemptions under each promotion, so the list can be compared without opening each one. */
function PromoFooter({ storeId, id, live }: { storeId: string; id: string; live: boolean }) {
  const [a, setA] = useState<PromotionAnalytics | null>(null);
  useEffect(() => {
    if (!live) return;
    let on = true;
    const key = `${storeId}/${id}`;
    const hit = statsCache.get(key) ?? promotionsApi.analytics(storeId, id);
    statsCache.set(key, hit);
    hit.then((x) => on && setA(x), () => statsCache.delete(key));
    return () => {
      on = false;
    };
  }, [storeId, id, live]);
  const has = live && a;
  const cell = (label: string, value: string) => (
    <div className="flex flex-col gap-0.5">
      <dt className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">{label}</dt>
      <dd className="m-0 font-sans text-lg font-bold tabular-nums">{value}</dd>
    </div>
  );
  return (
    <dl className="m-0 grid grid-cols-3 gap-4 border-t border-line-soft bg-page/60 px-5 py-3" aria-label="Performance">
      {cell('ROI', has ? `${Math.round(a.roiPct)}%` : '—')}
      {cell('Revenue', has ? rand(a.revenueImpactCents) : '—')}
      {cell('Redemptions', has ? a.redemptions.toLocaleString('en-ZA') : '—')}
    </dl>
  );
}
