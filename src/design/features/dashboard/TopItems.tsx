import { Card } from './Card';
import { TOP_ITEMS } from './data';

export default function TopItems() {
  const max = Math.max(...TOP_ITEMS.map((i) => i.units));
  return (
    <Card className="min-w-0">
      <h2 className="m-0 mb-4 font-heading text-lg font-normal tracking-tight">Top items this week</h2>
      <ol className="m-0 flex list-none flex-col gap-4 p-0">
        {TOP_ITEMS.map((it, i) => (
          <li key={it.name} className="flex flex-col gap-1.5">
            <div className="flex justify-between gap-3 text-sm">
              <span className="font-semibold">
                {i + 1}. {it.name}
              </span>
              <span className="text-ink-muted">{it.units} sold</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-line-soft">
              <div className="h-full rounded-full bg-brand" style={{ width: `${Math.round((it.units / max) * 100)}%` }} />
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}
