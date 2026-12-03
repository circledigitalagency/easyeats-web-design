import { Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer } from 'recharts';
import { Card, CardTitle } from './Card';
import type { Cancellations as CancellationData } from './types';

export default function Cancellations({ data }: { data: CancellationData }) {
  const by = data.byParty ?? {};
  const CANCELLATIONS = { customer: Number(by.customer ?? 0), restaurant: Number(by.restaurant ?? 0) };
  const unknown = Number(by.unknown ?? 0);
  const parts = [
    { name: 'Customer', value: CANCELLATIONS.customer, color: '#C9852B' },
    { name: 'Restaurant', value: CANCELLATIONS.restaurant, color: '#D0342C' },
    ...(unknown ? [{ name: 'Unknown', value: unknown, color: '#A39A8E' }] : []),
  ];
  const total = CANCELLATIONS.customer + CANCELLATIONS.restaurant + unknown;
  const CANCELLATION_RATE_TREND = (data.rateTrend ?? []).map((r) => ({ v: Number(r.rate) }));
  return (
    <Card className="flex min-w-0 flex-col">
      <CardTitle title="Cancellations" subtitle={`By party · ${total} total`} />
      <div className="flex items-center justify-center gap-5 pb-2 pt-4">
        <div
          className="relative h-[140px] w-[140px]"
          role="img"
          aria-label={`Donut: ${CANCELLATIONS.customer} of ${total} cancellations by customers, ${CANCELLATIONS.restaurant} by the restaurant`}
        >
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={parts} dataKey="value" innerRadius={48} outerRadius={68} startAngle={90} endAngle={-270} stroke="none" isAnimationActive={false}>
                {parts.map((p) => (
                  <Cell key={p.name} fill={p.color} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-xs text-ink-muted">Total</span>
            <span className="font-sans text-[30px] font-bold leading-none">{total}</span>
          </div>
        </div>
        <ul className="m-0 flex list-none flex-col gap-2.5 p-0 text-sm">
          {parts.map((p) => (
            <li key={p.name} className="inline-flex items-center gap-2">
              <span className="h-3 w-3 rounded-sm" style={{ background: p.color }} />
              {p.name} <strong className="font-bold">{p.value}</strong>
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-auto border-t border-line-soft pt-3">
        <span className="text-[13px] text-ink-muted">Cancellation rate trend</span>
        <div className="mt-1.5 h-[60px]" role="img" aria-label="Sparkline of the cancellation rate over the period">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={CANCELLATION_RATE_TREND}>
              <Line type="monotone" dataKey="v" stroke="#C9852B" strokeWidth={2.5} dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </Card>
  );
}
