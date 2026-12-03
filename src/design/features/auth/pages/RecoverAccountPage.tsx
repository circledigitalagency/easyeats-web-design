import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../../../components/ui/Button';
import Notice from '../../../components/ui/Notice';
import TextField from '../../../components/ui/TextField';
import { checkPassword } from '../../../lib/password';
import { normaliseZaPhone } from '../../../lib/phone';
import { authApi } from '../api';
import AuthLayout from '../AuthLayout';
import { SMS_UNAVAILABLE } from '../messages';
import PasswordRules from '../PasswordRules';
import { AuthError, type RecoveryChallenge } from '../types';
import { mmss, useCountdown } from '../useCountdown';

type Phase = 'phone' | 'code' | 'set' | 'done' | 'no_phone' | 'locked';

/** Recovery by SMS, Method 2 (FR-618 to FR-635). Four steps: number, code, new details, done. */
export default function RecoverAccountPage() {
  const navigate = useNavigate();
  const [phase, setPhase] = useState<Phase>('phone');
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // step 1
  const [phone, setPhone] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [phoneTried, setPhoneTried] = useState(false);
  // step 2
  const [challenge, setChallenge] = useState<RecoveryChallenge | null>(null);
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const expiresIn = useCountdown(challenge?.expiresAt ?? null);
  const resendIn = useCountdown(challenge?.resendAvailableAt ?? null);
  // step 3
  const [newEmail, setNewEmail] = useState('');
  const [emailError, setEmailError] = useState<string | undefined>();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');

  const phoneValid = !!normaliseZaPhone(phone);

  async function sendCode(e: FormEvent) {
    e.preventDefault();
    setPhoneTried(true);
    setNotice(null);
    if (!phoneValid || !identifier.trim()) return;
    setBusy(true);
    try {
      const res = await authApi.startPhoneRecovery(phone, identifier.trim());
      if (res.status === 'no_phone') return setPhase('no_phone');
      setChallenge(res.challenge);
      setCode('');
      setCodeError(null);
      setPhase('code');
    } catch (err) {
      setNotice(err instanceof AuthError && err.code === 'sms_unavailable' ? SMS_UNAVAILABLE : SMS_UNAVAILABLE);
    } finally {
      setBusy(false);
    }
  }

  async function verify(e: FormEvent) {
    e.preventDefault();
    if (code.length !== 6) return setCodeError('Enter the 6-digit code');
    if (expiresIn === 0) return setCodeError('That code has expired. Request a new one.');
    setBusy(true);
    try {
      await authApi.verifyRecoveryCode(code);
      setPhase('set');
    } catch (err) {
      if (!(err instanceof AuthError)) return setCodeError('Something went wrong. Please try again.');
      if (err.code === 'code_locked') setPhase('locked');
      else if (err.code === 'code_expired') setCodeError('That code has expired. Request a new one.');
      else setCodeError(`That code isn't right. ${err.meta.attemptsLeft ?? 0} attempts left.`);
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    if (resendIn > 0 || (challenge && challenge.resendsLeft <= 0)) return;
    try {
      setChallenge(await authApi.resendRecoveryCode());
      setCode('');
      setCodeError(null);
    } catch (err) {
      if (err instanceof AuthError && err.code === 'resend_limit') setCodeError('No resends left. Try again in 15 minutes or contact support.');
    }
  }

  const rules = checkPassword(password, confirm);
  const passwordOk = rules.every((r) => r.ok);

  async function finish(e: FormEvent) {
    e.preventDefault();
    if (!passwordOk) return;
    setEmailError(undefined);
    if (newEmail.trim() && !/^\S+@\S+\.\S+$/.test(newEmail.trim())) return setEmailError('Enter a valid email address');
    setBusy(true);
    try {
      await authApi.completeRecovery({ newEmail: newEmail.trim() || undefined, newPassword: password });
      setPhase('done');
    } catch (err) {
      if (!(err instanceof AuthError)) return;
      if (err.code === 'email_taken') setEmailError('That email already belongs to another account. Use a different one.'); // FR-634
      else if (err.code === 'recovery_session_expired') {
        setNotice('Your recovery session timed out. Please start again.'); // FR-633
        setPhase('phone');
      }
    } finally {
      setBusy(false);
    }
  }

  if (phase === 'no_phone')
    return (
      <AuthLayout title="We can't text you" subtitle="There is no verified cellphone number on this account, so we can't send a code. Support can recover it for you." badge={{ icon: 'phone', tone: 'warn' }} backTo="/login">
        <SupportCard />
      </AuthLayout>
    );

  if (phase === 'locked')
    return (
      <AuthLayout title="Too many attempts" subtitle="Code checking is paused for 15 minutes. You can try again after that, or contact support." badge={{ icon: 'warning', tone: 'bad' }} backTo="/login">
        <SupportCard />
      </AuthLayout>
    );

  if (phase === 'done')
    return (
      <AuthLayout title="All set" subtitle="Your details are updated and the code is no longer valid. Sign in with your new details." badge={{ icon: 'check', tone: 'good' }}>
        <Button onClick={() => navigate('/login', { replace: true })}>Sign in</Button>
      </AuthLayout>
    );

  if (phase === 'set')
    return (
      <AuthLayout title="You're verified" subtitle="Update your sign-in details. This session only lets you do that, and ends after 15 minutes without activity." badge={{ icon: 'check', tone: 'good' }}>
        <form onSubmit={finish} noValidate className="flex flex-col gap-[18px]">
          <TextField label={<>New email <span className="font-medium text-ink-muted">(optional)</span></>} type="email" value={newEmail} onChange={setNewEmail} error={emailError} autoComplete="email" />
          <TextField label="New password" type="password" autoComplete="new-password" value={password} onChange={setPassword} />
          <TextField label="Confirm new password" type="password" autoComplete="new-password" value={confirm} onChange={setConfirm} />
          <PasswordRules rules={rules} />
          <Button type="submit" disabled={!passwordOk || busy}>
            {busy ? 'Saving…' : 'Save and finish'}
          </Button>
        </form>
      </AuthLayout>
    );

  if (phase === 'code') {
    const canResend = resendIn === 0 && (challenge?.resendsLeft ?? 0) > 0;
    return (
      <AuthLayout title="Enter your code" subtitle="If that number matches an account, we have sent a code by SMS." backTo="/login">
        <form onSubmit={verify} noValidate className="flex flex-col gap-[18px]">
          <TextField
            label="6-digit code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(v) => {
              setCode(v.replace(/\D/g, '').slice(0, 6));
              setCodeError(null);
            }}
            error={codeError ?? undefined}
            className="text-center text-[28px] font-bold tracking-[0.5em] tabular-nums"
          />
          <div className="flex flex-wrap items-center gap-x-4 text-sm text-ink-soft">
            <span>
              Code expires in <strong className="tabular-nums text-ink">{expiresIn > 0 ? mmss(expiresIn) : 'now. Request a new code'}</strong>
            </span>
            <span className="flex-1" />
            <Button variant="link" onClick={resend} disabled={!canResend} className={canResend ? '' : 'text-[#8A8178] no-underline hover:no-underline'}>
              {(challenge?.resendsLeft ?? 0) <= 0 ? 'No resends left' : resendIn > 0 ? `Resend code in ${resendIn}s` : 'Resend code'}
            </Button>
          </div>
          <Button type="submit" disabled={busy}>
            {busy ? 'Checking…' : 'Verify code'}
          </Button>
        </form>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Recover your account" subtitle="We will text a 6-digit code to the cellphone number on your account." backTo="/login">
      {notice && <Notice>{notice}</Notice>}
      <form onSubmit={sendCode} noValidate className="flex flex-col gap-[18px]">
        <TextField label="Email or username" autoComplete="username" value={identifier} onChange={setIdentifier} error={phoneTried && !identifier.trim() ? 'Enter the email or username you sign in with' : undefined} />
        <TextField label="Registered cellphone number" type="tel" inputMode="tel" prefix="+27" value={phone} onChange={setPhone} placeholder="82 555 0147" error={phoneTried && !phoneValid ? 'Enter a valid South African number, like 82 555 0147' : undefined} />
        <Button type="submit" disabled={busy}>
          {busy ? 'Sending…' : 'Send code'}
        </Button>
      </form>
      <span className="text-[13px] leading-relaxed text-ink-muted">Also lost this number? Contact support and an agent will help you recover the account.</span>
    </AuthLayout>
  );
}

function SupportCard() {
  return (
    <div className="flex flex-col gap-2.5 rounded-2xl border border-line bg-white p-[18px] text-sm leading-relaxed">
      <span className="font-bold">Contact EasyEats support</span>
      <span>
        Send us a request and an agent will pick it up. Have your company registration number ready.
      </span>
      <Link to="/support" className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-brand px-5 font-bold text-brand-ink hover:bg-[#D9731A]">
        Get support
      </Link>
    </div>
  );
}
