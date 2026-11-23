import { useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/Icon';
import PageHeader from '../../components/PageHeader';
import Cancellations from './Cancellations';
import Heatmap from './Heatmap';
import KpiCard, { Trend, WarnChip } from './KpiCard';
import LiveOrders from './LiveOrders';
import SalesTrend from './SalesTrend';
import TicketGauge from './TicketGauge';
import TopItems from './TopItems';
import { RANGES, type Range } from './data';

export default function DashboardPage() {
  const [range, setRange] = useState<Range>('Last 7 days');

  return (
    <>
      <PageHeader title="Dashboard">
        <span className="inline-flex items-center gap-2 text-[13px] text-ink-muted">
          <span className="h-2 w-2 rounded-full bg-[#3E9B4F]" />
          Last updated 09:32
        </span>
        <span className="flex-1" />
        <div role="group" aria-label="Date range" className="inline-flex overflow-hidden rounded-xl border border-line-strong bg-white">
          {RANGES.map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={range === r}
              onClick={() => setRange(r)}
              className={`min-h-[44px] border-r border-line-soft px-3.5 text-sm font-semibold last:border-r-0 ${
                range === r ? 'bg-brand-tint text-brand-deep' : 'bg-white text-ink-soft hover:bg-page'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-line-strong bg-white px-4 text-sm font-semibold"
        >
          <Icon name="download" size={16} strokeWidth={2} />
          Export
        </button>
      </PageHeader>

      <div className="flex flex-col gap-6 px-8 pb-12 pt-7">
        <Link
          to="/orders"
          className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-[18px] bg-side-raised px-5 py-4 text-white"
        >
          <span className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-brand text-brand-ink">
            <Icon name="clock" size={20} strokeWidth={2.2} />
          </span>
          <span className="flex flex-[1_1_280px] flex-col">
            <span className="text-base font-semibold">3 orders are waiting for you</span>
            <span className="text-sm text-side-text">
              Accept or decline within 2 minutes of payment, or EasyEats will call the store.
            </span>
          </span>
          <span className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-brand px-4 text-sm font-bold text-brand-ink">
            Go to Transactions
            <Icon name="arrowRight" size={16} strokeWidth={2.4} />
          </span>
        </Link>

        <section aria-label="Key figures" className="grid grid-cols-[repeat(auto-fit,minmax(230px,1fr))] gap-4">
          <KpiCard label="Sales" value="R12,480" caption="Excl. delivery & platform fees" accent="border-t-brand" footer={<Trend text="14.2% vs prev. period" />} />
          <KpiCard label="Order volume" value="247" caption="Incl. 3 paid cancellations" accent="border-t-[#3E9B4F]" footer={<Trend text="8.6% vs prev. period" />} />
          <KpiCard label="Avg. ticket size" value="R132" caption="Target: R150 · Incl. item tax" accent="border-t-[#C9852B]" footer={<WarnChip text="88% of target" />} />
          <KpiCard
            label="Cancelled orders"
            value={
              <>
                14 <span className="text-xl font-bold text-ink-muted">/ 5.7%</span>
              </>
            }
            caption="Of total orders this period"
            accent="border-t-[#D0342C]"
            footer={<WarnChip text="Amber · 4–8% range" />}
          />
        </section>

        <section aria-label="Trends" className="grid grid-cols-1 gap-4 xl:grid-cols-[2fr_1fr_1fr]">
          <SalesTrend />
          <TicketGauge />
          <Cancellations />
        </section>

        <Heatmap />

        <section aria-label="Orders and menu" className="grid grid-cols-1 gap-4 lg:grid-cols-[3fr_2fr]">
          <LiveOrders />
          <TopItems />
        </section>
      </div>
    </>
  );
}
