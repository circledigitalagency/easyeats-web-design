import { useEffect, useState } from 'react';
import Button from '../../components/ui/Button';
import TextField from '../../components/ui/TextField';
import { SettingsError } from './types';

interface Props {
  label: string;
  /** Where it was sent, already masked. */
  sentTo: string;
  expiresAt: number;
  /** Throws SettingsError. */
  verify: (code: string) => Promise<void>;
  submitLabel?: string;
  onCancel?: () => void;
  /** Extra fields shown under the code, for example the new password. Return an error to stop the submit. */
  children?: React.ReactNode;
  /** Return false to stop the submit, after showing your own field errors. */
  beforeVerify?: () => boolean;
}

/** The six digits sent by SMS or email, with a live countdown. Used inline and in the store-phone dialog. */
export default function CodeForm({ label, sentTo, expiresAt, verify, submitLabel = 'Confirm', onCancel, children, beforeVerify }: Props) {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [locked, setLocked] = useState(false);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const mins = Math.max(0, Math.ceil((expiresAt - now) / 60000));

  async function go() {
    if (!/^\d{6}$/.test(code)) return setError('Enter the 6-digit code');
    if (expiresAt - Date.now() <= 0) return setError('That code has expired. Start again to get a new one.');
    if (beforeVerify && !beforeVerify()) return;
    setBusy(true);
    try {
      await verify(code);
    } catch (e) {
      const err = e instanceof SettingsError ? e : null;
      if (err?.code === 'code_locked') (setLocked(true), setError('Too many wrong codes. Start again later.'));
      else if (err?.code === 'code_expired') setError('That code has expired. Start again to get a new one.');
      else if (err?.code === 'code_invalid') setError(`That code is not right. ${err.meta.attemptsLeft ?? 0} tries left.`);
      else setError('We could not check the code. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex max-w-[460px] flex-col gap-4">
      <p className="m-0 text-sm text-ink-soft">
        We sent a 6-digit code to <b>{sentTo}</b>. It works for {mins} more {mins === 1 ? 'minute' : 'minutes'}.
      </p>
      <TextField label={label} value={code} onChange={(v) => (setCode(v.replace(/\D/g, '').slice(0, 6)), setError(undefined))} error={error} inputMode="numeric" autoComplete="one-time-code" autoFocus onKeyDown={(e) => e.key === 'Enter' && !children && void go()} />
      {children}
      <div className="flex gap-2">
        <Button onClick={go} disabled={busy || locked}>
          {busy ? 'Checking…' : submitLabel}
        </Button>
        {onCancel && (
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </div>
  );
}
