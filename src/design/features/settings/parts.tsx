import { useId, useState, type ReactNode } from 'react';
import Button from '../../components/ui/Button';
import TextField from '../../components/ui/TextField';

export const ACTION = 'inline-flex min-h-[44px] items-center rounded-[10px] border border-[#D9D1C5] bg-white px-3.5 text-[13px] font-bold hover:bg-page';

const ICONS = {
  profile: 'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM12 8v4',
  security: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7.5V12l3 2',
  email: 'M3 6h18v12H3zM3 7l9 6 9-6',
  phone: 'M8 3h8v18H8zM11 18h2',
  password: 'M14 10a4 4 0 11-8 0 4 4 0 018 0zM12.5 12.5L20 20M17 17l2-2',
  store: 'M4 10l1-5h14l1 5M5 10v9h14v-9M9 19v-5h6v5',
  bell: 'M6 16V11a6 6 0 1112 0v5l2 2H4zM10 20a2 2 0 004 0',
} as const;
export type SectionIcon = keyof typeof ICONS;

/** One collapsible block. Only one is open at a time, so the page stays short. */
export function Accordion({ icon, title, sub, open, onToggle, children }: { icon: SectionIcon; title: string; sub?: string; open: boolean; onToggle: () => void; children: ReactNode }) {
  const id = useId();
  return (
    <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
      <h2 className="m-0">
        <button type="button" id={`${id}-h`} aria-expanded={open} aria-controls={`${id}-p`} onClick={onToggle} className="flex min-h-[72px] w-full items-center gap-4 px-5 py-4 text-left hover:bg-page/60 sm:px-6">
          <span aria-hidden="true" className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-page text-ink-soft">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d={ICONS[icon]} />
            </svg>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-heading text-lg font-normal tracking-tight">{title}</span>
            {sub && <span className="block text-[13px] font-normal text-ink-muted">{sub}</span>}
          </span>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={`flex-none text-ink-muted transition-transform ${open ? 'rotate-180' : ''}`}>
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
      </h2>
      {open && (
        <div id={`${id}-p`} role="region" aria-labelledby={`${id}-h`} className="flex flex-col gap-5 border-t border-line-soft px-5 pb-6 pt-5 sm:px-6 sm:pl-[88px]">
          {children}
        </div>
      )}
    </section>
  );
}

/** A label and a read-only value, with an optional hint. */
export function Fact({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <div className="text-[13px] font-semibold text-ink-soft">{label}</div>
      <div className="wrap-break-word text-[15px] font-semibold">{value}</div>
      {hint && <div className="text-xs text-ink-muted">{hint}</div>}
    </div>
  );
}

/** "Security verification": the current password, asked before a sensitive change. */
export function PasswordGate({ intro, button, onSubmit }: { intro: string; button: string; onSubmit: (password: string) => Promise<string | null> }) {
  const [pw, setPw] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  async function go() {
    if (!pw) return setError('Enter your current password');
    setBusy(true);
    const msg = await onSubmit(pw);
    setBusy(false);
    if (msg) setError(msg);
  }
  return (
    <div className="flex max-w-[460px] flex-col gap-4">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink-muted">
        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3" />
        </svg>
        Security verification
      </div>
      <p className="m-0 text-sm text-ink-soft">{intro}</p>
      <PasswordField label="Current password" value={pw} onChange={(v) => (setPw(v), setError(undefined))} error={error} autoComplete="current-password" onEnter={go} />
      <div>
        <Button onClick={go} disabled={busy}>
          {busy ? 'Checking…' : button}
        </Button>
      </div>
    </div>
  );
}

/** Password input with a Show/Hide button. */
export function PasswordField({ label, value, onChange, error, autoComplete, onEnter }: { label: string; value: string; onChange: (v: string) => void; error?: string; autoComplete?: string; onEnter?: () => void }) {
  const [show, setShow] = useState(false);
  return (
    <TextField
      label={label}
      type={show ? 'text' : 'password'}
      value={value}
      onChange={onChange}
      error={error}
      autoComplete={autoComplete}
      onKeyDown={(e) => e.key === 'Enter' && onEnter?.()}
      trailing={
        <button type="button" onClick={() => setShow((s) => !s)} aria-pressed={show} className="min-h-[44px] px-3 text-[13px] font-bold text-brand-deep">
          {show ? 'Hide' : 'Show'}
        </button>
      }
    />
  );
}

interface RowProps {
  label: string;
  hint?: string;
  value: string;
  edit?: { initial: string; prefix?: string; note?: string; saveLabel?: string; inputMode?: 'email' | 'tel' | 'text'; autoComplete?: string; onSave: (draft: string) => Promise<string | null> };
}

/** A line that can be edited in place (used for the store phone). */
export function EditRow({ label, hint, value, edit }: RowProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function save() {
    if (!edit) return;
    setBusy(true);
    const msg = await edit.onSave(draft);
    setBusy(false);
    if (msg) setError(msg);
    else setOpen(false);
  }
  if (open && edit)
    return (
      <div className="flex max-w-[460px] flex-col gap-3">
        <TextField label={label} value={draft} onChange={(v) => (setDraft(v), setError(null))} error={error ?? undefined} prefix={edit.prefix} inputMode={edit.inputMode} autoComplete={edit.autoComplete} autoFocus onKeyDown={(e) => e.key === 'Enter' && void save()} />
        {edit.note && <p className="m-0 text-[13px] text-ink-muted">{edit.note}</p>}
        <div className="flex gap-2">
          <Button onClick={save} disabled={busy}>
            {busy ? 'Saving…' : (edit.saveLabel ?? 'Save')}
          </Button>
          <Button variant="secondary" onClick={() => setOpen(false)}>
            Cancel
          </Button>
        </div>
      </div>
    );
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Fact label={label} value={value} hint={hint} />
      {edit && (
        <button type="button" onClick={() => (setDraft(edit.initial), setError(null), setOpen(true))} className={ACTION} aria-label={`Change ${label.toLowerCase()}`}>
          Change
        </button>
      )}
    </div>
  );
}
