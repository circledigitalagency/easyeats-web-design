import { useEffect, useState } from 'react';
import { dashboardApi } from '../../integration/dashboardApi';
import { Card, CardTitle } from './Card';
import { rand } from './format';
import type { DashboardParams } from './types';

/** One colour per place, so each franchise is easy to spot. Solid for the bar and badge, a light tint behind the share. */
const COLOURS = [
  { solid: '#E8913A', tint: '#FCEBD6', ink: '#8A4B0E' },
  { solid: '#1F9D55', tint: '#DDF3E6', ink: '#14633A' },
  { solid: '#3B6FE0', tint: '#E1EAFC', ink: '#1F3F94' },
  { solid: '#8B5CF6', tint: '#EDE5FD', ink: '#5B21B6' },
  { solid: '#0EA5A4', tint: '#D7F2F1', ink: '#0B6463' },
  { solid: '#E0507A', tint: '#FBE1E9', ink: '#9B2349' },
];
const colourAt = (i: number) => COLOURS[i % COLOURS.length];

interface Row {
  id: string;
  name: string;
  sales: number;
  orders: number;
}

/**
 * Franchises ranked by sales for the chosen period. Only for people with more than one franchise.
 * It asks for each franchise's summary on its own, so it needs no call their dashboard does not already have.
 */
export default function Leaderboard({ stores, params, subtitle }: { stores: { id: string; name: string }[]; params: DashboardParams; subtitle: string }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [failed, setFailed] = useState(false);
  const key = JSON.stringify([params.days, params.startDate, params.endDate, stores.map((s) => s.id)]);

  useEffect(() => {
    let alive = true;
    setFailed(false);
    Promise.all(
      stores.map((s) =>
        dashboardApi.summary({ days: params.days, startDate: params.startDate, endDate: params.endDate, franchiseId: s.id }).then(
          (r): Row => ({ id: s.id, name: s.name, sales: Number(r.sales?.value ?? 0), orders: Number(r.orderVolume?.value ?? 0) }),
        ),
      ),
    ).then(
      (r) => alive && setRows(r.sort((a, b) => b.sales - a.sales)),
      () => alive && (setFailed(true), setRows([])),
    );
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const top = rows?.[0]?.sales ?? 0;
  const total = rows?.reduce((a, r) => a + r.sales, 0) ?? 0;

  return (
    <Card>
      <CardTitle title="Franchise leaderboard" subtitle={`Sales by franchise · ${subtitle}`} />
      {!rows ? (
        <p className="m-0 mt-5 text-sm text-ink-muted">Loading…</p>
      ) : failed ? (
        <p className="m-0 mt-5 text-sm text-ink-muted">The leaderboard could not be loaded.</p>
      ) : (
        <ol className="m-0 mt-5 flex list-none flex-col gap-4 p-0">
          {rows.map((r, i) => {
            const c = colourAt(i);
            return (
              <li key={r.id} className="flex items-center gap-4">
                <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full text-sm font-bold text-white" style={{ backgroundColor: c.solid }} aria-label={`Rank ${i + 1}`}>
                  {i + 1}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="truncate text-[15px] font-semibold">{r.name}</span>
                    <span className="flex-none text-[15px] font-bold tabular-nums" style={{ color: c.ink }}>
                      {rand(r.sales)}
                    </span>
                  </span>
                  <span className="h-2.5 overflow-hidden rounded-full" style={{ backgroundColor: c.tint }} role="img" aria-label={`${r.name}: ${rand(r.sales)}`}>
                    <span className="block h-full rounded-full" style={{ width: `${top ? Math.max(2, (r.sales / top) * 100) : 0}%`, backgroundColor: c.solid }} />
                  </span>
                  <span className="flex items-center gap-2 text-[12px] text-ink-muted">
                    {r.orders.toLocaleString('en-ZA')} orders
                    {total > 0 && (
                      <span className="rounded-full px-2 py-0.5 font-bold" style={{ backgroundColor: c.tint, color: c.ink }}>
                        {Math.round((r.sales / total) * 100)}% of all sales
                      </span>
                    )}
                  </span>
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </Card>
  );
}
