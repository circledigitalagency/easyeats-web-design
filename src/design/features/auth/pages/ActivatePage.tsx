import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Button from '../../../components/ui/Button';
import Notice from '../../../components/ui/Notice';
import TextField from '../../../components/ui/TextField';
import { checkPassword } from '../../../lib/password';
import OtpBoxes from '../../membership/OtpBoxes';
import { authApi } from '../api';
import AuthLayout from '../AuthLayout';
import PasswordRules from '../PasswordRules';
import { AuthError, type ActivationDetails, type ActivationFlow, type LinkProblem, type RecoveryChallenge } from '../types';
import { mmss, useCountdown } from '../useCountdown';

type Phase = 'checking' | 'invalid' | 'review' | 'channel' | 'secure' | 'done';

const PROBLEM: Record<LinkProblem, { title: string; text: string }> = {
  expired: { title: 'This link has expired', text: 'Activation links only work for a limited time.' },
  used: { title: 'This link was already used', text: 'Your account is already active. You can sign in.' },
  invalidated: { title: 'This link no longer works', text: 'A newer link was sent to you. Use the latest email.' },
  not_found: { title: "We can't use this link", text: 'Check that you opened the whole link from your email.' },
};

/**
 * Switches on an invited account. `flow` is 'link' for staff an owner invited (confirm details, set a password) and 'code' for
 * an owner EasyEats approved (the same, plus a code sent by email or SMS first).
 */
export default function ActivatePage({ flow }: { flow: ActivationFlow }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [phase, setPhase] = useState<Phase>('checking');
  const [problem, setProblem] = useState<LinkProblem>('not_found');
  const [who, setWho] = useState<ActivationDetails | null>(null);
  const [channel, setChannel] = useState<'email' | 'sms'>('email');
  const [challenge, setChallenge] = useState<RecoveryChallenge | null>(null);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const resendIn = useCountdown(challenge?.resendAvailableAt ?? null);
  const expiresIn = useCountdown(challenge?.expiresAt ?? null);
  const [resends, setResends] = useState(0);

  useEffect(() => {
    let alive = true;
    if (!token) {
      setProblem('not_found');
      setPhase('invalid');
      return;
    }
    authApi.validateActivation(token, flow).then(
      (d) => alive && (setWho(d), setPhase('review')),
      (e) => alive && (setProblem(e instanceof AuthError && e.meta.reason ? e.meta.reason : 'not_found'), setPhase('invalid')),
    );
    return () => {
      alive = false;
    };
  }, [token, flow]);

  const rules = checkPassword(password, confirm, undefined, flow === 'code' ? 'owner' : 'staff');
  const passwordOk = rules.every((r) => r.ok);

  async function sendCode(via: 'email' | 'sms', again = false) {
    setBusy(true);
    setError(null);
    try {
      setChallenge(await authApi.sendActivationCode(token, via));
      setChannel(via);
      setCode('');
      if (again) setResends((n) => n + 1);
      setPhase('secure');
    } catch (e) {
      setError(e instanceof AuthError && e.code === 'resend_limit' ? 'You have asked for too many codes. Try again later.' : 'We could not send the code. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!passwordOk || busy || (flow === 'code' && code.length !== 6)) return;
    setBusy(true);
    setError(null);
    try {
      await authApi.activate({ token, flow, password, code: flow === 'code' ? code : undefined });
      setPhase('done');
    } catch (err) {
      const c = err instanceof AuthError ? err.code : 'failed';
      if (c === 'code_invalid') setError("That code isn't right. Check it and try again.");
      else if (c === 'code_expired') setError('That code has expired. Ask for a new one.');
      else if (c === 'code_locked') setError('Too many wrong codes. Try again later.');
      else if (c === 'weak_password') setError('That password was not accepted. Check the rules and try again.');
      else setError('We could not switch your account on. The link may have expired.');
    } finally {
      setBusy(false);
    }
  }

  if (phase === 'checking') return <AuthLayout title="Checking your link…" />;

  if (phase === 'invalid') {
    const p = PROBLEM[problem];
    return (
      <AuthLayout title={p.title} subtitle={p.text} badge={{ icon: problem === 'used' ? 'check' : 'clock', tone: problem === 'used' ? 'good' : 'warn' }}>
        {(problem === 'expired' || problem === 'invalidated') && (
          <Notice tone="info">{flow === 'link' ? 'Ask your franchise owner to send you a new activation email from User Management.' : 'Contact EasyEats support and we will send you a new link.'}</Notice>
        )}
        <Button onClick={() => navigate('/login', { replace: true })}>{problem === 'used' ? 'Sign in' : 'Go to sign in'}</Button>
      </AuthLayout>
    );
  }

  if (phase === 'done')
    return (
      <AuthLayout title="Your account is active" subtitle="Sign in with your email and the password you just made." badge={{ icon: 'check', tone: 'good' }}>
        <Button onClick={() => navigate('/login', { replace: true })}>Sign in</Button>
      </AuthLayout>
    );

  if (phase === 'review')
    return (
      <AuthLayout title="Confirm your details" subtitle="Check these are right before you set a password. If something is wrong, tell whoever invited you.">
        <dl className="m-0 flex flex-col divide-y divide-line rounded-xl border border-line bg-white">
          {(
            [
              ['Name', [who?.name, who?.surname].filter(Boolean).join(' ')],
              ['Email', who?.email],
              ['Phone', who?.phone],
              ['Role', who?.role],
              ['Restaurant', who?.store],
            ] as const
          )
            .filter(([, v]) => v)
            .map(([k, v]) => (
              <div key={k} className="flex gap-3 px-4 py-3 text-[15px]">
                <dt className="w-24 flex-none text-ink-muted">{k}</dt>
                <dd className="m-0 min-w-0 flex-1 wrap-break-word font-semibold">{v}</dd>
              </div>
            ))}
        </dl>
        <Button onClick={() => (flow === 'code' ? setPhase('channel') : setPhase('secure'))}>Yes, that is me</Button>
      </AuthLayout>
    );

  if (phase === 'channel')
    return (
      <AuthLayout title="Verify it is you" subtitle="We will send a 6-digit code. Choose where it goes.">
        {error && <Notice>{error}</Notice>}
        <div className="flex flex-col gap-3">
          <Button variant="secondary" onClick={() => void sendCode('email')} disabled={busy}>
            Email it to {who?.email}
          </Button>
          {who?.phone && (
            <Button variant="secondary" onClick={() => void sendCode('sms')} disabled={busy}>
              Text it to {who.phone}
            </Button>
          )}
        </div>
      </AuthLayout>
    );

  const canResend = resendIn === 0 && resends < 3;
  return (
    <AuthLayout title="Create your password" subtitle={flow === 'code' ? `Enter the code we sent by ${channel === 'sms' ? 'SMS' : 'email'}, then choose a password.` : 'Choose a strong password to protect your account.'}>
      {error && <Notice>{error}</Notice>}
      <form onSubmit={submit} noValidate className="flex flex-col gap-[18px]">
        {/* Lets a password manager save the new password against the right account. */}
        <input type="hidden" name="username" autoComplete="username" value={who?.email ?? ''} readOnly />
        {flow === 'code' && (
          <div className="flex flex-col gap-2">
            <OtpBoxes label="Code" value={code} onChange={(v) => (setCode(v), setError(null))} />
            <div className="flex flex-wrap items-center justify-center gap-x-4 text-sm text-ink-soft">
              <span>{expiresIn > 0 ? <>Code works for <strong className="tabular-nums text-ink">{mmss(expiresIn)}</strong></> : 'That code has expired'}</span>
              <Button variant="link" onClick={() => void sendCode(channel, true)} disabled={!canResend || busy}>
                {resends >= 3 ? 'No resends left' : resendIn > 0 ? `Resend in ${resendIn}s` : 'Resend code'}
              </Button>
            </div>
          </div>
        )}
        <TextField label="Password" type="password" autoComplete="new-password" value={password} onChange={setPassword} />
        <TextField label="Confirm password" type="password" autoComplete="new-password" value={confirm} onChange={setConfirm} />
        <PasswordRules rules={rules} />
        <Button type="submit" disabled={!passwordOk || busy || (flow === 'code' && code.length !== 6)}>
          {busy ? 'Activating…' : 'Activate account'}
        </Button>
      </form>
    </AuthLayout>
  );
}
