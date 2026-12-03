import { useState } from 'react';
import Button from '../../components/ui/Button';
import { SidePanel } from '../../components/ui/Dialog';
import Switch from '../../components/ui/Switch';
import type { GroupInput, OptionGroup } from './types';
import { blankGroup, draftToGroup, groupToDraft, validateGroup, type GroupDraft } from './validate';

interface Props {
  group?: OptionGroup;
  onClose: () => void;
  onSave: (g: GroupInput) => Promise<boolean>;
}

const FIELD = 'min-h-[48px] w-full rounded-xl border bg-white px-3.5 text-[15px] outline-hidden focus:border-brand disabled:bg-page disabled:text-ink-muted';
const err = 'text-[13px] font-medium text-bad';

export default function GroupPanel({ group, onClose, onSave }: Props) {
  const [d, setD] = useState<GroupDraft>(() => (group ? groupToDraft(group) : blankGroup()));
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const patch = (p: Partial<GroupDraft>) => setD((x) => ({ ...x, ...p }));
  const e = tried ? validateGroup(d) : {};
  const setOpt = (i: number, p: Partial<GroupDraft['options'][number]>) => patch({ options: d.options.map((o, j) => (j === i ? { ...o, ...p } : o)) });

  // Keep the two switches and the limits telling the same story.
  const setRequired = (required: boolean) => patch({ required, min: required && Number(d.min) < 1 ? '1' : d.min });
  const setMultiple = (multiple: boolean) => patch(multiple ? { multiple } : { multiple, max: '1', min: Number(d.min) > 1 ? '1' : d.min });

  async function save() {
    setTried(true);
    if (Object.keys(validateGroup(d)).length) return;
    setBusy(true);
    const ok = await onSave(draftToGroup(d));
    setBusy(false);
    if (ok) onClose();
  }

  return (
    <SidePanel
      title={group ? 'Edit option group' : 'Create option group'}
      onClose={onClose}
      footer={
        <>
          <span className="flex-1" />
          <Button variant="secondary" className="w-auto!" onClick={onClose}>
            Cancel
          </Button>
          <Button className="w-auto!" onClick={save} disabled={busy}>
            {busy ? 'Saving…' : 'Save group'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-6">
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          <span>
            Question <span className="text-brand-deep">*</span>
          </span>
          <input value={d.name} onChange={(x) => patch({ name: x.target.value })} placeholder="e.g. Choose a drink" aria-invalid={!!e.name} className={`${FIELD} ${e.name ? 'border-st-declined-accent' : 'border-line-strong'}`} />
          {e.name && <span className={err}>{e.name}</span>}
        </label>

        <div className="flex flex-col gap-3">
          {([['Required', 'Customers must answer', d.required, setRequired], ['Allow multiple', 'Pick more than one', d.multiple, setMultiple]] as const).map(([label, sub, on, set]) => (
            <div key={label} className="flex items-center gap-3.5">
              <Switch checked={on} onChange={set} label={label} />
              <span className="flex flex-col">
                <span className="text-[15px] font-semibold">{label}</span>
                <span className="text-[13px] text-ink-muted">{sub}</span>
              </span>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              Minimum choices
              <input value={d.min} onChange={(x) => patch({ min: x.target.value })} inputMode="numeric" className={`${FIELD} ${e.limits ? 'border-st-declined-accent' : 'border-line-strong'}`} />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              Maximum choices
              <input value={d.multiple ? d.max : '1'} disabled={!d.multiple} onChange={(x) => patch({ max: x.target.value })} inputMode="numeric" className={`${FIELD} ${e.limits ? 'border-st-declined-accent' : 'border-line-strong'}`} />
            </label>
          </div>
          {!d.multiple && <span className="text-[13px] text-ink-muted">Choose-one questions always have a maximum of 1.</span>}
          {e.limits && <span className={err}>{e.limits}</span>}
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold">
            Options <span className="text-brand-deep">*</span>
          </span>
          {d.options.map((o, i) => (
            <div key={i} className="flex items-center gap-2">
              <input value={o.name} onChange={(x) => setOpt(i, { name: x.target.value })} placeholder="Option name" aria-label="Option name" className={`${FIELD} border-line-strong`} />
              <span className="flex min-h-[48px] w-[130px] flex-none items-center rounded-xl border border-line-strong bg-white pl-3">
                <span className="mr-1 text-sm font-bold text-ink-soft">+R</span>
                <input value={o.extra} onChange={(x) => setOpt(i, { extra: x.target.value })} inputMode="decimal" aria-label="Extra price" className="min-w-0 flex-1 bg-transparent py-3 pr-2 text-[15px] outline-hidden" />
              </span>
              <button type="button" aria-label="Remove option" onClick={() => patch({ options: d.options.filter((_, j) => j !== i) })} className="h-11 w-11 flex-none rounded-xl text-xl text-ink-soft hover:bg-page">
                ×
              </button>
            </div>
          ))}
          {e.options && <span className={err}>{e.options}</span>}
          <button type="button" onClick={() => patch({ options: [...d.options, { name: '', extra: '0.00' }] })} className="min-h-[44px] self-start text-sm font-bold text-brand-deep hover:underline">
            + Add option
          </button>
        </div>
      </div>
    </SidePanel>
  );
}
