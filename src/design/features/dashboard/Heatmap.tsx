import { pad2 } from '../../lib/format';
import { Card } from './Card';
import { DAYS, HEAT_COLORS, HEAT_NAMES } from './data';

const HOURS = Array.from({ length: 24 }, (_, h) => h);

/** 0 = none ... 5 = peak, scaled to the busiest hour in the data. */
function level(v: number, max: number): number {
  if (!v || v <= 0 || max <= 0) return 0;
  return Math.max(1, Math.min(5, Math.ceil((v / max) * 5)));
}

export default function Heatmap({ grid, subtitle }: { grid?: number[][]; subtitle: string }) {
  // Their grid starts on Sunday. Ours starts on Monday.
  const cell = (d: number, h: number) => Number(grid?.[(d + 1) % 7]?.[h] ?? 0);
  const max = Math.max(0, ...DAYS.flatMap((_, d) => HOURS.map((h) => cell(d, h))));
  return (
    <Card>
      <div className="flex flex-wrap justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <h2 className="m-0 font-heading text-lg font-normal tracking-tight">Order density</h2>
          <span className="text-[13px] text-ink-muted">Darker = more orders · Peak hours highlighted</span>
        </div>
        <span className="text-[13px] text-ink-muted">Orders by hour · {subtitle}</span>
      </div>

      <div className="mt-4 overflow-x-auto">
        <div className="flex min-w-[640px] flex-col gap-1">
          {DAYS.map((day, d) => (
            <div key={day} className="flex items-center gap-2">
              <span className="w-9 flex-none text-xs text-ink-muted">{day}</span>
              <div className="grid flex-1 grid-cols-24 gap-1">
                {HOURS.map((h) => {
                  const lv = level(cell(d, h), max);
                  return (
                    <span
                      key={h}
                      title={`${day} ${pad2(h)}:00 · ${HEAT_NAMES[lv]}`}
                      className="h-[26px] rounded-md"
                      style={{ background: HEAT_COLORS[lv] }}
                    />
                  );
                })}
              </div>
            </div>
          ))}
          <div className="flex items-center gap-2">
            <span className="w-9 flex-none" />
            <div className="grid flex-1 grid-cols-24 gap-1">
              {HOURS.map((h) => (
                <span key={h} className="whitespace-nowrap text-center text-[11px] text-ink-muted">
                  {h % 3 === 0 ? pad2(h) : ''}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <ul className="m-0 mt-4 flex list-none flex-wrap justify-center gap-x-[18px] gap-y-2 p-0 text-xs text-ink-soft">
        {HEAT_NAMES.map((n, i) => (
          <li key={n} className="inline-flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded-sm" style={{ background: HEAT_COLORS[i] }} />
            {n}
          </li>
        ))}
      </ul>
    </Card>
  );
}
