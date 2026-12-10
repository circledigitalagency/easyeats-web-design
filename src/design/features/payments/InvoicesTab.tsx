import { useMemo, useState } from 'react';
import { csv, dayLabel, downloadText, rands2, statementPdf } from '../reports/calc';
import { Loading, Section, StatusChip } from '../reports/parts';
import { useStore } from '../../components/StoreContext';
import { useReport } from '../reports/useReport';
import { paymentsApi } from './api';
import { invoiceSummary } from './calc';
import { FIELD } from './parts';
import { VAT_RATE, type Invoice } from './types';
import { Pager, usePaged } from '../../components/ui/Pager';

const CHIP = {
  paid: { label: 'Paid', bg: '#DCFCE7', fg: '#166534', icon: 'M5 12.5l4.5 4.5L19 7.5' },
  unpaid: { label: 'Unpaid', bg: '#FEF0D3', fg: '#7A3E06', icon: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7.5V12l3 2' },
};
const ICON_BTN = 'inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-[#D9D1C5] bg-white text-ink-soft hover:bg-page hover:text-ink';

function download(i: Invoice) {
  downloadText(
    `${i.number}.pdf`,
    statementPdf([`Tax invoice ${i.number}`, '', `EasyEats service fees, ${i.periodLabel}`, `Issued: ${dayLabel(i.issued)}`, `Due: ${dayLabel(i.due)}`, '', `Net amount: ${rands2(i.netCents)}`, `VAT (${VAT_RATE * 100}%): ${rands2(i.vatCents)}`, `Total payable: ${rands2(i.totalCents)}`, `Status: ${CHIP[i.status].label}`]),
    'application/pdf',
  );
}

/** What EasyEats has billed you for its fees, with VAT. */
export default function InvoicesTab() {
  const storeId = useStore().store?.id ?? '';
  const { data, failed, retry } = useReport(() => paymentsApi.invoices(storeId), `invoices-${storeId}`);
  const [year, setYear] = useState('all');
  const years = useMemo(() => [...new Set((data ?? []).map((i) => i.issued.slice(0, 4)))].sort().reverse(), [data]);
  const rows = (data ?? []).filter((i) => year === 'all' || i.issued.startsWith(year));
  const paged = usePaged(rows, year);
  if (!data) return <Loading failed={failed} retry={retry} />;
  const thisYear = String(new Date().getFullYear());
  const s = invoiceSummary(data, thisYear);

  return (
    <>
      <Section>
        <div className="flex flex-wrap items-stretch gap-4">
          <div className={`flex min-w-[240px] flex-1 flex-col gap-1 rounded-2xl p-5 ${s.outstandingCents ? 'bg-warn-tint' : 'bg-[#E9F6EE]'}`}>
            <span className="text-xs font-bold uppercase tracking-wider text-st-incoming-fg">{s.outstandingCents ? 'Outstanding' : 'All paid up'}</span>
            <span className="font-sans text-[38px] font-extrabold leading-tight tracking-tight tabular-nums">{rands2(s.outstandingCents)}</span>
            {s.outstandingCents > 0 && <span className="text-sm text-st-incoming-fg">Please pay before the due date on the invoice.</span>}
          </div>
          {[[`Paid in ${thisYear}`, rands2(s.paidYtdCents)], [`VAT charged in ${thisYear}`, rands2(s.vatCents)]].map(([l, val]) => (
            <div key={l} className="flex min-w-[200px] flex-1 flex-col justify-center gap-1 rounded-2xl border border-line p-5">
              <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">{l}</span>
              <span className="font-sans text-[28px] font-extrabold leading-tight tracking-tight tabular-nums">{val}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section
        title="Invoice history"
        hint="Your monthly invoices from EasyEats."
        aside={
          years.length > 1 && (
            <select aria-label="Year" value={year} onChange={(e) => setYear(e.target.value)} className={FIELD}>
              <option value="all">All time</option>
              {years.map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
          )
        }
      >
        {rows.length === 0 ? (
          <p className="m-0 py-8 text-center text-sm text-ink-muted">No invoices have been issued yet.</p>
        ) : (
          <div role="table" aria-label="Invoices" className="-mx-6 border-y border-line-soft">
            <div role="row" className="hidden bg-[#FBF9F6] px-6 py-3 text-xs font-bold uppercase tracking-wider text-ink-muted md:flex md:gap-3">
              <span role="columnheader" className="flex-[1.4]">Invoice</span>
              <span role="columnheader" className="flex-[1.2]">Period</span>
              <span role="columnheader" className="flex-1">Issued</span>
              <span role="columnheader" className="flex-1 text-right">Net</span>
              <span role="columnheader" className="flex-1 text-right">VAT ({VAT_RATE * 100}%)</span>
              <span role="columnheader" className="flex-1 text-right">Total</span>
              <span role="columnheader" className="flex-[1.1] pl-3">Status</span>
              <span role="columnheader" className="w-11" />
            </div>
            {paged.shown.map((i) => {
              const c = CHIP[i.status];
              return (
                <div key={i.id} role="row" className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-line-soft px-6 py-3.5 first:border-t-0 md:flex-nowrap md:gap-3">
                  <div role="cell" className="font-mono text-[13px] font-bold md:flex-[1.4]">{i.number}</div>
                  <div role="cell" className="text-sm md:flex-[1.2]">{i.periodLabel}</div>
                  <div role="cell" className="order-last basis-full text-[13px] text-ink-soft md:order-0 md:flex-1 md:basis-0 md:text-sm">
                    Issued {dayLabel(i.issued)}
                    {i.status === 'unpaid' && <> · due {dayLabel(i.due)}</>}
                  </div>
                  <div role="cell" className="ml-auto text-sm tabular-nums md:ml-0 md:flex-1 md:text-right">
                    <span className="mr-1 text-xs text-ink-muted md:hidden">Net</span>
                    {rands2(i.netCents)}
                  </div>
                  <div role="cell" className="text-sm tabular-nums md:flex-1 md:text-right">
                    <span className="mr-1 text-xs text-ink-muted md:hidden">VAT</span>
                    {rands2(i.vatCents)}
                  </div>
                  <div role="cell" className="text-sm font-bold tabular-nums md:flex-1 md:text-right">
                    <span className="mr-1 text-xs font-normal text-ink-muted md:hidden">Total</span>
                    {rands2(i.totalCents)}
                  </div>
                  <div role="cell" className="md:flex-[1.1] md:pl-3">
                    <StatusChip {...c} />
                  </div>
                  <div role="cell" className="md:w-11">
                    <button type="button" onClick={() => download(i)} className={ICON_BTN} aria-label={`Download ${i.number}`} title="Download PDF">
                      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 20h14" />
                      </svg>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {rows.length > 0 && <Pager page={paged.page} pageSize={paged.size} total={paged.total} noun="invoices" onPage={paged.setPage} />}
        {rows.length > 0 && (
          <button
            type="button"
            onClick={() => downloadText('invoices.csv', csv([['Invoice', 'Period', 'Issued', 'Net (R)', 'VAT (R)', 'Total (R)', 'Status'], ...rows.map((i) => [i.number, i.periodLabel, i.issued, (i.netCents / 100).toFixed(2), (i.vatCents / 100).toFixed(2), (i.totalCents / 100).toFixed(2), CHIP[i.status].label])]))}
            className="inline-flex min-h-[44px] items-center self-start text-sm font-bold text-brand-deep hover:underline"
          >
            Export the list (CSV)
          </button>
        )}
      </Section>
    </>
  );
}
