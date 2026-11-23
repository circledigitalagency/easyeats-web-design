import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Button from '../../../components/ui/Button';
import Notice from '../../../components/ui/Notice';
import TextField from '../../../components/ui/TextField';
import AuthLayout from '../AuthLayout';
import { useAuth } from '../AuthContext';
import { IDLE_NOTICE, SIGN_IN_MESSAGE } from '../messages';
import { AuthError } from '../types';

export default function LoginPage() {
  const { signIn, endedReason } = useAuth();
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(false);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<(typeof SIGN_IN_MESSAGE)[keyof typeof SIGN_IN_MESSAGE] | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setTried(true);
    setFailure(null);
    if (!email.trim() || !password) return;
    setBusy(true);
    try {
      await signIn({ email, password, remember });
      navigate(from, { replace: true }); // FR-598
    } catch (err) {
      const code = err instanceof AuthError ? err.code : 'invalid_credentials';
      setFailure(SIGN_IN_MESSAGE[code] ?? SIGN_IN_MESSAGE.invalid_credentials!);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout title="Sign in" subtitle="Welcome back. Enter your email and password.">
      {endedReason === 'idle' && !failure && <Notice tone="warn">{IDLE_NOTICE}</Notice>}
      {failure && <Notice tone={failure.tone}>{failure.text}</Notice>}

      <form onSubmit={submit} noValidate className="flex flex-col gap-[18px]">
        <TextField label="Email" type="email" autoComplete="username" value={email} onChange={setEmail} placeholder="you@restaurant.co.za" error={tried && !email.trim() ? 'Enter your email' : undefined} />
        <TextField
          label="Password"
          type={show ? 'text' : 'password'}
          autoComplete="current-password"
          value={password}
          onChange={setPassword}
          error={tried && !password ? 'Enter your password' : undefined}
          labelAside={
            <Link to="/forgot-password" className="text-sm font-bold text-brand-deep hover:underline">
              Forgot password?
            </Link>
          }
          trailing={
            <button type="button" onClick={() => setShow((s) => !s)} className="min-h-[44px] px-3 text-[13px] font-bold text-ink-soft">
              {show ? 'Hide' : 'Show'}
            </button>
          }
        />
        <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 self-start text-sm font-semibold">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="h-[22px] w-[22px] accent-[#F28C28]" />
          Remember me for 30 days
        </label>
        <Button type="submit" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>

      <div className="flex items-center gap-3 text-[13px] text-[#8A8178]">
        <span className="h-px flex-1 bg-line-strong" />
        Can't get into your email?
        <span className="h-px flex-1 bg-line-strong" />
      </div>
      <Link to="/recover" className="inline-flex min-h-[52px] items-center justify-center rounded-xl border border-[#D9D1C5] bg-white text-base font-bold hover:bg-page">
        Recover account
      </Link>
      <span className="text-center text-[13px] text-ink-muted">
        New here?{' '}
        <Link to="/become-a-member" className="font-bold text-brand-deep hover:underline">
          Become a member
        </Link>
      </span>
    </AuthLayout>
  );
}
