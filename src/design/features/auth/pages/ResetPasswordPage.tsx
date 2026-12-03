import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import Button from '../../../components/ui/Button';
import Notice from '../../../components/ui/Notice';
import TextField from '../../../components/ui/TextField';
import { checkPassword } from '../../../lib/password';
import { authApi } from '../api';
import AuthLayout from '../AuthLayout';
import PasswordRules from '../PasswordRules';
import { AuthError } from '../types';

type Phase = 'checking' | 'form' | 'invalid' | 'done';

export default function ResetPasswordPage() {
  // Their emailed link is /reset-password?token=…, ours was /reset-password/:token. Both work.
  const { token: fromPath } = useParams();
  const [search] = useSearchParams();
  const token = fromPath ?? search.get('token') ?? '';
  const navigate = useNavigate();
  const [phase, setPhase] = useState<Phase>('checking');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    authApi.validateResetToken(token).then((ok) => alive && setPhase(ok ? 'form' : 'invalid')); // FR-610
    return () => {
      alive = false;
    };
  }, [token]);

  const rules = checkPassword(password, confirm, undefined, 'basic');
  const ok = rules.every((r) => r.ok);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!ok || busy) return;
    setBusy(true);
    setError(null);
    try {
      await authApi.resetPassword(token, password);
      setPhase('done');
    } catch (err) {
      if (err instanceof AuthError && err.code === 'token_invalid') setPhase('invalid');
      else setError('That password was not accepted. Check the rules and try again.');
    } finally {
      setBusy(false);
    }
  }

  if (phase === 'checking') return <AuthLayout title="Checking your link…" />;

  if (phase === 'invalid')
    return (
      <AuthLayout title="This link has expired" subtitle="Reset links work once and last 60 minutes. Request a new one to carry on." badge={{ icon: 'clock', tone: 'warn' }} backTo="/login">
        <Button onClick={() => navigate('/forgot-password')}>Request a new link</Button>
      </AuthLayout>
    );

  if (phase === 'done')
    return (
      <AuthLayout title="Password updated" subtitle="You can now sign in with your new password. Any other devices were signed out." badge={{ icon: 'check', tone: 'good' }}>
        <Button onClick={() => navigate('/login', { replace: true })}>Sign in</Button>
      </AuthLayout>
    );

  return (
    <AuthLayout title="Set a new password" subtitle="Choose a strong password. It must be different from your current one." backTo="/login">
      {error && <Notice>{error}</Notice>}
      <form onSubmit={submit} noValidate className="flex flex-col gap-[18px]">
        <TextField label="New password" type="password" autoComplete="new-password" value={password} onChange={setPassword} />
        <TextField label="Confirm new password" type="password" autoComplete="new-password" value={confirm} onChange={setConfirm} />
        <PasswordRules rules={rules} />
        <Button type="submit" disabled={!ok || busy}>
          {busy ? 'Updating…' : 'Update password'}
        </Button>
      </form>
    </AuthLayout>
  );
}
