import { reportsApi } from './api';
import { csv, dayLabel, downloadText, monthLabel, n, rands2, revenueSummary, statementPdf, STATUS_STYLE } from './calc';
import { useState } from 'react';
import { ACTION, Loading, Reveal, Section, StatusChip } from './parts';
import { SERVICE_FEE_CENTS } from './types';
import { useReport } from './useReport';

export default function RevenueTab({ ids, month, months, onMonth }: { ids: string[]; month: string; months: string[]; onMonth: (m: string) => void }) {
  const { data, failed, retry } = useReport(() => reportsApi.revenue(ids, month), `${ids.join()}|${month}`);
  const s = data ? revenueSummary(data.rows) : null;
  if (!data || !s) return <Loading failed={failed} retry={retry} />;
  const st = STATUS_STYLE[data.payout.status];
  const current = month === months[0];
  const lead = current ? 'Your next payout' : `Your payout for ${monthLabel(month)}`;
  const when = `${data.payout.status === 'Paid' ? 'Paid ' : 'Arrives '}${dayLabel(data.payout.date)} · to account ending ${data.payout.accountLast4}`;

  function exportCsv() {
    downloadText(`revenue-${month}.csv`, csv([['Store', 'Orders', 'Sales (R)', 'Fees (R)', 'Paid to you (R)'], ...data!.rows.map((r) => [r.name, r.orders, (r.grossCents / 100).toFixed(2), ((r.orders * SERVICE_FEE_CENTS) / 100).toFixed(2), ((r.grossCents - r.orders * SERVICE_FEE_CENTS) / 100).toFixed(2)]), ['Total', s!.orders, (s!.grossCents / 100).toFixed(2), (s!.feesCents / 100).toFixed(2), (s!.netCents / 100).toFixed(2)]]));
  }
  function statement() {
    downloadText(
      `statement-${month}.pdf`,
      statementPdf([`EasyEats statement, ${monthLabel(month)}`, '', `Completed orders: ${n(s!.orders)}`, `Your sales: ${rands2(s!.grossCents)}`, `EasyEats fees (R2.00 per order): ${rands2(s!.feesCents)}`, `Paid to you: ${rands2(s!.netCents)}`, `Payout status: ${data!.payout.status}`, `Payout date: ${dayLabel(data!.payout.date)}`, `Account ending ${data!.payout.accountLast4}`, '', 'Cancelled, failed and refunded orders are not charged.']),
      'application/pdf',
    );
  }

  return (
    <>
      <Section
        aside={
          <div className="flex flex-wrap items-center gap-2">
            <select aria-label="Month" value={month} onChange={(e) => onMonth(e.target.value)} className="min-h-[44px] rounded-xl border border-line-strong bg-white px-3 text-sm font-medium">
              {months.map((m) => (
                <option key={m} value={m}>
                  {monthLabel(m)}
                </option>
              ))}
            </select>
            <button type="button" onClick={statement} className={ACTION}>Download statement (PDF)</button>
            <button type="button" onClick={exportCsv} className={ACTION}>Export CSV</button>
          </div>
        }
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="m-0 text-sm text-ink-soft">{lead}</p>
            <p data-testid="net" className="m-0 font-sans text-4xl font-bold leading-tight tabular-nums">{rands2(s.netCents)}</p>
            <p className="m-0 mt-1 text-[13px] text-ink-muted">{when}</p>
          </div>
          <StatusChip label={data.payout.status} {...st} />
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-line pt-5">
          <Figure label="Your sales" value={rands2(s.grossCents)} />
          <span aria-hidden="true" className="text-2xl text-ink-muted">−</span>
          <Figure label="EasyEats fees" value={rands2(s.feesCents)} tone="#C62828" />
          <span aria-hidden="true" className="text-2xl text-ink-muted">=</span>
          <Figure label="Paid to you" value={rands2(s.netCents)} tone="#1F7A3A" />
        </div>
        <p className="m-0 text-[13px] leading-relaxed text-ink-muted">
          EasyEats charges R2.00 for each completed order. That was {n(s.orders)} orders this month, or {s.ratePct.toFixed(2)}% of your sales. Cancelled, failed and refunded orders are not charged.
        </p>
      </Section>

      <Section title="Past payouts">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-line text-xs font-bold uppercase tracking-wide text-ink-muted">
                {['Month', 'Orders', 'Sales', 'Fees', 'Paid to you', 'Status'].map((h, i) => (
                  <th key={h} scope="col" className={`px-3 py-2 ${i === 0 ? 'text-left' : i === 5 ? 'text-left' : 'text-right'}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.history.map((h) => {
                const sel = h.month === month;
                return (
                  <tr key={h.month} aria-current={sel ? 'true' : undefined} className={`border-b border-line-soft ${sel ? 'bg-brand-tint font-bold' : ''}`}>
                    <th scope="row" className="px-3 py-3 text-left font-semibold">{monthLabel(h.month)}{sel && <span className="ml-2 rounded-full bg-white px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-brand-deep">Selected</span>}</th>
                    <td className="px-3 py-3 text-right tabular-nums">{n(h.orders)}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{rands2(h.grossCents)}</td>
                    <td className="px-3 py-3 text-right tabular-nums text-[#C62828]">{rands2(h.orders * SERVICE_FEE_CENTS)}</td>
                    <td className="px-3 py-3 text-right tabular-nums text-[#1F7A3A]">{rands2(h.netCents)}</td>
                    <td className="px-3 py-3"><StatusChip label={h.status} {...STATUS_STYLE[h.status]} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Section>

      {data.rows.length > 1 && (
        <Section title="By store">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-line text-xs font-bold uppercase tracking-wide text-ink-muted">
                  {['Store', 'Orders', 'Sales', 'Fees', 'Paid to you', 'Share of sales'].map((h, i) => (
                    <th key={h} scope="col" className={`px-3 py-2 ${i === 0 || i === 5 ? 'text-left' : 'text-right'}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.rows.map((r) => {
                  const share = s.grossCents ? (r.grossCents / s.grossCents) * 100 : 0;
                  return (
                    <tr key={r.storeId} className="border-b border-line-soft">
                      <th scope="row" className="px-3 py-3 text-left font-semibold">{r.name}</th>
                      <td className="px-3 py-3 text-right tabular-nums">{n(r.orders)}</td>
                      <td className="px-3 py-3 text-right tabular-nums">{rands2(r.grossCents)}</td>
                      <td className="px-3 py-3 text-right tabular-nums text-[#C62828]">{rands2(r.orders * SERVICE_FEE_CENTS)}</td>
                      <td className="px-3 py-3 text-right tabular-nums text-[#1F7A3A]">{rands2(r.grossCents - r.orders * SERVICE_FEE_CENTS)}</td>
                      <td className="px-3 py-3">
                        <span className="flex items-center gap-2">
                          <span aria-hidden="true" className="h-2 w-16 overflow-hidden rounded-full bg-[#EDE7DD]"><span className="block h-full rounded-full bg-brand" style={{ width: `${share}%` }} /></span>
                          <span className="tabular-nums">{share.toFixed(1)}%</span>
                        </span>
                      </td>
                    </tr>
                  );
                })}
                <tr className="bg-page font-bold">
                  <th scope="row" className="px-3 py-3 text-left">All stores</th>
                  <td className="px-3 py-3 text-right tabular-nums">{n(s.orders)}</td>
                  <td className="px-3 py-3 text-right tabular-nums">{rands2(s.grossCents)}</td>
                  <td className="px-3 py-3 text-right tabular-nums">{rands2(s.feesCents)}</td>
                  <td className="px-3 py-3 text-right tabular-nums">{rands2(s.netCents)}</td>
                  <td className="px-3 py-3">100%</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Section>
      )}

      <Section>
        <Reveal openLabel="How the R2.00 fee works at different order sizes" closeLabel="Hide fee examples">
          <FeeExamples avgCents={s.orders ? s.grossCents / s.orders : 0} />
        </Reveal>
      </Section>
    </>
  );
}

/** FR-433 to FR-435: the flat fee is a bigger slice of a small order. Anything over 10% is flagged High. */
function FeeExamples({ avgCents }: { avgCents: number }) {
  const [text, setText] = useState('');
  const rows: { label?: string; cents: number; avg?: boolean }[] = [
    { cents: 2800, label: 'Smallest order' },
    { cents: 5000 },
    { cents: 12000, label: 'Typical target' },
    { cents: Math.round(avgCents), label: 'Your average', avg: true },
    { cents: 50000 },
  ].sort((a, b) => a.cents - b.cents);
  const typed = Math.round(Number(text.replace(',', '.')) * 100);
  const line = (cents: number) => {
    const pct = (SERVICE_FEE_CENTS / cents) * 100;
    return { pct, net: cents - SERVICE_FEE_CENTS, high: pct > 10 };
  };
  const t = typed > 0 ? line(typed) : null;
  return (
    <div className="flex flex-col gap-4">
      <label className="flex max-w-[360px] flex-col gap-1 text-[13px] font-semibold text-ink-soft">
        Try an order value
        <span className="flex items-center gap-2">
          <span className="text-base font-bold text-ink">R</span>
          <input inputMode="decimal" value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. 85" className="min-h-[44px] w-32 rounded-xl border border-line-strong bg-white px-3 text-base font-normal text-ink" />
        </span>
      </label>
      {t && (
        <p className="m-0 text-sm" data-testid="fee-try">
          On a {rands2(typed)} order you keep <b className="text-[#1F7A3A]">{rands2(t.net)}</b>. The fee is {rands2(SERVICE_FEE_CENTS)}, which is {t.pct.toFixed(2)}% of the order.{' '}
          {t.high && <span className="rounded-full bg-[#FEF0D3] px-2 py-0.5 text-xs font-bold text-[#7A3E06]">High</span>}
        </p>
      )}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[460px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-line text-xs font-bold uppercase tracking-wide text-ink-muted">
              {['Order value', 'Fee', 'You keep', 'Fee as % of order'].map((h, i) => (
                <th key={h} scope="col" className={`px-3 py-2 ${i ? 'text-right' : 'text-left'}`}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const l = line(r.cents);
              return (
                <tr key={r.cents + (r.label ?? '')} className={`border-b border-line-soft ${r.avg ? 'bg-page font-bold' : ''}`}>
                  <th scope="row" className="px-3 py-3 text-left font-semibold">
                    {rands2(r.cents)} {r.label && <span className="ml-1 text-xs font-medium text-ink-muted">{r.label}</span>}
                  </th>
                  <td className="px-3 py-3 text-right tabular-nums text-[#C62828]">{rands2(SERVICE_FEE_CENTS)}</td>
                  <td className="px-3 py-3 text-right tabular-nums text-[#1F7A3A]">{rands2(l.net)}</td>
                  <td className="px-3 py-3 text-right tabular-nums">{l.pct.toFixed(2)}% {l.high && <span className="ml-1 rounded-full bg-[#FEF0D3] px-2 py-0.5 text-xs font-bold text-[#7A3E06]">High</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Figure({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div>
      <div className="text-[13px] text-ink-soft">{label}</div>
      <div className="font-sans text-xl font-bold tabular-nums" style={tone ? { color: tone } : undefined}>{value}</div>
    </div>
  );
}


