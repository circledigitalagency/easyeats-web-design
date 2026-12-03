import { useState, type FormEvent } from 'react';
import Button from '../../../components/ui/Button';
import Notice from '../../../components/ui/Notice';
import TextField from '../../../components/ui/TextField';
import { checkPassword } from '../../../lib/password';
import { authApi } from '../api';
import AuthLayout from '../AuthLayout';
import PasswordRules from '../PasswordRules';
import { AuthError } from '../types';

/**
 * The first sign-in of an account made with a temporary password. The person has to replace it before going anywhere else.
 * `onChanged` signs them out, so they sign in again with the new password.
 */
export default function ChangePasswordPage({ onChanged }: { onChanged: () => void }) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const rules = checkPassword(password, confirm, undefined, 'basic');
  const ok = rules.every((r) => r.ok);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!ok || busy) return;
    setBusy(true);
    setError(null);
    try {
      await authApi.changeFirstPassword(password);
      setDone(true);
    } catch (err) {
      setError(err instanceof AuthError && err.code === 'weak_password' ? 'That password was not accepted. Check the rules and try again.' : 'We could not change your password. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (done)
    return (
      <AuthLayout title="Password changed" subtitle="Sign in again with your new password." badge={{ icon: 'check', tone: 'good' }}>
        <Button onClick={onChanged}>Sign in</Button>
      </AuthLayout>
    );

  return (
    <AuthLayout title="Create your password" subtitle="You signed in with a temporary password. Choose your own before you carry on.">
      {error && <Notice>{error}</Notice>}
      <form onSubmit={submit} noValidate className="flex flex-col gap-[18px]">
        <TextField label="New password" type="password" autoComplete="new-password" value={password} onChange={setPassword} />
        <TextField label="Confirm new password" type="password" autoComplete="new-password" value={confirm} onChange={setConfirm} />
        <PasswordRules rules={rules} />
        <Button type="submit" disabled={!ok || busy}>
          {busy ? 'Saving…' : 'Save password'}
        </Button>
      </form>
    </AuthLayout>
  );
}
