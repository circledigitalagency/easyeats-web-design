import { useState } from 'react';
import PageHeader from '../../components/PageHeader';
import BankingTab from './BankingTab';
import InvoicesTab from './InvoicesTab';
import PayoutsTab from './PayoutsTab';

type Tab = 'pay' | 'inv' | 'bank';
const TABS: [Tab, string][] = [
  ['pay', 'Payouts'],
  ['inv', 'Invoices'],
  ['bank', 'Banking'],
];

/** What you earned, what EasyEats charged, and where it is paid. */
export default function PaymentsPage() {
  const [tab, setTab] = useState<Tab>('pay');
  return (
    <>
      <PageHeader title="Payments" description="Your payouts order by order, the invoices for EasyEats fees, and the account we pay into." />
      <div className="flex flex-col gap-5 px-4 py-6 sm:px-8">
        <div role="tablist" aria-label="Payments" className="flex gap-6 border-b border-line">
          {TABS.map(([k, label]) => (
            <button key={k} type="button" role="tab" id={`ptab-${k}`} aria-selected={tab === k} aria-controls="pay-panel" onClick={() => setTab(k)} className={`-mb-px min-h-[44px] border-b-[3px] px-1 text-[15px] font-bold ${tab === k ? 'border-brand text-ink' : 'border-transparent text-ink-soft hover:text-ink'}`}>
              {label}
            </button>
          ))}
        </div>
        <div role="tabpanel" id="pay-panel" aria-labelledby={`ptab-${tab}`} className="overflow-hidden rounded-2xl border border-line bg-white">
          {tab === 'pay' && <PayoutsTab />}
          {tab === 'inv' && <InvoicesTab />}
          {tab === 'bank' && <BankingTab />}
        </div>
      </div>
    </>
  );
}
