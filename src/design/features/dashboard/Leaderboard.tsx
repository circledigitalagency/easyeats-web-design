import { useEffect, useState } from 'react';
import { dashboardApi } from '../../integration/dashboardApi';
import { Card, CardTitle } from './Card';
import { rand } from './format';
import type { DashboardParams } from './types';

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
          {rows.map((r, i) => (
            <li key={r.id} className="flex items-center gap-4">
              <span className={`flex h-8 w-8 flex-none items-center justify-center rounded-full text-sm font-bold ${i === 0 && top > 0 ? 'bg-brand text-brand-ink' : 'bg-page text-ink-soft'}`} aria-label={`Rank ${i + 1}`}>
                {i + 1}
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="truncate text-[15px] font-semibold">{r.name}</span>
                  <span className="flex-none text-[15px] font-bold tabular-nums">{rand(r.sales)}</span>
                </span>
                <span className="h-2.5 overflow-hidden rounded-full bg-page" role="img" aria-label={`${r.name}: ${rand(r.sales)}`}>
                  <span className="block h-full rounded-full bg-brand" style={{ width: `${top ? Math.max(2, (r.sales / top) * 100) : 0}%` }} />
                </span>
                <span className="text-[12px] text-ink-muted">
                  {r.orders.toLocaleString('en-ZA')} orders{total > 0 ? ` · ${Math.round((r.sales / total) * 100)}% of all sales` : ''}
                </span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
