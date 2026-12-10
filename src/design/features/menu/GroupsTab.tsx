import { useState } from 'react';
import { formatMoney } from './money';
import type { OptionGroup } from './types';
import { Pager, usePaged } from '../../components/ui/Pager';

interface Props {
  groups: OptionGroup[];
  usage: Map<string, number>;
  canManage: boolean;
  onEdit: (g: OptionGroup) => void;
  onImport: () => void;
}

export default function GroupsTab({ groups, usage, canManage, onEdit, onImport }: Props) {
  const [open, setOpen] = useState<string | null>(null);
  const paged = usePaged(groups);
  return (
    <section aria-label="Option groups" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <p className="m-0 max-w-[620px] flex-1 text-sm leading-relaxed text-ink-soft">Questions customers answer when ordering, like "Choose a drink". Create them here, then tick them on each item.</p>
        {canManage && (
          <button type="button" onClick={onImport} className="min-h-[44px] rounded-xl border border-[#D9D1C5] bg-white px-4 text-sm font-bold hover:bg-page">
            Import option groups CSV
          </button>
        )}
      </div>

      {groups.length === 0 && <div className="rounded-2xl border border-dashed border-[#D9D1C5] bg-white px-6 py-12 text-center text-sm text-ink-muted">No option groups yet.</div>}

      {paged.shown.map((g) => {
        const isOpen = open === g.id;
        const used = usage.get(g.id) ?? 0;
        return (
          <div key={g.id} className="border-b border-line-soft">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2 hover:bg-[#FBF9F6]">
              <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : g.id)} className="flex min-h-[48px] min-w-[220px] flex-1 items-center gap-3 text-left">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6F655A" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ transform: `rotate(${isOpen ? 90 : 0}deg)`, transition: 'transform .15s' }}>
                  <path d="M9 6l6 6-6 6" />
                </svg>
                <span className="flex flex-col">
                  <span className="text-[15px] font-semibold">{g.name}</span>
                  <span className="text-[13px] text-ink-muted">
                    {g.multiple ? 'Choose several' : 'Choose one'} · {g.options.length} options
                  </span>
                </span>
              </button>
              <span className={`rounded-full px-3 py-0.5 text-xs font-bold ${g.required ? 'bg-st-incoming-bg text-st-incoming-fg' : 'bg-st-completed-bg text-st-completed-fg'}`}>{g.required ? 'Required' : 'Optional'}</span>
              <span className="w-[120px] text-[13px] text-ink-muted">
                Used on {used} {used === 1 ? 'item' : 'items'}
              </span>
              {canManage && (
                <button type="button" onClick={() => onEdit(g)} aria-label={`Edit ${g.name}`} className="min-h-[44px] rounded-xl px-4 text-sm font-bold hover:bg-page">
                  Edit
                </button>
              )}
            </div>
            {isOpen && (
              <ul className="m-0 mb-3 ml-7 flex list-none flex-col gap-0.5 p-0">
                {g.options.map((o) => (
                  <li key={o.name} className="flex items-center justify-between border-t border-line-soft py-2 pr-4 text-sm">
                    <span>{o.name}</span>
                    <span className="tabular-nums text-ink-muted">{o.extraCents > 0 ? `+${formatMoney(o.extraCents)}` : 'No extra cost'}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
      {groups.length > 0 && <Pager page={paged.page} pageSize={paged.size} total={paged.total} noun="option groups" onPage={paged.setPage} />}
    </section>
  );
}
