import { useMemo, useState } from 'react';
import Switch from '../../components/ui/Switch';
import ItemPicture from './ItemPicture';
import { formatMoney } from './money';
import type { MenuItem, OptionGroup } from './types';
import { Pager, usePaged } from '../../components/ui/Pager';

interface Props {
  items: MenuItem[];
  groups: OptionGroup[];
  categories: string[];
  canManage: boolean;
  onEdit: (item: MenuItem) => void;
  onToggle: (item: MenuItem) => void;
}

const COLS = 'grid grid-cols-[minmax(240px,2.4fr)_minmax(90px,1fr)_minmax(110px,1fr)_minmax(100px,1fr)_150px_80px] items-center gap-4';

export default function ItemsTab({ items, groups, categories, canManage, onEdit, onToggle }: Props) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('All');
  const groupName = useMemo(() => new Map(groups.map((g) => [g.id, g.name])), [groups]);

  const filtered = items.filter((i) => (cat === 'All' || i.category === cat) && (!q.trim() || i.name.toLowerCase().includes(q.trim().toLowerCase())));
  const paged = usePaged(filtered, `${cat}|${q}`);
  const shown = paged.shown;

  return (
    <section aria-label="Menu items" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex min-h-[46px] min-w-[240px] items-center gap-2.5 rounded-xl border border-line-strong bg-white px-3.5">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6F655A" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-4-4" />
          </svg>
          <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search items" aria-label="Search items" className="min-w-0 flex-1 bg-transparent text-[15px] outline-hidden" />
        </label>
        <select aria-label="Category" value={cat} onChange={(e) => setCat(e.target.value)} className="min-h-[46px] rounded-xl border border-line-strong bg-white px-3.5 text-[15px] outline-hidden">
          <option value="All">All categories</option>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>

      <div className="overflow-x-auto">
        <div role="table" aria-label="Menu items" className="min-w-[860px]">
          <div role="row" className={`${COLS} border-b border-line px-3 pb-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-muted`}>
            <span role="columnheader">Item</span>
            <span role="columnheader">Category</span>
            <span role="columnheader">Price</span>
            <span role="columnheader">Questions</span>
            <span role="columnheader">Available</span>
            <span role="columnheader" className="text-right">
              <span className="sr-only">Actions</span>
            </span>
          </div>

          {shown.map((i) => {
            const multi = i.sizes.length > 1;
            const lowest = Math.min(...i.sizes.map((s) => s.priceCents));
            const qs = i.groupIds.map((id) => groupName.get(id)).filter(Boolean) as string[];
            return (
              <div key={i.id} role="row" className={`${COLS} border-b border-line-soft px-3 py-3 hover:bg-[#FBF9F6]`}>
                <div role="cell" className={`flex min-w-0 items-center gap-3 ${i.available ? '' : 'opacity-45'}`}>
                  <ItemPicture image={i.image} name={i.name} className="h-11 w-11 text-lg" />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-[15px] font-semibold">{i.name}</span>
                    <span className="truncate text-[13px] text-ink-muted">{i.description}</span>
                  </span>
                </div>
                <div role="cell" className={`text-sm ${i.available ? '' : 'opacity-45'}`}>{i.category}</div>
                <div role="cell" className={`flex flex-col ${i.available ? '' : 'opacity-45'}`}>
                  <span className="text-[15px] font-semibold tabular-nums">
                    {multi ? 'From ' : ''}
                    {formatMoney(lowest)}
                  </span>
                  {multi && <span className="text-xs text-ink-muted">{i.sizes.length} sizes</span>}
                </div>
                <div role="cell" title={qs.join(', ')} className={`text-sm ${i.available ? '' : 'opacity-45'}`}>
                  {qs.length ? `${qs.length} ${qs.length === 1 ? 'question' : 'questions'}` : 'None'}
                </div>
                <div role="cell" className="flex items-center gap-3">
                  <Switch checked={i.available} disabled={!canManage} onChange={() => onToggle(i)} label={`${i.name} available`} />
                  <span className={`text-[13px] font-semibold ${i.available ? 'text-st-accepted-fg' : 'text-st-declined-fg'}`}>{i.available ? 'Available' : 'Sold out'}</span>
                </div>
                <div role="cell" className="text-right">
                  {canManage && (
                    <button type="button" onClick={() => onEdit(i)} aria-label={`Edit ${i.name}`} className="min-h-[44px] rounded-xl px-4 text-sm font-bold hover:bg-page">
                      Edit
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          {shown.length === 0 && items.length === 0 && (
            <div className="flex flex-col items-center gap-2 px-3 py-14 text-center">
              <p className="m-0 font-heading text-xl font-normal">Your menu is empty</p>
              <p className="m-0 max-w-[420px] text-sm text-ink-muted">Add your first item, or import your whole menu from a CSV file. Customers cannot order until there is something to order.</p>
            </div>
          )}
          {shown.length === 0 && items.length > 0 && <div className="px-3 py-12 text-center text-sm text-ink-muted">No items match. Try another category or search.</div>}
        </div>
      </div>
      <Pager page={paged.page} pageSize={paged.size} total={filtered.length} noun="items" onPage={paged.setPage} />
    </section>
  );
}
