import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import Icon, { type IconName } from '../../components/Icon';
import Notice from '../../components/ui/Notice';
import { Card, CardTitle } from '../dashboard/Card';
import { dayLabel } from '../dashboard/format';
import { promotionsApi } from './api';
import { STATUS_STYLE } from './summary';
import type { PromoStatus, PromotionsOverview } from './types';

const AXIS = { fill: '#6F655A', fontSize: 12 };
const SEG = ['#F28C28', '#3E9B4F', '#3B6FE0', '#8B5CF6', '#A39A8E'];
const n = (v: number) => v.toLocaleString('en-ZA');
const rand = (v: number) => `R${Math.round(v).toLocaleString('en-ZA').replace(/ /g, ' ')}`;
const growth = (v: number, unit = '%') => `${v >= 0 ? '↗ +' : '↘ '}${v}${unit} from last month`;

/** The Analytics tab: how all of this franchise's promotions are doing together. */
export default function PromotionsOverviewView({ storeId }: { storeId: string }) {
  const [o, setO] = useState<PromotionsOverview | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    setO(null);
    setFailed(false);
    promotionsApi.overview(storeId).then(
      (x) => alive && setO(x),
      () => alive && setFailed(true),
    );
    return () => {
      alive = false;
    };
  }, [storeId]);

  if (failed) return <Notice>We could not load the analytics. Please try again.</Notice>;
  if (!o) return <p className="py-16 text-center text-sm text-ink-muted">Loading analytics…</p>;

  const tiles: { label: string; value: string; sub: string; icon: IconName; tone: string }[] = [
    { label: 'Active promotions', value: n(o.activePromotions), sub: `of ${n(o.totalPromotions)} total`, icon: 'check', tone: 'bg-st-accepted-bg text-st-accepted-fg' },
    { label: 'Redemptions this month', value: n(o.monthlyRedemptions), sub: growth(o.redemptionGrowth), icon: 'orders', tone: 'bg-st-completed-bg text-st-completed-fg' },
    { label: 'Revenue impact', value: rand(o.revenueImpact), sub: growth(o.revenueGrowth), icon: 'payments', tone: 'bg-st-accepted-bg text-st-accepted-fg' },
    { label: 'Average ROI', value: `${o.averageRoi}%`, sub: growth(o.roiGrowth, 'pp'), icon: 'reports', tone: 'bg-warn-tint text-warn-fg' },
  ];
  const trend = o.redemptions.map((r) => ({ day: dayLabel(r.date, o.redemptions.length), redemptions: r.redemptions }));
  const segTotal = o.segments.reduce((a, s) => a + Number(s.redemptions ?? 0), 0);

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map((t) => (
          <article key={t.label} className="flex items-start justify-between gap-3 rounded-[18px] border border-line bg-white p-5 shadow-card">
            <div className="flex flex-col gap-1">
              <h3 className="m-0 text-xs font-bold uppercase tracking-wide text-ink-muted">{t.label}</h3>
              <p className="m-0 mt-4 font-sans text-[34px] font-bold leading-none tabular-nums">{t.value}</p>
              <p className={`m-0 mt-1 text-sm font-semibold ${t.sub.includes('↘') ? 'text-st-declined-accent' : t.sub.includes('↗') ? 'text-good' : 'text-ink-muted'}`}>{t.sub}</p>
            </div>
            <span className={`inline-flex h-11 w-11 flex-none items-center justify-center rounded-full ${t.tone}`}>
              <Icon name={t.icon} size={20} strokeWidth={2} />
            </span>
          </article>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card className="min-w-0">
          <CardTitle title="Redemptions over time" subtitle="Daily redemption count across all promotions" />
          <div className="mt-4 h-[280px]" role="img" aria-label="Line chart of promotion redemptions per day">
            {trend.length === 0 ? (
              <p className="py-20 text-center text-sm text-ink-muted">No redemptions yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trend} margin={{ top: 10, right: 12, bottom: 0, left: 0 }}>
                  <CartesianGrid stroke="#EFEAE3" vertical={false} />
                  <XAxis dataKey="day" tickLine={false} axisLine={false} tick={AXIS} interval="preserveStartEnd" minTickGap={24} />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={36} tick={AXIS} />
                  <Tooltip />
                  <Line type="monotone" dataKey="redemptions" name="Redemptions" stroke="#F28C28" strokeWidth={3} dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card className="min-w-0">
          <CardTitle title="Performance by type" subtitle="Redemptions for each kind of promotion" />
          <div className="mt-4 h-[280px]" role="img" aria-label="Bar chart of redemptions by promotion type">
            {o.byType.length === 0 ? (
              <p className="py-20 text-center text-sm text-ink-muted">No redemptions yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={o.byType} layout="vertical" margin={{ top: 0, right: 20, left: 8, bottom: 0 }}>
                  <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} tick={AXIS} />
                  <YAxis type="category" dataKey="type" tickLine={false} axisLine={false} width={110} tick={AXIS} />
                  <Tooltip cursor={{ fill: '#F6F3EE' }} />
                  <Bar dataKey="redemptions" name="Redemptions" fill="#F28C28" radius={[0, 6, 6, 0]} barSize={28} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card className="min-w-0">
          <CardTitle title="Redemptions by segment" subtitle="Who is using your promotions" />
          {o.segments.length === 0 ? (
            <p className="py-20 text-center text-sm text-ink-muted">No redemptions yet.</p>
          ) : (
            <div className="mt-4 flex flex-col items-center">
              <div className="relative h-[240px] w-full" role="img" aria-label={`Donut of redemptions by segment: ${o.segments.map((s) => `${s.name} ${s.value}%`).join(', ')}`}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={o.segments} dataKey="value" nameKey="name" innerRadius={62} outerRadius={100} startAngle={90} endAngle={-270} stroke="none" isAnimationActive={false}>
                      {o.segments.map((s, i) => (
                        <Cell key={s.name} fill={SEG[i % SEG.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => `${v}%`} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-sans text-[30px] font-bold leading-none">{n(segTotal)}</span>
                  <span className="text-sm text-ink-muted">Total</span>
                </div>
              </div>
              <ul className="m-0 mt-2 flex list-none flex-wrap justify-center gap-x-5 gap-y-2 p-0 text-sm">
                {o.segments.map((s, i) => (
                  <li key={s.name} className="inline-flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full" style={{ background: SEG[i % SEG.length] }} />
                    {s.name} <span className="text-ink-muted">{s.value}%</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>

        <Card className="min-w-0">
          <CardTitle title="Top 5 promotions by ROI" subtitle="Which promotions earn back the most" />
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line text-ink-muted">
                  <th className="py-2 pr-2 font-semibold">Promotion</th>
                  <th className="py-2 pr-2 font-semibold">Type</th>
                  <th className="py-2 pr-2 font-semibold">Status</th>
                  <th className="py-2 pr-2 text-right font-semibold">ROI</th>
                  <th className="py-2 pr-2 text-right font-semibold">Revenue</th>
                  <th className="py-2 text-right font-semibold">Used</th>
                </tr>
              </thead>
              <tbody>
                {o.topRoi.map((p) => {
                  const st = STATUS_STYLE[p.status as PromoStatus];
                  return (
                    <tr key={p.name} className="border-b border-line-soft">
                      <td className="py-3 pr-2 font-semibold">{p.name}</td>
                      <td className="py-3 pr-2 text-ink-soft whitespace-nowrap">{p.type}</td>
                      <td className="py-3 pr-2">
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${st?.chip ?? 'bg-st-completed-bg text-st-completed-fg'}`}>{p.status}</span>
                      </td>
                      <td className={`py-3 pr-2 text-right font-bold tabular-nums ${p.roi < 0 ? 'text-st-declined-accent' : 'text-good'}`}>{p.roi}%</td>
                      <td className="py-3 pr-2 text-right tabular-nums whitespace-nowrap">{rand(p.revenue)}</td>
                      <td className="py-3 text-right tabular-nums">{n(p.redemptions)}</td>
                    </tr>
                  );
                })}
                {o.topRoi.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-ink-muted">
                      No ROI figures yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
