import { useEffect, useState } from 'react';
import Button from '../../components/ui/Button';
import { Modal } from '../../components/ui/Dialog';
import Notice from '../../components/ui/Notice';
import { promotionsApi } from './api';
import { formatDay, formatShort } from './dates';
import { STATUS_STYLE } from './summary';
import type { Promotion, PromotionAnalytics } from './types';

export const rand = (cents: number) => `R${Math.round(cents / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
const pct = (n: number) => `${Math.round(n)}%`;
const signed = (n: number) => `${n >= 0 ? '+' : '−'}${pct(Math.abs(n))}`;

/** FR-248: the KPIs as a CSV. */
export function analyticsCsv(name: string, a: PromotionAnalytics): string {
  return [
    `Promotion,${JSON.stringify(name)}`,
    `Since,${a.since}`,
    `Redemptions,${a.redemptions}`,
    `Redemption rate %,${a.redemptionRatePct.toFixed(1)}`,
    `Revenue (R),${(a.revenueCents / 100).toFixed(2)}`,
    `Revenue impact (R),${(a.revenueImpactCents / 100).toFixed(2)}`,
    `Discount given (R),${(a.discountCents / 100).toFixed(2)}`,
    `ROI %,${a.roiPct.toFixed(1)}`,
    `Avg order with promo (R),${(a.avgTicketCents / 100).toFixed(2)}`,
    `Avg order without promo (R),${(a.avgTicketWithoutCents / 100).toFixed(2)}`,
    `First-time customers %,${a.firstTimePct}`,
    `Returning customers %,${a.returningPct}`,
  ].join('\n');
}

/** What a vendor needs to know: did it get used, what did it earn, what did it cost, who used it. */
export default function AnalyticsModal({ promo, storeId, onClose }: { promo: Promotion; storeId: string; onClose: () => void }) {
  const [a, setA] = useState<PromotionAnalytics | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    promotionsApi.analytics(storeId, promo.id).then(
      (x) => live && setA(x),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [storeId, promo.id]);

  function download() {
    if (!a) return;
    const url = URL.createObjectURL(new Blob([analyticsCsv(promo.name, a)], { type: 'text/csv' }));
    const el = document.createElement('a');
    el.href = url;
    el.download = `${promo.name.replace(/\W+/g, '-').toLowerCase()}-analytics.csv`;
    el.click();
    URL.revokeObjectURL(url);
  }

  const s = STATUS_STYLE[promo.status];
  const diff = a ? a.avgTicketCents - a.avgTicketWithoutCents : 0;
  const lift = a && a.avgTicketWithoutCents > 0 ? (diff / a.avgTicketWithoutCents) * 100 : 0;

  return (
    <Modal
      title="Promotion analytics"
      onClose={onClose}
      footer={
        <>
          {a && a.redemptions > 0 && (
            <Button variant="secondary" onClick={download}>
              Download CSV
            </Button>
          )}
          <Button onClick={onClose}>Close</Button>
        </>
      }
    >
      <div className="mb-4 flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[15px] font-bold">{promo.name}</span>
          <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${s.chip}`}>{promo.status}</span>
        </div>
        <span className="text-[13px] text-ink-muted">
          {formatDay(promo.start)} to {formatDay(promo.end)}
        </span>
      </div>

      {failed && <Notice>We could not load the analytics. Please try again.</Notice>}
      {!a && !failed && <p className="py-10 text-center text-sm text-ink-muted">Loading analytics…</p>}

      {a && a.redemptions === 0 && (
        <p className="m-0 rounded-xl bg-page px-4 py-8 text-center text-sm text-ink-soft">
          {promo.status === 'Scheduled' ? `Nobody can use this yet. It goes live on ${formatShort(promo.start)}.` : 'No one has used this promotion yet.'}
        </p>
      )}

      {a && a.redemptions > 0 && (
        <div className="flex flex-col gap-6">
          <dl className="m-0 grid grid-cols-2 gap-x-6 gap-y-5">
            <Kpi label="Times used" value={a.redemptions.toLocaleString('en-ZA')} note={`${pct(a.redemptionRatePct)} of orders`} accent="#F28C28" />
            <Kpi label="Revenue" value={rand(a.revenueCents)} note={`${a.revenueImpactCents >= 0 ? '+' : '−'}${rand(Math.abs(a.revenueImpactCents))} vs before`} accent="#3E9B4F" />
            <Kpi label="Discount given" value={rand(a.discountCents)} note="Paid by your store" accent="#C9852B" />
            <Kpi label="Return" value={signed(a.roiPct)} note={a.roiPct >= 0 ? 'Earned more than it cost' : 'Cost more than it earned'} accent="#3B82F6" />
          </dl>

          <section aria-label="Average order" className="flex flex-col gap-2 border-t border-line pt-5">
            <h3 className="m-0 text-xs font-bold uppercase tracking-wider text-ink-muted">Average order</h3>
            <div className="flex gap-8">
              <div>
                <div className="font-sans text-2xl font-bold tabular-nums">{rand(a.avgTicketCents)}</div>
                <div className="text-[13px] text-ink-soft">with this promotion</div>
              </div>
              <div>
                <div className="font-sans text-2xl font-bold tabular-nums text-ink-soft">{rand(a.avgTicketWithoutCents)}</div>
                <div className="text-[13px] text-ink-soft">without</div>
              </div>
            </div>
            <p className="m-0 text-sm text-ink-soft">
              Customers using it spend about {rand(Math.abs(diff))} {diff >= 0 ? 'more' : 'less'} per order ({signed(lift)}).
            </p>
          </section>

          <section aria-label="Who used it" className="flex flex-col gap-2 border-t border-line pt-5">
            <h3 className="m-0 text-xs font-bold uppercase tracking-wider text-ink-muted">Who used it</h3>
            <div className="flex h-3 overflow-hidden rounded-full bg-st-completed-bg" role="img" aria-label={`${a.firstTimePct}% first-time customers, ${a.returningPct}% returning`}>
              <span style={{ width: `${a.firstTimePct}%`, backgroundColor: '#F28C28' }} />
              <span style={{ width: `${a.returningPct}%`, backgroundColor: '#3B82F6' }} />
            </div>
            <div className="flex justify-between text-sm">
              <span>
                First-time <strong className="tabular-nums">{a.firstTimePct}%</strong>
              </span>
              <span>
                Returning <strong className="tabular-nums">{a.returningPct}%</strong>
              </span>
            </div>
          </section>
        </div>
      )}
    </Modal>
  );
}

function Kpi({ label, value, note, accent }: { label: string; value: string; note: string; accent: string }) {
  return (
    <div className="flex flex-col gap-1 border-l-4 pl-3" style={{ borderColor: accent }}>
      <dt className="text-xs font-bold uppercase tracking-wider text-ink-muted">{label}</dt>
      <dd className="m-0 font-sans text-[26px] font-bold tabular-nums leading-none">{value}</dd>
      <dd className="m-0 text-[13px] text-ink-soft">{note}</dd>
    </div>
  );
}
