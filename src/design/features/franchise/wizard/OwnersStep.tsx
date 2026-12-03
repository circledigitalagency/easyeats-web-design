import Notice from '../../../components/ui/Notice';
import TextField from '../../../components/ui/TextField';
import { UploadZone } from '../fields';
import { formatPhone } from '../format';
import type { NewOwner } from '../types';
import { blankOwner, isPublic, MAX_OWNERS, newOwnerErrorKey, ownerIdKey, type Draft } from './draft';
import type { Errors } from '../validate';

interface Props {
  d: Draft;
  set: (patch: Partial<Draft>) => void;
  errors: Errors;
  tried: boolean;
}

let seq = 0;
const newKey = () => `n${++seq}`;

export default function OwnersStep({ d, set, errors, tried }: Props) {
  const count = d.owners.length;

  const add = () => count < MAX_OWNERS && set({ owners: [...d.owners, { kind: 'new', key: newKey(), data: blankOwner() }] });
  // Drops the last owner who is not the primary one (FR-594: decreasing removes tail records).
  const dropLast = () => {
    const i = d.owners.map((o) => !(o.kind === 'verified' && o.profile.primary)).lastIndexOf(true);
    if (i > 0) set({ owners: d.owners.filter((_, j) => j !== i) });
  };
  const remove = (i: number) => set({ owners: d.owners.filter((_, j) => j !== i) });
  const edit = (i: number, patch: Partial<NewOwner>) =>
    set({ owners: d.owners.map((o, j) => (j === i && o.kind === 'new' ? { ...o, data: { ...o.data, ...patch } } : o)) });

  return (
    <div className="flex flex-col gap-5">
      {!d.owners.some((x) => x.kind === 'verified') ? (
        <Notice tone="info">Add everyone who owns the restaurant. We use these details to contact you about your application.</Notice>
      ) : (
      <Notice tone="info">
        These details come from the verified owner profiles linked to your business. Owners can update their own profile details from their EasyEats account at any time. Removing an owner only removes their link to this franchise. Their EasyEats account stays active.
      </Notice>
      )}

      <div className="flex items-center gap-3">
        <span id="owner-count-label" className="flex-1 text-sm font-semibold">
          Number of owners
        </span>
        <div role="group" aria-labelledby="owner-count-label" className="flex items-center gap-1">
          <button type="button" aria-label="Fewer owners" onClick={dropLast} disabled={count <= 1} className="h-11 w-11 rounded-xl border border-line-strong bg-white text-xl font-bold hover:bg-page disabled:opacity-40">
            −
          </button>
          <output aria-live="polite" className="w-10 text-center text-lg font-bold tabular-nums">
            {count}
          </output>
          <button type="button" aria-label="More owners" onClick={add} disabled={count >= MAX_OWNERS} className="h-11 w-11 rounded-xl border border-line-strong bg-white text-xl font-bold hover:bg-page disabled:opacity-40">
            +
          </button>
        </div>
      </div>

      <ol className="m-0 flex list-none flex-col gap-3 p-0">
        {d.owners.map((o, i) => {
          const isNew = o.kind === 'new';
          const primary = o.kind === 'verified' && o.profile.primary;
          return (
            <li key={o.kind === 'new' ? o.key : o.profile.id} className={`flex flex-col gap-3 rounded-2xl border p-4 ${isNew ? 'border-line-strong bg-white' : 'border-line bg-page'}`}>
              <div className="flex items-center gap-2">
                <span className="text-[15px] font-bold">
                  Owner {i + 1}
                  {primary && ' (You)'}
                </span>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${isNew ? 'bg-warn-tint text-warn-fg' : 'bg-st-accepted-bg text-st-accepted-fg'}`}>{isNew ? 'New' : 'Verified'}</span>
                <span className="flex-1" />
                {!primary && count > 1 && (
                  <button type="button" onClick={() => remove(i)} className="min-h-[44px] px-2 text-sm font-bold text-bad hover:underline">
                    Remove from franchise
                  </button>
                )}
              </div>
              {o.kind === 'verified' ? (
                <dl className="m-0 grid gap-x-6 gap-y-2 text-[15px] sm:grid-cols-2">
                  {(
                    [
                      ['First name', o.profile.name],
                      ['Surname', o.profile.surname],
                      ['Email', o.profile.email],
                      ['Contact number', formatPhone(o.profile.phone)],
                    ] as const
                  ).map(([k, v]) => (
                    <div key={k}>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{k}</dt>
                      <dd className="m-0 wrap-break-word font-medium">{v}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {(
                    [
                      ['name', 'First name', '', ''],
                      ['surname', 'Surname', '', ''],
                      ['email', 'Email', 'name@example.com', ''],
                      ['phone', 'Contact number', '82 555 0147', '+27'],
                    ] as const
                  ).map(([f, label, ph, prefix]) => {
                    const err = errors[newOwnerErrorKey(o.key, f)];
                    return <TextField key={f} label={label} value={o.data[f]} onChange={(v) => edit(i, { [f]: v })} placeholder={ph} prefix={prefix} error={tried ? err : undefined} valid={tried && !err && !!o.data[f].trim()} type={f === 'email' ? 'email' : f === 'phone' ? 'tel' : 'text'} />;
                  })}
                </div>
              )}
              {o.kind === 'new' && isPublic(d) && (
                <UploadZone label="ID document" required files={d.ownerIds[o.key] ?? []} onChange={(files) => set({ ownerIds: { ...d.ownerIds, [o.key]: files } })} error={tried ? errors[ownerIdKey(o.key)] : undefined} />
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
