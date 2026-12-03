import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import { Card, CardTitle } from './Card';
import type { Sales } from './types';
import { dayLabel } from './format';

export default function SalesTrend({ data, subtitle }: { data: Sales; subtitle: string }) {
  const cur = data.dailyTrend ?? [];
  const prior = data.priorTrend ?? [];
  const rows = cur.map((r, i) => ({ day: dayLabel(r.date, cur.length), current: r.sales, prior: prior[i]?.sales }));
  const top = rows.reduce((a, r) => (r.current > a.current ? r : a), rows[0] ?? { day: '', current: 0 });
  return (
    <Card className="min-w-0">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <CardTitle title="Sales trend" subtitle={`Daily sales · ${subtitle}`} />
        <div className="flex items-center gap-4 text-[13px] text-ink-soft">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1 w-3.5 rounded-xs bg-brand" />
            This period
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 border-t-2 border-dashed border-side-label" />
            Prior period
          </span>
        </div>
      </div>
      <div
        className="mt-3 h-[240px]"
        role="img"
        aria-label={rows.length ? `Line chart of daily sales, ${subtitle}, against the prior period. The best day is ${top.day} at about R${Math.round(top.current)}.` : 'No sales for this period'}
      >
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={rows} margin={{ top: 10, right: 12, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F28C28" stopOpacity={0.22} />
                <stop offset="100%" stopColor="#F28C28" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#EFEAE3" vertical={false} />
            <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fill: '#6F655A', fontSize: 12 }} />
            <YAxis
              domain={[0, 'auto']}
              tickFormatter={(v: number) => `R${v}`}
              tickLine={false}
              axisLine={false}
              width={52}
              tick={{ fill: '#6F655A', fontSize: 11 }}
            />
            <Area type="monotone" dataKey="current" stroke="none" fill="url(#salesFill)" isAnimationActive={false} />
            <Line type="monotone" dataKey="prior" stroke="#A39A8E" strokeWidth={2} strokeDasharray="5 5" dot={false} />
            <Line
              type="monotone"
              dataKey="current"
              stroke="#F28C28"
              strokeWidth={3}
              dot={{ r: 4.5, fill: '#F28C28', stroke: '#fff', strokeWidth: 2 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
