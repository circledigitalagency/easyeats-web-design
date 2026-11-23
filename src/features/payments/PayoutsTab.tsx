import { useEffect, useMemo, useState } from 'react';
import { useStore } from '../../components/StoreContext';
import { csv, dayLabel, downloadText, rands2, statementPdf } from '../reports/calc';
import { ACTION, Loading, Section, StatusChip } from '../reports/parts';
import { useReport } from '../reports/useReport';
import { paymentsApi } from './api';
import { feesCents, netCents, payoutSummary } from './calc';
import { FIELD, Figure, Op } from './parts';
import { STATUS_STYLE, type Period, type PayoutOrder } from './types';

const PAGE = 15;
const stamp = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Africa/Johannesburg' });
const range = (p: Period) => `${dayLabel(p.from).replace(/ \d{4}$/, '')} – ${dayLabel(p.to)}`;

/** Every order in one settlement period, what was taken off it, and what you were paid. */
export default function PayoutsTab() {
  const { stores } = useStore();
  const many = stores.length > 1;
  const [loc, setLoc] = useState('all');
  const [periods, setPeriods] = useState<Period[] | null>(null);
  const [periodId, setPeriodId] = useState('');
  const [q, setQ] = useState('');
  const [shown, setShown] = useState(PAGE);
  const [open, setOpen] = useState<string | null>(null);
  const ids = loc === 'all' ? stores.map((s) => s.id) : [loc];

  useEffect(() => {
    paymentsApi.periods().then((p) => (setPeriods(p), setPeriodId(p[0].id)));
  }, []);
  const { data, failed, retry } = useReport(() => (periodId ? paymentsApi.payouts(ids, periodId) : Promise.resolve(null)), `${ids.join()}|${periodId}`);
  useEffect(() => (setShown(PAGE), setOpen(null)), [q, periodId, loc]);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (data?.orders ?? []).filter((o) => !needle || `${o.ref} ${o.customer}`.toLowerCase().includes(needle));
  }, [data, q]);

  if (!periods || !data) return <Loading failed={failed} retry={retry} />;
  const s = payoutSummary(data.orders);
  const period = data.period;
  const when = `${period.open ? 'Arrives' : 'Paid'} ${dayLabel(data.payDate)}`;

  function exportCsv() {
    downloadText(
      `payouts-${period.from}.csv`,
      csv([['Order', 'Date', 'Customer', 'Store', 'Order value (R)', 'Platform fee (R)', 'Gateway fee (R)', 'Delivery fee (R)', 'Net payout (R)', 'Status'], ...data!.orders.map((o) => [o.ref, stamp(o.at), o.customer, o.storeName, (o.grossCents / 100).toFixed(2), (o.status === 'refunded' ? 0 : o.platformCents / 100).toFixed(2), (o.status === 'refunded' ? 0 : o.gatewayCents / 100).toFixed(2), (o.status === 'refunded' ? 0 : o.deliveryCents / 100).toFixed(2), (netCents(o) / 100).toFixed(2), STATUS_STYLE[o.status].label])]),
    );
  }
  function statement() {
    downloadText(`payout-statement-${period.from}.pdf`, statementPdf([`EasyEats payout statement, ${range(period)}`, '', `Orders paid out: ${s.orders}`, `Order value: ${rands2(s.grossCents)}`, `Fees taken off: ${rands2(s.feesCents)}`, `Net payout: ${rands2(s.netCents)}`, `${when}`, '', 'Refunded orders are not charged and not paid out.']), 'application/pdf');
  }

  return (
    <>
      <Section
        aside={
          <div className="flex flex-wrap items-center gap-2">
            {many && (
              <select aria-label="Location" value={loc} onChange={(e) => setLoc(e.target.value)} className={FIELD}>
                <option value="all">All locations</option>
                {stores.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name}
                  </option>
                ))}
              </select>
            )}
            <select aria-label="Settlement period" value={periodId} onChange={(e) => setPeriodId(e.target.value)} className={FIELD}>
              {periods.map((p) => (
                <option key={p.id} value={p.id}>
                  {range(p)}
                  {p.open ? ' (in progress)' : ''}
                </option>
              ))}
            </select>
            <button type="button" onClick={statement} className={ACTION}>Statement (PDF)</button>
            <button type="button" onClick={exportCsv} className={ACTION}>Export CSV</button>
          </div>
        }
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="m-0 text-sm text-ink-soft">{period.open ? 'Your next payout, so far' : 'Your payout for this period'}</p>
            <p data-testid="net" className="m-0 font-sans text-4xl font-bold leading-tight tabular-nums">{rands2(s.netCents)}</p>
            <p className="m-0 mt-1 text-[13px] text-ink-muted">{when}</p>
          </div>
          <StatusChip {...(period.open ? { ...STATUS_STYLE.pending, label: 'In progress' } : STATUS_STYLE.paid)} />
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-line pt-5">
          <Figure label="Order value" value={rands2(s.grossCents)} />
          <Op>−</Op>
          <Figure label="Fees taken off" value={rands2(s.feesCents)} tone="#C62828" />
          <Op>=</Op>
          <Figure label="Net payout" value={rands2(s.netCents)} tone="#1F7A3A" />
        </div>
        {s.refunded > 0 && <p className="m-0 text-[13px] text-ink-muted">{s.refunded} refunded {s.refunded === 1 ? 'order is' : 'orders are'} left out. They are not charged and not paid out.</p>}
      </Section>

      <Section
        title="Orders"
        aside={<input type="search" aria-label="Search orders" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Order or customer" className="min-h-[44px] w-full rounded-xl border border-line-strong bg-white px-3 text-sm sm:w-[220px]" />}
      >
        <div role="table" aria-label="Orders" className="-mx-6 border-y border-line-soft">
          <div role="row" className="hidden bg-[#FBF9F6] px-6 py-3 text-xs font-bold uppercase tracking-wider text-ink-muted md:flex md:gap-3">
            <span role="columnheader" className="flex-[0.9]">Order</span>
            <span role="columnheader" className="flex-[1.5]">Date</span>
            <span role="columnheader" className="flex-[1.2]">Customer</span>
            {many && <span role="columnheader" className="flex-[1.3]">Store</span>}
            <span role="columnheader" className="flex-1 text-right">Order value</span>
            <span role="columnheader" className="flex-1 text-right">Fees</span>
            <span role="columnheader" className="flex-1 text-right">Net payout</span>
            <span role="columnheader" className="flex-[1.1] pl-3">Status</span>
          </div>
          {rows.length === 0 && <p className="m-0 px-6 py-10 text-center text-sm text-ink-muted">{q ? 'No order matches that search.' : 'No orders in this period.'}</p>}
          {rows.slice(0, shown).map((o) => (
            <Row key={o.id} o={o} many={many} open={open === o.id} onToggle={() => setOpen(open === o.id ? null : o.id)} />
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="m-0 text-[13px] text-ink-muted">
            Showing {Math.min(shown, rows.length)} of {rows.length} orders
          </p>
          {rows.length > shown && (
            <button type="button" onClick={() => setShown((n) => n + PAGE)} className={ACTION}>
              Show {Math.min(PAGE, rows.length - shown)} more
            </button>
          )}
        </div>
      </Section>
    </>
  );
}

function Row({ o, many, open, onToggle }: { o: PayoutOrder; many: boolean; open: boolean; onToggle: () => void }) {
  const refunded = o.status === 'refunded';
  const st = STATUS_STYLE[o.status];
  const fees = feesCents(o);
  return (
    <div role="row" className="border-t border-line-soft first:border-t-0">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-6 py-3.5 md:flex-nowrap md:gap-3">
        <div role="cell" className="font-mono text-[13px] font-bold md:flex-[0.9]">{o.ref}</div>
        <div role="cell" className="order-last basis-full text-[13px] text-ink-soft md:order-none md:flex-[1.5] md:basis-0 md:text-sm">{stamp(o.at)}</div>
        <div role="cell" className="order-last text-[13px] md:order-none md:flex-[1.2] md:text-sm">{o.customer}</div>
        {many && <div role="cell" className="order-last text-[13px] text-ink-muted md:order-none md:flex-[1.3] md:text-sm">{o.storeName}</div>}
        <div role="cell" className="ml-auto text-sm font-semibold tabular-nums md:ml-0 md:flex-1 md:text-right">
          <span className="mr-1 text-xs font-normal text-ink-muted md:hidden">Order</span>
          {rands2(o.grossCents)}
        </div>
        <div role="cell" className="text-sm tabular-nums md:flex-1 md:text-right">
          <span className="mr-1 text-xs text-ink-muted md:hidden">Fees</span>
          {refunded ? (
            <span className="text-ink-muted">–</span>
          ) : (
            <button type="button" aria-expanded={open} aria-label={`Fees for ${o.ref}: ${rands2(fees)}`} onClick={onToggle} className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-1 font-medium hover:bg-page">
              {rands2(fees)}
              <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={open ? 'rotate-180' : ''}>
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>
          )}
        </div>
        <div role="cell" className={`text-sm font-bold tabular-nums md:flex-1 md:text-right ${refunded ? 'text-ink-muted' : ''}`}>
          <span className="mr-1 text-xs font-normal text-ink-muted md:hidden">Net</span>
          {refunded ? '–' : rands2(netCents(o))}
        </div>
        <div role="cell" className="md:flex-[1.1] md:pl-3">
          <StatusChip label={st.label} bg={st.bg} fg={st.fg} icon={st.icon} />
        </div>
      </div>
      {open && (
        <div className="flex flex-wrap gap-x-6 gap-y-1 bg-[#FBF9F6] px-6 py-3 text-[13px] text-ink-soft">
          <span>
            <b className="font-semibold text-ink">Platform fee</b> {rands2(o.platformCents)}
          </span>
          <span>
            <b className="font-semibold text-ink">Gateway fee</b> {rands2(o.gatewayCents)}
          </span>
          <span>
            <b className="font-semibold text-ink">Delivery fee</b> {rands2(o.deliveryCents)}
          </span>
        </div>
      )}
    </div>
  );
}
