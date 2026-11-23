import { useEffect, useMemo, useState } from 'react';
import PageHeader from '../../components/PageHeader';
import { useStore } from '../../components/StoreContext';
import Toast, { useToast } from '../../components/Toast';
import Notice from '../../components/ui/Notice';
import { useAuth } from '../auth/AuthContext';
import ReplyComposer from './ReplyComposer';
import Stars from './Stars';
import { computeStats, FACE, moodFor, replyTimeText, type ReviewStats } from './stats';
import { formatOrderDate, formatStamp, isUrgent, maskContact, money, msLeft, statusOf, timeLeftText } from './time';
import { PAGE_SIZE, type Review, type ReviewStatus } from './types';
import { useNow, useReviews } from './useReviews';

type Tab = 'all' | ReviewStatus;
type Sort = 'newest' | 'oldest' | 'stars-high' | 'stars-low' | 'soonest';
const FIELD = 'min-h-[44px] rounded-xl border border-line-strong bg-white px-3 text-sm';
const ACTION = 'inline-flex min-h-[44px] items-center rounded-[10px] border border-[#D9D1C5] bg-white px-3.5 text-[13px] font-bold hover:bg-page';
const ACCENT: Record<ReviewStatus, string> = { pending: '#F58F2A', responded: '#3E9B4F', expired: '#B8B0A5' };
const CHIP: Record<ReviewStatus, string> = {
  pending: 'bg-[#FFEDD5] text-[#9A4A0B]',
  responded: 'bg-[#DCFCE7] text-[#166534]',
  expired: 'bg-[#E7E2DA] text-[#4B433A]',
};
const LABEL: Record<ReviewStatus, string> = { pending: 'Awaiting reply', responded: 'Responded', expired: 'Expired' };
const DELIVERY = { sent: 'Sent', delivered: 'Delivered', read: 'Read', failed: 'Not delivered' } as const;

export default function ReviewsPage() {
  const { store, stores, setStoreId, canSwitch } = useStore();
  const { user, can } = useAuth();
  const canReply = can('reviews.reply');
  const actor = { id: user!.id, name: `${user!.firstName} ${user!.surname}` };
  const { data, error, reload } = useReviews(store.id);
  const now = useNow();
  const toast = useToast();

  const [tab, setTab] = useState<Tab>('all');
  const [stars, setStars] = useState<number[]>([]);
  const [sort, setSort] = useState<Sort>('newest');
  const [page, setPage] = useState(1);
  const [replying, setReplying] = useState<Review | null>(null);
  const [open, setOpen] = useState<Set<string>>(new Set());

  useEffect(() => setPage(1), [tab, stars, sort, store.id]);

  const all = data ?? [];
  const withStatus = useMemo(() => all.map((r) => ({ r, s: statusOf(r, now) })), [all, now]);
  const counts = (t: Tab) => withStatus.filter((x) => t === 'all' || x.s === t).length;
  const stats = useMemo(() => computeStats(all, now), [all, now]);
  const soonest = withStatus.filter((x) => x.s === 'pending').sort((a, b) => msLeft(a.r, now) - msLeft(b.r, now))[0];

  const list = useMemo(() => {
    const rows = withStatus.filter((x) => (tab === 'all' || x.s === tab) && (!stars.length || stars.includes(x.r.stars)));
    const by: Record<Sort, (a: (typeof rows)[0], b: (typeof rows)[0]) => number> = {
      newest: (a, b) => b.r.createdAt.localeCompare(a.r.createdAt),
      oldest: (a, b) => a.r.createdAt.localeCompare(b.r.createdAt),
      'stars-high': (a, b) => b.r.stars - a.r.stars || b.r.createdAt.localeCompare(a.r.createdAt),
      'stars-low': (a, b) => a.r.stars - b.r.stars || b.r.createdAt.localeCompare(a.r.createdAt),
      // Awaiting first, least time left on top.
      soonest: (a, b) => (a.s === 'pending' ? msLeft(a.r, now) : Infinity) - (b.s === 'pending' ? msLeft(b.r, now) : Infinity),
    };
    return rows.sort(by[sort]);
  }, [withStatus, tab, stars, sort, now]);

  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const shown = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const filtered = tab !== 'all' || stars.length > 0;
  const toggleStar = (n: number) => setStars((s) => (s.includes(n) ? s.filter((x) => x !== n) : [...s, n]));

  return (
    <>
      <PageHeader title="Reviews" description="What customers said after their order. You have 2 hours to reply to each review, once.">
        {canSwitch ? (
          <label className="flex items-center gap-2 text-sm font-semibold">
            Franchise
            <select aria-label="Franchise" value={store.id} onChange={(e) => setStoreId(e.target.value)} className={`${FIELD} font-medium`}>
              {stores.map((s) => (
                <option key={s.id} value={s.id}>
                  Pizza Palace {s.name}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <span className="text-sm font-semibold text-ink-soft">Pizza Palace {store.name}</span>
        )}
      </PageHeader>

      <div className="flex flex-col gap-6 px-4 py-6 sm:px-8">
        {error && <Notice>{error}</Notice>}

        {data && all.length > 0 && <Insights stats={stats} stars={stars} onStar={toggleStar} soonest={soonest ? msLeft(soonest.r, now) : null} />}

        <div role="tablist" aria-label="Status" className="flex flex-wrap gap-1.5">
          {(['all', 'pending', 'responded', 'expired'] as Tab[]).map((k) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`min-h-[44px] rounded-full px-5 text-sm font-semibold ${tab === k ? 'bg-[#14110E] text-white' : 'text-ink-soft hover:bg-white'}`}>
              {k === 'all' ? 'All' : k === 'pending' ? 'Awaiting reply' : k === 'responded' ? 'Responded' : 'Expired'} <span className={`ml-1 tabular-nums ${tab === k ? 'text-[#CFC7BC]' : 'text-ink-muted'}`}>{counts(k)}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-xs font-bold uppercase tracking-wide text-ink-muted">
            Sort
            <select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)} className={`${FIELD} text-base font-normal normal-case tracking-normal text-ink`}>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="stars-high">Highest rating</option>
              <option value="stars-low">Lowest rating</option>
              <option value="soonest">Closing soonest</option>
            </select>
          </label>
          {stars.length > 0 && (
            <span className="flex min-h-[44px] items-center gap-2 text-sm text-ink-soft">
              Showing {[...stars].sort().join(', ')}★
            </span>
          )}
          {filtered && (
            <button type="button" onClick={() => (setTab('all'), setStars([]))} className="min-h-[44px] px-2 text-sm font-bold text-brand-deep hover:underline">
              Clear filters
            </button>
          )}
          <span className="ml-auto text-sm text-ink-muted">
            {list.length} {list.length === 1 ? 'review' : 'reviews'}
          </span>
        </div>

        {!data ? (
          <p className="py-16 text-center text-sm text-ink-muted">{error ? '' : 'Loading reviews…'}</p>
        ) : list.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D9D1C5] bg-white px-6 py-14 text-center">
            <h2 className="m-0 font-heading text-xl font-bold">{all.length === 0 ? 'No reviews yet' : 'No reviews match'}</h2>
            <p className="mb-0 mt-1 text-sm text-ink-muted">{all.length === 0 ? 'Customers can leave a review after each order. They will show up here.' : 'Try a different status or clear the filters.'}</p>
          </div>
        ) : (
          <ul className="m-0 flex list-none flex-col overflow-hidden rounded-2xl border border-line bg-white p-0">
            {shown.map(({ r, s }) => (
              <Row key={r.id} r={r} s={s} now={now} canReply={canReply} expanded={open.has(r.id)} onToggle={() => setOpen((o) => new Set(o.has(r.id) ? [...o].filter((x) => x !== r.id) : [...o, r.id]))} onReply={() => setReplying(r)} />
            ))}
          </ul>
        )}

        {pages > 1 && (
          <nav aria-label="Pages" className="flex items-center justify-center gap-3 text-sm">
            <button type="button" disabled={page === 1} onClick={() => setPage(page - 1)} className={`${ACTION} disabled:opacity-40`}>
              Previous
            </button>
            <span className="tabular-nums text-ink-soft">
              Page {page} of {pages}
            </span>
            <button type="button" disabled={page === pages} onClick={() => setPage(page + 1)} className={`${ACTION} disabled:opacity-40`}>
              Next
            </button>
          </nav>
        )}
      </div>

      {replying && (
        <ReplyComposer
          review={replying}
          storeId={store.id}
          actor={actor}
          onClose={() => setReplying(null)}
          onSent={() => {
            setReplying(null);
            toast.show('Reply sent on WhatsApp.');
            void reload();
          }}
        />
      )}
      <Toast message={toast.message} side="left" />
    </>
  );
}

function Insights({ stats, stars, onStar, soonest }: { stats: ReviewStats; stars: number[]; onStar: (n: number) => void; soonest: number | null }) {
  const mood = moodFor(stats.average);
  const max = Math.max(1, ...stats.distribution);
  const weekMax = Math.max(1, ...stats.week.map((d) => d.count));
  return (
    <section aria-label="Review insights" className="grid gap-x-10 gap-y-6 rounded-2xl border border-line bg-white p-6 md:grid-cols-[auto_1fr_auto] md:items-center">
      <div className="flex items-center gap-4">
        <span aria-hidden="true" className="text-5xl leading-none">{mood.face}</span>
        <div>
          <div className="flex items-baseline gap-2">
            <span data-testid="average" className="font-sans text-5xl font-bold leading-none tracking-tight">{stats.average?.toFixed(1) ?? '–'}</span>
            <span className="text-sm text-ink-muted">/ 5 from {stats.total}</span>
          </div>
          <p className="m-0 mt-1.5 max-w-[220px] text-sm text-ink-soft">{mood.line}</p>
        </div>
      </div>

      <div role="group" aria-label="Filter by stars" className="flex flex-col gap-0.5">
        {[5, 4, 3, 2, 1].map((n) => {
          const c = stats.distribution[n - 1];
          const on = stars.includes(n);
          return (
            <button key={n} type="button" aria-pressed={on} aria-label={`${n} stars, ${c} reviews`} onClick={() => onStar(n)} className={`group flex min-h-[32px] items-center gap-3 rounded-lg px-2 text-sm ${on ? 'bg-brand-tint' : 'hover:bg-page'}`}>
              <span className="w-7 text-right font-bold tabular-nums">{n}★</span>
              <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#EDE7DD]">
                <span className="block h-full rounded-full bg-brand transition-[width] duration-500" style={{ width: `${(c / max) * 100}%` }} />
              </span>
              <span className="w-6 text-right tabular-nums text-ink-soft">{c}</span>
            </button>
          );
        })}
      </div>

      <dl className="m-0 grid grid-cols-2 gap-x-8 gap-y-4 text-sm md:min-w-[260px]">
        <Stat label="Reply rate" value={stats.responseRatePct === null ? '–' : `${stats.responseRatePct}%`} hint={`${stats.missed} missed`} />
        <Stat label="Typical reply" value={replyTimeText(stats.medianReplyMin)} hint="after the review" />
        <Stat label="Waiting" value={String(stats.waiting)} hint={soonest !== null ? `next closes in ${Math.ceil(soonest / 60000)} min` : 'all caught up 🎉'} hot={soonest !== null && soonest < 15 * 60_000} />
        <Stat label="Happy streak" value={stats.happyStreak ? `${stats.happyStreak} 🔥` : '0'} hint="4★ or 5★ in a row" />
        <div className="col-span-2" aria-label="Reviews in the last 7 days">
          <div className="flex h-10 items-end gap-1.5">
            {stats.week.map((d, i) => (
              <span key={i} title={`${d.day}: ${d.count} ${d.count === 1 ? 'review' : 'reviews'}`} className="flex flex-1 flex-col items-center justify-end gap-0.5">
                <span className="w-full rounded-t bg-brand/70" style={{ height: `${Math.max(d.count ? 6 : 2, (d.count / weekMax) * 36)}px`, opacity: d.count ? 1 : 0.3 }} />
              </span>
            ))}
          </div>
          <div className="mt-1 flex gap-1.5 text-[10px] font-semibold uppercase text-ink-muted">
            {stats.week.map((d, i) => (
              <span key={i} className="flex-1 text-center">{d.day.slice(0, 2)}</span>
            ))}
          </div>
        </div>
      </dl>
    </section>
  );
}

function Stat({ label, value, hint, hot }: { label: string; value: string; hint: string; hot?: boolean }) {
  return (
    <div>
      <dt className="text-xs font-bold uppercase tracking-wide text-ink-muted">{label}</dt>
      <dd className="m-0 font-sans text-xl font-bold leading-tight">{value}</dd>
      <dd className={`m-0 text-xs ${hot ? 'font-bold text-[#9A4A0B]' : 'text-ink-muted'}`}>{hint}</dd>
    </div>
  );
}

function Row({ r, s, now, canReply, expanded, onToggle, onReply }: { r: Review; s: ReviewStatus; now: number; canReply: boolean; expanded: boolean; onToggle: () => void; onReply: () => void }) {
  const left = msLeft(r, now);
  const long = r.comment.length > 160;
  return (
    <li data-testid="review-row" className={`flex flex-col gap-3 border-t border-line-soft py-4 pl-5 pr-5 first:border-t-0 md:flex-row md:items-center ${s === 'expired' ? 'bg-[#FBF9F6]' : ''}`} style={{ boxShadow: `inset 4px 0 0 ${ACCENT[s]}` }}>
      <span aria-hidden="true" className="hidden h-10 w-10 flex-none items-center justify-center rounded-xl bg-page text-xl md:inline-flex">
        {FACE[r.stars]}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <Stars n={r.stars} />
          <span className="text-[15px] font-bold">{maskContact(r.contactLast4)}</span>
          <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${CHIP[s]}`}>{LABEL[s]}</span>
        </div>
        {r.comment ? <p className={`m-0 text-[13px] text-ink-soft ${long && !expanded ? 'line-clamp-2' : ''}`}>{r.comment}</p> : <p className="m-0 text-[13px] italic text-ink-muted">No comment, rating only.</p>}
        {long && (
          <button type="button" aria-expanded={expanded} onClick={onToggle} className="min-h-[32px] self-start text-[13px] font-bold text-brand-deep hover:underline">
            {expanded ? 'Show less' : 'Read more'}
          </button>
        )}
        <span className="text-xs text-ink-muted">
          Order {r.orderRef} · {formatOrderDate(r.orderDate)} · {money(r.totalCents)}
        </span>
        {r.reply && (
          <div className="mt-1.5 border-l-2 border-brand pl-3 text-[13px]">
            <p className="m-0 text-ink-soft">{r.reply.text}</p>
            <p className="m-0 mt-0.5 text-xs text-ink-muted">
              {r.reply.by} · {formatStamp(r.reply.sentAt)} · {DELIVERY[r.reply.delivery]}
            </p>
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-3 md:justify-end">
        {s === 'pending' && <span className={`text-[13px] font-bold tabular-nums ${isUrgent(left) ? 'text-[#9A4A0B]' : 'text-ink-soft'}`}>{timeLeftText(left)}</span>}
        {s === 'expired' && <span className="text-xs font-semibold text-ink-muted">Window closed</span>}
        {s === 'pending' && canReply && (
          <button type="button" onClick={onReply} className="inline-flex min-h-[44px] items-center rounded-[10px] bg-brand px-5 text-[13px] font-bold text-brand-ink hover:bg-[#D9731A]">
            Respond
          </button>
        )}
      </div>
    </li>
  );
}
