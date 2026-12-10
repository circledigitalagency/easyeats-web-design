import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { dash } from '../../integration/routes';
import { Card, CardTitle } from './Card';
import Heatmap from './Heatmap';
import Leaderboard from './Leaderboard';
import SalesTrend from './SalesTrend';
import TicketGauge from './TicketGauge';
import { dayLabel, rand } from './format';
import type { DashboardData, DashboardParams } from './types';

export type Section = 'sales' | 'orders' | 'ticket' | 'cancelled' | 'promo';

export const SECTION_TITLE: Record<Section, string> = {
  sales: 'Sales analytics',
  orders: 'Order volume analytics',
  ticket: 'Ticket size analytics',
  cancelled: 'Cancelled orders analytics',
  promo: 'Promotion analytics',
};

const AXIS = { fill: '#6F655A', fontSize: 12 };
const BRAND = '#F28C28';
const MUTED = '#A39A8E';

function Empty({ text }: { text: string }) {
  return <p className="m-0 rounded-xl bg-page px-4 py-8 text-center text-sm text-ink-soft">{text}</p>;
}

/** Orders per day as bars. */
function DailyVolume({ rows, subtitle }: { rows: { date: string; count: number }[]; subtitle: string }) {
  const data = rows.map((r) => ({ day: dayLabel(r.date, rows.length), orders: r.count }));
  return (
    <Card>
      <CardTitle title="Daily order volume" subtitle={subtitle} />
      <div className="mt-3 h-[240px]" role="img" aria-label={data.length ? `Bar chart of orders per day, ${subtitle}` : 'No orders for this period'}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="#EFEAE3" vertical={false} />
            <XAxis dataKey="day" tickLine={false} axisLine={false} tick={AXIS} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={36} tick={AXIS} />
            <Tooltip cursor={{ fill: '#F6F3EE' }} />
            <Bar dataKey="orders" name="Orders" fill={BRAND} radius={[6, 6, 0, 0]} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

function TicketTrend({ data, subtitle }: { data: DashboardData['ticket']; subtitle: string }) {
  const cur = data.dailyTrend ?? [];
  const prior = data.priorTrend ?? [];
  const rows = cur.map((r, i) => ({ day: dayLabel(r.date, cur.length), current: r.avg, prior: prior[i]?.avg }));
  return (
    <Card className="min-w-0">
      <CardTitle title="Daily average trend" subtitle={subtitle} />
      <div className="mt-3 h-[240px]" role="img" aria-label="Line chart of the daily average ticket against the prior period">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{ top: 10, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="#EFEAE3" vertical={false} />
            <XAxis dataKey="day" tickLine={false} axisLine={false} tick={AXIS} />
            <YAxis tickFormatter={(v: number) => `R${v}`} tickLine={false} axisLine={false} width={52} tick={AXIS} />
            <Tooltip formatter={(v) => rand(Number(v))} />
            <Legend iconType="plainline" />
            <Line type="monotone" dataKey="prior" name="Prior" stroke={MUTED} strokeWidth={2} strokeDasharray="5 5" dot={false} isAnimationActive={false} />
            <Line type="monotone" dataKey="current" name="Current" stroke={BRAND} strokeWidth={3} dot={{ r: 4, fill: BRAND, stroke: '#fff', strokeWidth: 2 }} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

function CategoryTable({ rows }: { rows: NonNullable<DashboardData['ticket']['categoryBreakdown']> }) {
  return (
    <Card>
      <CardTitle title="Category breakdown" subtitle="Average ticket and orders by menu category" />
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[480px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-line text-left text-ink-muted">
              <th className="py-2 pr-3 font-semibold">Category</th>
              <th className="py-2 pr-3 text-right font-semibold">Avg ticket size</th>
              <th className="py-2 pr-3 text-right font-semibold">Orders</th>
              <th className="py-2 text-right font-semibold">Contribution</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.category} className="border-b border-line-soft">
                <td className="py-3 pr-3 font-semibold">{c.category}</td>
                <td className="py-3 pr-3 text-right tabular-nums">{`R${Number(c.avgTicket).toFixed(2).replace('.', ',')}`}</td>
                <td className="py-3 pr-3 text-right tabular-nums">{c.orderCount}</td>
                <td className="py-3">
                  <span className="flex items-center justify-end gap-3">
                    <span className="h-2 w-24 overflow-hidden rounded-full bg-line-soft">
                      <span className="block h-2 rounded-full bg-brand" style={{ width: `${Math.min(100, c.contribution)}%` }} />
                    </span>
                    <span className="w-12 text-right tabular-nums text-ink-soft">{c.contribution}%</span>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

const PARTIES = [
  { key: 'customer', name: 'Customer', colour: '#D0342C', status: 'Customer initiated' },
  { key: 'restaurant', name: 'Restaurant', colour: '#E0952F', status: 'Restaurant initiated' },
  { key: 'unknown', name: 'Unknown', colour: '#A39A8E', status: 'Not recorded' },
] as const;

function CancelPanel({ data, subtitle, total }: { data: DashboardData['cancellations']; subtitle: string; total: number }) {
  const by = data.byParty ?? {};
  const counts = PARTIES.map((p) => ({ ...p, n: Number(by[p.key] ?? 0) }));
  const cancelled = counts.reduce((a, c) => a + c.n, 0);
  const trend = (data.rateTrend ?? []).map((r) => ({ day: dayLabel(r.date, (data.rateTrend ?? []).length), rate: Number(r.rate) }));
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardTitle title="Cancellation by party" subtitle={`${cancelled} cancelled · ${subtitle}`} />
          <div className="mt-6" role="img" aria-label={`Cancelled orders by party: ${counts.map((c) => `${c.name} ${c.n}`).join(', ')}`}>
            <div className="flex h-9 overflow-hidden rounded-xl bg-line-soft">
              {counts.map((c) => (c.n ? <span key={c.key} style={{ width: `${(c.n / cancelled) * 100}%`, background: c.colour }} /> : null))}
            </div>
            <ul className="m-0 mt-4 flex list-none flex-wrap gap-x-5 gap-y-2 p-0 text-sm">
              {counts.map((c) => (
                <li key={c.key} className="inline-flex items-center gap-2">
                  <span className="h-3 w-3 rounded-sm" style={{ background: c.colour }} />
                  {c.name} <strong className="font-bold">{c.n}</strong>
                </li>
              ))}
            </ul>
          </div>
        </Card>
        <Card className="min-w-0">
          <CardTitle title="Cancellation rate trend" subtitle="Share of orders cancelled each day" />
          <div className="mt-3 h-[200px]" role="img" aria-label="Line chart of the daily cancellation rate">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trend} margin={{ top: 10, right: 30, bottom: 0, left: 0 }}>
                <CartesianGrid stroke="#EFEAE3" vertical={false} />
                <XAxis dataKey="day" tickLine={false} axisLine={false} tick={AXIS} />
                <YAxis domain={[0, 'auto']} tickFormatter={(v: number) => `${v}%`} tickLine={false} axisLine={false} width={44} tick={AXIS} />
                <Tooltip formatter={(v) => `${Number(v).toFixed(1)}%`} />
                <ReferenceLine y={8} stroke="#E0952F" strokeDasharray="4 4" label={{ value: '8%', fill: '#8A4B0E', fontSize: 11, position: 'right' }} />
                <ReferenceLine y={4} stroke="#3E9B4F" strokeDasharray="4 4" label={{ value: '4%', fill: '#14633A', fontSize: 11, position: 'right' }} />
                <Line type="monotone" dataKey="rate" stroke="#D0342C" strokeWidth={3} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
      <Card>
        <CardTitle title="Cancellation summary" subtitle={`${total} orders in this period`} />
        <table className="mt-3 w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-line text-left text-ink-muted">
              <th className="py-2 pr-3 font-semibold">Cancelled by</th>
              <th className="py-2 pr-3 text-right font-semibold">Count</th>
              <th className="py-2 pr-3 text-right font-semibold">Share of orders</th>
              <th className="py-2 text-right font-semibold">Status</th>
            </tr>
          </thead>
          <tbody>
            {counts.filter((c) => c.key !== 'unknown' || c.n > 0).map((c) => (
              <tr key={c.key} className="border-b border-line-soft">
                <td className="py-3 pr-3 font-semibold">{c.name}</td>
                <td className="py-3 pr-3 text-right tabular-nums">{c.n}</td>
                <td className="py-3 pr-3 text-right tabular-nums">{total ? `${((c.n / total) * 100).toFixed(1)}%` : '0%'}</td>
                <td className="py-3 text-right font-semibold" style={{ color: c.colour }}>
                  {c.status}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

const FUNNEL = ['Promotions menu opened', 'Promotion selected', 'Meal selected', 'Confirmed & checkout', 'Payment completed'];
const FUNNEL_FILL = ['#F28C28', '#F5A455', '#F9BD82', '#B9AC9B', '#6F655A'];

function PromoPanel({ promo }: { promo: DashboardData['promo'] }) {
  const list = promo.promotions ?? [];
  const withFunnel = list.find((p) => p.funnel?.length);
  const roi = Number(promo.overallRoi ?? 0);
  if (!list.length) return <Empty text="No promotion has run in this period." />;
  const funnel = withFunnel?.funnel ?? [];
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          ['Overall ROI', `${Math.round(roi)}%`, roi >= 0 ? 'text-good' : 'text-st-declined-accent'],
          ['Attributed revenue', rand(promo.totalRevenue), ''],
          ['Ad spend', rand(promo.totalAdSpend), ''],
        ].map(([l, v, c]) => (
          <div key={l} className="rounded-2xl bg-page px-5 py-4">
            <div className="text-sm text-ink-muted">{l}</div>
            <div className={`mt-1 font-sans text-[30px] font-bold leading-none tabular-nums ${c}`}>{v}</div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.2fr]">
        {funnel.length > 0 && (
          <Card>
            <CardTitle title="Conversion funnel" subtitle={withFunnel?.name} />
            <ol className="m-0 mt-4 flex list-none flex-col gap-3 p-0">
              {funnel.map((n, i) => {
                const prev = funnel[i - 1];
                const drop = prev ? ((n - prev) / prev) * 100 : 0;
                return (
                  <li key={FUNNEL[i]} className="flex flex-col items-center gap-1">
                    <span className="flex h-10 items-center justify-center rounded-xl text-sm font-bold text-white" style={{ width: `${Math.max(22, (n / funnel[0]) * 100)}%`, background: FUNNEL_FILL[i] }}>
                      {n.toLocaleString('en-ZA')}
                    </span>
                    <span className="text-[13px] text-ink-soft">
                      {FUNNEL[i]}
                      {i > 0 && <span className="ml-2 text-st-declined-accent">{drop.toFixed(1)}%</span>}
                    </span>
                  </li>
                );
              })}
            </ol>
          </Card>
        )}
        <Card className={funnel.length ? '' : 'lg:col-span-2'}>
          <CardTitle title="Promotion performance" subtitle="Return on each promotion this period" />
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[420px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-line text-left text-ink-muted">
                  <th className="py-2 pr-3 font-semibold">Promotion</th>
                  <th className="py-2 pr-3 font-semibold">Status</th>
                  <th className="py-2 pr-3 text-right font-semibold">ROI</th>
                  <th className="py-2 pr-3 text-right font-semibold">Revenue</th>
                  <th className="py-2 text-right font-semibold">Orders</th>
                </tr>
              </thead>
              <tbody>
                {list.map((p) => (
                  <tr key={p.name} className="border-b border-line-soft">
                    <td className="py-3 pr-3 font-semibold">{p.name}</td>
                    <td className="py-3 pr-3">
                      <span className="rounded-full bg-st-completed-bg px-2.5 py-0.5 text-xs font-bold uppercase text-st-completed-fg">{p.status}</span>
                    </td>
                    <td className={`py-3 pr-3 text-right font-bold tabular-nums ${p.roi < 0 ? 'text-st-declined-accent' : 'text-good'}`}>{Math.round(p.roi)}%</td>
                    <td className="py-3 pr-3 text-right tabular-nums">{rand(p.revenue)}</td>
                    <td className="py-3 text-right tabular-nums">{p.redemptions}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}

interface Props {
  section: Section;
  data: DashboardData;
  subtitle: string;
  avg: number;
  target: number;
  totalOrders: number;
  stores: { id: string; name: string }[];
  params: DashboardParams;
}

/** The detail for whichever key figure is selected. It sits under the cards, so the figure and its explanation read together. */
export default function AnalyticsPanel({ section, data, subtitle, avg, target, totalOrders, stores, params }: Props) {
  const reports = section === 'sales' || section === 'ticket' ? 'rev' : section === 'promo' ? null : 'ful';
  return (
    <section aria-label={SECTION_TITLE[section]} className="rounded-[20px] border border-line bg-white p-6 shadow-card">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="m-0 font-heading text-[22px] font-normal tracking-tight">{SECTION_TITLE[section]}</h2>
        {reports && (
          <Link to={dash(`/reports?tab=${reports}`)} className="inline-flex min-h-[40px] items-center rounded-xl border border-line-strong bg-white px-4 text-sm font-bold hover:bg-page">
            Open full reports
          </Link>
        )}
      </div>

      {section === 'sales' && (
        <div className={`grid grid-cols-1 gap-4 ${stores.length > 1 ? 'xl:grid-cols-[2fr_1fr]' : ''}`}>
          <SalesTrend data={data.sales} subtitle={subtitle} />
          {stores.length > 1 && <Leaderboard stores={stores} params={{ ...params, franchiseId: undefined }} subtitle={subtitle} />}
        </div>
      )}

      {section === 'orders' && (
        <div className="flex flex-col gap-4">
          <Heatmap grid={data.orders.heatmap} subtitle={subtitle} />
          <DailyVolume rows={data.orders.dailyVolume ?? []} subtitle={subtitle} />
        </div>
      )}

      {section === 'ticket' && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(260px,1fr)_2fr]">
            <TicketGauge average={avg} target={target} />
            <TicketTrend data={data.ticket} subtitle={subtitle} />
          </div>
          {(data.ticket.categoryBreakdown?.length ?? 0) > 0 && <CategoryTable rows={data.ticket.categoryBreakdown!} />}
        </div>
      )}

      {section === 'cancelled' && <CancelPanel data={data.cancellations} subtitle={subtitle} total={totalOrders} />}

      {section === 'promo' && <PromoPanel promo={data.promo} />}
    </section>
  );
}
