import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../../../components/ui/Button';
import TextField from '../../../components/ui/TextField';
import { authApi } from '../api';
import AuthLayout from '../AuthLayout';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setTried(true);
    if (!identifier.trim()) return;
    setBusy(true);
    try {
      await authApi.requestPasswordReset(identifier); // same answer whether or not the account exists
    } finally {
      setBusy(false);
      setSent(true);
    }
  }

  if (sent) {
    return (
      <AuthLayout
        title="Check your email"
        subtitle="If an account matches, we have sent a reset link. It works once and expires in 60 minutes."
        badge={{ icon: 'orders', tone: 'info' }}
        backTo="/login"
      >
        <p className="text-sm leading-relaxed text-ink-soft">No email? Check your spam folder. If it still hasn't arrived, use Recover account to get a code by SMS, or contact support.</p>
        <Button onClick={() => navigate('/login')}>Back to sign in</Button>
        <Button variant="secondary" onClick={() => navigate('/recover')}>
          Recover account
        </Button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Forgot your password?" subtitle="Enter your email or username and we will send you a link to reset it." backTo="/login">
      <form onSubmit={submit} noValidate className="flex flex-col gap-[18px]">
        <TextField label="Email or username" value={identifier} onChange={setIdentifier} error={tried && !identifier.trim() ? 'Enter your email or username' : undefined} autoComplete="username" />
        <Button type="submit" disabled={busy}>
          {busy ? 'Sending…' : 'Send reset link'}
        </Button>
      </form>
    </AuthLayout>
  );
}
