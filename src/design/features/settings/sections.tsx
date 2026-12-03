import { useEffect, useState } from 'react';
import Button from '../../components/ui/Button';
import Notice from '../../components/ui/Notice';
import Switch from '../../components/ui/Switch';
import TextField from '../../components/ui/TextField';
import { useStore } from '../../components/StoreContext';
import { checkPassword } from '../../lib/password';
import { formatZaPhone, normaliseZaPhone } from '../../lib/phone';
import { useAuth } from '../auth/AuthContext';
import { settingsApi } from './api';
import CodeForm from './CodeForm';
import { useNotificationPrefs, type Permission } from './notifications';
import { EditRow, Fact, PasswordField, PasswordGate } from './parts';
import { LANGUAGES, SettingsError, type CodeChallenge, type DeviceSession, type Language, type NotificationPrefs, type StoreSettings } from './types';
import VerifyCodeModal from './VerifyCodeModal';

type Toast = (m: string) => void;
const WRONG_PW = 'That is not your current password';
const stamp = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Africa/Johannesburg' }).replace(',', ' at');
const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Johannesburg' });

/** 1. Profile Information: name and surname are editable, the rest is read-only with a pointer to where to change it. */
export function ProfileSection({ toast }: { toast: Toast }) {
  const { user, updateUser } = useAuth();
  const u = user!;
  const [first, setFirst] = useState(u.firstName);
  const [last, setLast] = useState(u.surname);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const dirty = first.trim() !== u.firstName || last.trim() !== u.surname;
  const err = (v: string, what: string) => (tried && !v.trim() ? `${what} is required` : undefined);

  async function save() {
    setTried(true);
    setFailed(false);
    if (!first.trim() || !last.trim()) return;
    setBusy(true);
    try {
      updateUser({ ...u, ...(await settingsApi.updateName(u.id, first, last)) });
      setTried(false);
      toast('Profile updated');
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex max-w-[460px] flex-col gap-5">
      <TextField label="Name" value={first} onChange={setFirst} error={err(first, 'Name')} autoComplete="given-name" />
      <TextField label="Surname" value={last} onChange={setLast} error={err(last, 'Surname')} autoComplete="family-name" />
      <Fact label="Email address" value={u.email} hint="This is your login username. To change it, use Change email address below." />
      <Fact label="Cellphone" value={u.phone ? formatZaPhone(u.phone) : 'Not set'} hint="To change it, use Change cellphone number below. Changes need SMS verification." />
      <Fact label={u.stores.length > 1 ? 'Your franchises' : 'Your franchise'} value={u.stores.map((s) => `Pizza Palace ${s.name}`).join(', ')} hint="Franchise details are managed on the Franchise page." />
      {failed && <Notice>We could not save your details. Please try again.</Notice>}
      <div>
        <Button onClick={save} disabled={!dirty || busy}>
          {busy ? 'Saving…' : 'Update profile'}
        </Button>
      </div>
    </div>
  );
}

/** 2. Security Information: last sign-in, last password change and where you are signed in. */
export function SecurityInfoSection({ toast }: { toast: Toast }) {
  const { user } = useAuth();
  const id = user!.id;
  const [info, setInfo] = useState<{ lastLoginAt: string; passwordChangedAt: string } | null>(null);
  const [sessions, setSessions] = useState<DeviceSession[]>([]);
  const load = () => {
    void settingsApi.securityInfo(id).then(setInfo);
    void settingsApi.listSessions(id).then(setSessions);
  };
  useEffect(load, [id]);
  const others = sessions.filter((s) => !s.current);
  return (
    <div className="flex max-w-[560px] flex-col gap-5">
      <Fact label="Last login" value={info ? stamp(info.lastLoginAt) : '…'} />
      <Fact label="Last password change" value={info ? day(info.passwordChangedAt) : '…'} />
      <div className="flex flex-col gap-2">
        <div className="text-[13px] font-semibold text-ink-soft">Active sessions</div>
        <ul className="m-0 flex list-none flex-col divide-y divide-line-soft p-0">
          {sessions.map((s) => (
            <li key={s.id} className="flex items-center gap-3 py-2.5">
              <span aria-hidden="true" className="inline-flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-page text-ink-soft">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d={/iPhone|Android/.test(s.device) ? 'M8 3h8v18H8zM11 18h2' : 'M3 5h18v11H3zM8 20h8M12 16v4'} />
                </svg>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold">{s.device}</span>
                <span className="block text-[13px] text-ink-muted">{s.where} · {s.when}</span>
              </span>
              {s.current && <span className="rounded-full bg-st-accepted-bg px-2.5 py-0.5 text-xs font-bold text-st-accepted-fg">✓ This device</span>}
            </li>
          ))}
        </ul>
        {others.length > 0 && (
          <div>
            <button type="button" onClick={() => void settingsApi.signOutOthers(id).then(() => (toast('Signed out of other devices'), load()))} className="inline-flex min-h-[44px] items-center rounded-[10px] border border-[#D9D1C5] bg-white px-3.5 text-[13px] font-bold hover:bg-page">
              Sign out of other devices
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/** 3. Change Email Address: current password first, then the new address. The email only changes once the link is opened. */
export function EmailSection({ toast }: { toast: Toast }) {
  const { user } = useAuth();
  const u = user!;
  const [step, setStep] = useState<'verify' | 'new' | 'sent'>('verify');
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState('');

  async function send() {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Enter a valid email address');
    setBusy(true);
    try {
      setSentTo((await settingsApi.requestEmailChange(u.id, email)).pendingEmail);
      setStep('sent');
      toast('Check your inbox to confirm the change');
    } catch (e) {
      setError(e instanceof SettingsError && e.code === 'email_taken' ? 'That email is already used by another account' : 'We could not send the link. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (step === 'verify')
    return (
      <PasswordGate
        intro="Please enter your current password to continue."
        button="Verify password"
        onSubmit={async (pw) => {
          try {
            await settingsApi.verifyPassword(u.id, pw);
            setStep('new');
            return null;
          } catch {
            return WRONG_PW;
          }
        }}
      />
    );
  if (step === 'sent')
    return (
      <div className="flex max-w-[460px] flex-col gap-3">
        <Notice tone="good">
          We sent a link to <b>{sentTo}</b>. Your email only changes once you open it. Until then you sign in with <b>{u.email}</b>.
        </Notice>
        <div>
          <Button variant="secondary" onClick={() => void settingsApi.cancelEmailChange(u.id).then(() => (setEmail(''), setStep('verify')))}>
            Cancel the change
          </Button>
        </div>
      </div>
    );
  return (
    <div className="flex max-w-[460px] flex-col gap-4">
      <TextField label="New email address" type="email" value={email} onChange={(v) => (setEmail(v), setError(undefined))} error={error} inputMode="email" autoComplete="email" autoFocus onKeyDown={(e) => e.key === 'Enter' && void send()} />
      <p className="m-0 text-[13px] text-ink-muted">We send a link to the new address. Your email only changes once you open it.</p>
      <div>
        <Button onClick={send} disabled={busy}>
          {busy ? 'Sending…' : 'Send verification link'}
        </Button>
      </div>
    </div>
  );
}

/** 4. Change Cellphone Number: new number and current password together, then the SMS code. */
export function PhoneSection({ toast }: { toast: Toast }) {
  const { user, updateUser } = useAuth();
  const u = user!;
  const [phone, setPhone] = useState('');
  const [pw, setPw] = useState('');
  const [errs, setErrs] = useState<{ phone?: string; pw?: string }>({});
  const [busy, setBusy] = useState(false);
  const [challenge, setChallenge] = useState<CodeChallenge | null>(null);

  async function send() {
    const e: typeof errs = {};
    if (!normaliseZaPhone(phone)) e.phone = 'Enter a valid South African number, like 82 555 0147';
    if (!pw) e.pw = 'Enter your current password';
    setErrs(e);
    if (e.phone || e.pw) return;
    setBusy(true);
    try {
      setChallenge(await settingsApi.requestPhoneChange(u.id, { kind: 'profile' }, phone, pw));
    } catch (er) {
      setErrs(er instanceof SettingsError && er.code === 'wrong_password' ? { pw: WRONG_PW } : { phone: 'We could not send the code. Please try again.' });
    } finally {
      setBusy(false);
    }
  }

  if (challenge)
    return (
      <CodeForm
        label="SMS code"
        sentTo={challenge.sentTo}
        expiresAt={challenge.expiresAt}
        submitLabel="Confirm number"
        onCancel={() => (setChallenge(null), setPw(''))}
        verify={async (code) => {
          const r = await settingsApi.confirmPhoneChange(u.id, code);
          if (r.user) updateUser({ ...u, ...r.user });
          setChallenge(null);
          setPhone('');
          setPw('');
          toast('Cellphone updated');
        }}
      />
    );
  return (
    <div className="flex max-w-[460px] flex-col gap-4">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink-muted">Security verification</div>
      <p className="m-0 text-sm text-ink-soft">Enter your new cellphone number and your current password. We'll send a verification code to the new number.</p>
      <TextField label="New cellphone number" value={phone} onChange={(v) => (setPhone(v), setErrs((x) => ({ ...x, phone: undefined })))} error={errs.phone} prefix="+27" inputMode="tel" autoComplete="tel-national" />
      <PasswordField label="Current password" value={pw} onChange={(v) => (setPw(v), setErrs((x) => ({ ...x, pw: undefined })))} error={errs.pw} autoComplete="current-password" onEnter={send} />
      <div>
        <Button onClick={send} disabled={busy}>
          {busy ? 'Sending…' : 'Send verification code →'}
        </Button>
      </div>
    </div>
  );
}

/** 5. Change Password: current password, a token by email, then the new password. Other devices are signed out. */
export function PasswordSection({ toast }: { toast: Toast }) {
  const { user } = useAuth();
  const u = user!;
  const [challenge, setChallenge] = useState<CodeChallenge | null>(null);
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [tried, setTried] = useState(false);
  const rules = checkPassword(next, again);
  const err = {
    next: tried ? (next.length < 12 ? 'Use at least 12 characters' : !rules.slice(1, 5).every((r) => r.ok) ? 'Include upper and lower case, a number and a special character' : undefined) : undefined,
    again: tried && next !== again ? 'The passwords don’t match' : undefined,
  };

  if (!challenge)
    return (
      <PasswordGate
        intro="Enter your current password to begin. We'll email you a token to confirm it's you before you set a new password."
        button="Verify password"
        onSubmit={async (pw) => {
          try {
            setChallenge(await settingsApi.requestPasswordChange(u.id, pw));
            return null;
          } catch {
            return WRONG_PW;
          }
        }}
      />
    );
  return (
    <CodeForm
      label="Token from your email"
      sentTo={challenge.sentTo}
      expiresAt={challenge.expiresAt}
      submitLabel="Update password"
      onCancel={() => (setChallenge(null), setNext(''), setAgain(''), setTried(false))}
      beforeVerify={() => {
        setTried(true);
        return next.length >= 12 && rules.slice(1, 5).every((r) => r.ok) && next === again;
      }}
      verify={async (token) => {
        try {
          await settingsApi.changePassword(u.id, token, next);
        } catch (e) {
          if (e instanceof SettingsError && e.code === 'weak_password') throw new SettingsError('failed');
          throw e;
        }
        setChallenge(null);
        setNext('');
        setAgain('');
        setTried(false);
        toast('Password updated. Other devices were signed out.');
      }}
    >
      <PasswordField label="New password" value={next} onChange={setNext} error={err.next} autoComplete="new-password" />
      <PasswordField label="Confirm new password" value={again} onChange={setAgain} error={err.again} autoComplete="new-password" />
    </CodeForm>
  );
}

/** Extra (not in the old portal): the store's phone and the language of the reminder call (FR-107). */
export function StoreSection({ toast }: { toast: Toast }) {
  const { store } = useStore();
  const { user } = useAuth();
  const [data, setData] = useState<StoreSettings | null>(null);
  const [failed, setFailed] = useState(false);
  const [challenge, setChallenge] = useState<CodeChallenge | null>(null);

  useEffect(() => {
    let live = true;
    setData(null);
    setFailed(false);
    settingsApi.getStore(store.id).then(
      (d) => live && setData(d),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [store.id]);

  async function pick(l: Language) {
    if (!data || l === data.language) return;
    const before = data;
    setData({ ...data, language: l });
    try {
      setData(await settingsApi.setStoreLanguage(store.id, l));
      toast(`Reminder call language set to ${l}`);
    } catch {
      setData(before);
      toast('We could not save that. Please try again.');
    }
  }

  if (failed) return <Notice>We could not load the store settings. Please try again.</Notice>;
  if (!data) return <p className="m-0 py-6 text-sm text-ink-muted">Loading…</p>;
  return (
    <>
      <p className="m-0 text-[13px] text-ink-muted">Pizza Palace {store.name}. Each store has its own phone number and language. Switch store from the menu at the top left.</p>
      <EditRow
        label="Store phone"
        hint="We call this number if an order is not answered"
        value={formatZaPhone(data.phone)}
        edit={{
          initial: formatZaPhone(data.phone).replace('+27 ', ''),
          prefix: '+27',
          inputMode: 'tel',
          saveLabel: 'Verify and save',
          note: 'We send a code by SMS to confirm the new number.',
          onSave: async (draft) => {
            if (!normaliseZaPhone(draft)) return 'Enter a valid South African number, like 11 555 0100';
            try {
              setChallenge(await settingsApi.requestPhoneChange(user!.id, { kind: 'store', storeId: store.id }, draft));
              return null;
            } catch {
              return 'We could not send the code. Please try again.';
            }
          },
        }}
      />
      <div className="flex flex-col gap-2">
        <div className="text-[13px] font-semibold text-ink-soft">Reminder call language</div>
        <p className="m-0 max-w-[560px] text-xs text-ink-muted">If nobody responds to a new order within 2 minutes, we phone the store up to 3 times to remind you. The call names the order and when it was placed. You can't accept or decline by phone.</p>
        <div role="radiogroup" aria-label="Reminder call language" className="flex flex-wrap gap-3">
          {LANGUAGES.map((l) => {
            const on = data.language === l;
            return (
              <button key={l} type="button" role="radio" aria-checked={on} onClick={() => void pick(l)} className={`flex min-h-[48px] items-center gap-3 rounded-xl border-2 px-4 text-[15px] font-semibold ${on ? 'border-brand bg-brand-tint' : 'border-line-strong bg-white hover:border-[#B9B1A6]'}`}>
                <span aria-hidden="true" className={`flex h-[18px] w-[18px] items-center justify-center rounded-full border-2 ${on ? 'border-brand' : 'border-[#8A8178]'}`}>
                  {on && <span className="h-2 w-2 rounded-full bg-brand" />}
                </span>
                {l}
              </button>
            );
          })}
        </div>
      </div>
      {challenge && (
        <VerifyCodeModal
          userId={user!.id}
          challenge={challenge}
          onClose={() => setChallenge(null)}
          onVerified={(r) => {
            if (r.store) setData(r.store);
            setChallenge(null);
            toast('Store phone updated');
          }}
        />
      )}
    </>
  );
}

const SWITCHES: { key: keyof NotificationPrefs; label: string; hint: string; proposal?: boolean }[] = [
  { key: 'push', label: 'New order alerts', hint: 'A browser alert with the store, order number and total each time an order arrives.' },
  { key: 'sound', label: 'Play a sound', hint: 'A short chime with each alert so you notice it in a busy kitchen.', proposal: true },
  { key: 'review', label: 'Review reply reminders', hint: 'A nudge 30 minutes before the 2-hour window closes on a review you have not answered.', proposal: true },
];
const PERM: Record<Permission, { label: string; icon: string; bg: string; fg: string }> = {
  granted: { label: 'Allowed', icon: 'M5 12.5l4.5 4.5L19 7.5', bg: '#DCFCE7', fg: '#166534' },
  denied: { label: 'Blocked', icon: 'M6 6l12 12M18 6L6 18', bg: '#FDECEA', fg: '#8F1F18' },
  default: { label: 'Not allowed yet', icon: 'M12 8v5M12 16.5v.01', bg: '#FEF0D3', fg: '#7A3E06' },
  unsupported: { label: 'Not supported here', icon: 'M6 12h12', bg: '#E7E2DA', fg: '#4B433A' },
};

/** Extra (not in the old portal): alerts for this browser (FR-121). Saved on this device only. */
export function AlertsSection() {
  const { prefs, set, permission, ask } = useNotificationPrefs();
  const p = PERM[permission];
  return (
    <div className="flex max-w-[620px] flex-col gap-5">
      <p className="m-0 text-[13px] text-ink-muted">These apply to this browser only. Alerts appear whatever page you are on. Store managers are alerted for their own store, franchise owners for every store they own. Customer messages on WhatsApp are sent automatically and aren't set here.</p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1 basis-[240px]">
          <div className="text-[15px] font-semibold">Browser permission</div>
          <div className="text-[13px] text-ink-muted">{permission === 'denied' ? "Allow alerts for EasyEats in your browser's site settings, then come back." : 'Your browser must allow EasyEats to show alerts.'}</div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-bold" style={{ backgroundColor: p.bg, color: p.fg }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={p.icon} />
          </svg>
          {p.label}
        </span>
        {permission === 'default' && (
          <button type="button" onClick={() => void ask()} className="inline-flex min-h-[44px] items-center rounded-[10px] border border-[#D9D1C5] bg-white px-3.5 text-[13px] font-bold hover:bg-page">
            Allow alerts
          </button>
        )}
      </div>
      <ul className="m-0 flex list-none flex-col divide-y divide-line-soft p-0">
        {SWITCHES.map((s) => (
          <li key={s.key} className="flex items-center gap-4 py-3.5">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-[15px] font-semibold">
                {s.label}
                {s.proposal && <span className="rounded-full bg-st-completed-bg px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-st-completed-fg">Proposal</span>}
              </div>
              <div className="text-[13px] text-ink-muted">{s.hint}</div>
            </div>
            <Switch label={s.label} checked={prefs[s.key]} onChange={(v) => set({ [s.key]: v })} />
          </li>
        ))}
      </ul>
    </div>
  );
}
