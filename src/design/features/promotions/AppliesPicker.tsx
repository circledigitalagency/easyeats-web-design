import { useMemo, useState } from 'react';
import Icon, { type IconName } from '../../components/Icon';
import { APPLIES_TO, APPLIES_TO_LABEL, WHOLE_MENU, type AppliesTo, type MenuPick } from './types';

const ICON: Record<AppliesTo, IconName> = { all: 'grid', categories: 'copy', items: 'promotions' };
const rand = (n: number) => `R ${Number.isInteger(n) ? n : n.toFixed(2).replace('.', ',')}`;

interface Props {
  value: AppliesTo;
  picked: string[];
  categories: string[];
  items: MenuPick[];
  onMode: (a: AppliesTo) => void;
  onToggle: (name: string) => void;
  error?: string;
}

const BOX = 'h-[18px] w-[18px] flex-none accent-[#F28C28]';

/**
 * "Applies to": the whole menu, whole categories, or chosen items.
 * Categories are a checklist with how many items each holds. Items are found by search or by opening a category.
 */
export default function AppliesPicker({ value, picked, categories, items, onMode, onToggle, error }: Props) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string[]>([]);

  const counts = useMemo(() => {
    const c = new Map<string, number>();
    items.forEach((i) => c.set(i.category, (c.get(i.category) ?? 0) + 1));
    return c;
  }, [items]);

  const needle = q.trim().toLowerCase();
  const groups = useMemo(() => {
    const by = new Map<string, MenuPick[]>();
    items.forEach((i) => {
      if (needle && !i.name.toLowerCase().includes(needle) && !i.category.toLowerCase().includes(needle)) return;
      by.set(i.category, [...(by.get(i.category) ?? []), i]);
    });
    return [...by.entries()];
  }, [items, needle]);

  const toggleGroup = (c: string) => setOpen((o) => (o.includes(c) ? o.filter((x) => x !== c) : [...o, c]));
  const chosen = picked.filter((x) => x !== WHOLE_MENU).length;

  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-3 border-0 p-0">
      <legend className="mb-1 p-0 text-sm font-semibold">
        Applies to <span className="text-bad">*</span>
      </legend>
      <div role="radiogroup" aria-label="Applies to" className="grid gap-2 sm:grid-cols-3">
        {APPLIES_TO.map((a) => {
          const on = value === a;
          return (
            <button key={a} type="button" role="radio" aria-checked={on} onClick={() => onMode(a)} className={`flex min-h-[52px] items-center gap-3 rounded-xl border px-4 text-left text-sm font-bold ${on ? 'border-brand bg-brand-tint text-ink' : 'border-line bg-white text-ink-soft hover:bg-page'}`}>
              <Icon name={ICON[a]} size={20} strokeWidth={1.8} />
              {APPLIES_TO_LABEL[a].label}
            </button>
          );
        })}
      </div>
      <span className="-mt-1 text-[13px] text-ink-muted">{APPLIES_TO_LABEL[value].help}</span>

      {value === 'categories' && (
        <ul className="m-0 flex list-none flex-col overflow-hidden rounded-xl border border-line bg-white p-0">
          {categories.map((c) => (
            <li key={c} className="border-t border-line-soft first:border-t-0">
              <label className="flex min-h-[48px] cursor-pointer items-center gap-3 px-4 hover:bg-page">
                <input type="checkbox" className={BOX} checked={picked.includes(c)} onChange={() => onToggle(c)} />
                <span className="flex-1 text-[15px] font-semibold">{c}</span>
                <span className="text-[13px] text-ink-muted">
                  {counts.get(c) ?? 0} {(counts.get(c) ?? 0) === 1 ? 'item' : 'items'}
                </span>
              </label>
            </li>
          ))}
          {categories.length === 0 && <li className="px-4 py-6 text-center text-sm text-ink-muted">Nothing on the menu yet. Add items to your menu first.</li>}
        </ul>
      )}

      {value === 'items' && (
        <div className="flex flex-col gap-2">
          <label className="relative block">
            <span className="sr-only">Search items</span>
            <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search items or browse categories…" className="min-h-[48px] w-full rounded-xl border border-line-strong bg-white pl-11 pr-3 text-base" />
          </label>
          <ul className="m-0 flex max-h-[420px] list-none flex-col overflow-y-auto rounded-xl border border-line bg-white p-0">
            {groups.map(([c, list]) => {
              const expanded = !!needle || open.includes(c);
              const n = list.filter((i) => picked.includes(i.name)).length;
              return (
                <li key={c} className="border-t border-line-soft first:border-t-0">
                  <button type="button" aria-expanded={expanded} onClick={() => toggleGroup(c)} className="flex min-h-[48px] w-full items-center gap-3 bg-page px-4 text-left">
                    <span className={`inline-flex transition-transform ${expanded ? '' : '-rotate-90'}`}>
                      <Icon name="chevronDown" size={16} strokeWidth={2.4} />
                    </span>
                    <span className="flex-1 text-[15px] font-bold">{c}</span>
                    {n > 0 && <span className="rounded-full bg-brand-tint px-2 py-0.5 text-xs font-bold text-brand-deep">{n} picked</span>}
                    <span className="text-[13px] text-ink-muted">
                      {list.length} {list.length === 1 ? 'item' : 'items'}
                    </span>
                  </button>
                  {expanded && (
                    <ul className="m-0 flex list-none flex-col p-0">
                      {list.map((i) => (
                        <li key={i.name}>
                          <label className="flex min-h-[44px] cursor-pointer items-center gap-3 px-5 hover:bg-page">
                            <input type="checkbox" className={BOX} checked={picked.includes(i.name)} onChange={() => onToggle(i.name)} />
                            <span className="flex-1 text-[15px]">{i.name}</span>
                            <span className="text-sm text-ink-muted tabular-nums">{rand(i.price)}</span>
                          </label>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
            {groups.length === 0 && <li className="px-4 py-6 text-center text-sm text-ink-muted">{items.length ? 'No items match your search.' : 'Nothing on the menu yet. Add items to your menu first.'}</li>}
          </ul>
        </div>
      )}

      {value !== 'all' && chosen > 0 && (
        <span className="text-[13px] font-semibold text-ink-soft">
          {chosen} {value === 'items' ? (chosen === 1 ? 'item' : 'items') : chosen === 1 ? 'category' : 'categories'} selected
        </span>
      )}
      {error && (
        <span role="alert" className="text-[13px] font-medium text-bad">
          {error}
        </span>
      )}
    </fieldset>
  );
}
