import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Icon from '../../components/Icon';
import PublicShell from '../../components/PublicShell';
import Button from '../../components/ui/Button';
import Notice from '../../components/ui/Notice';
import TextField from '../../components/ui/TextField';
import { supportApi } from './api';
import { CONSENT_VERSION, SupportError, TOPICS, type SupportReceipt, type SupportRequestInput } from './types';
import { fileProblem, validate, type Errors, type FieldKey, type FormValues } from './validate';

type Phase = 'form' | 'sending' | 'uncertain' | 'done';

const EMPTY: FormValues = { fullName: '', email: '', business: '', topic: '', subject: '', message: '', existingRef: '', consent: false, file: null };
const FIELD_ORDER: FieldKey[] = ['fullName', 'email', 'topic', 'subject', 'message', 'file', 'existingRef', 'consent'];
const LABEL: Record<FieldKey, string> = { fullName: 'Full name', email: 'Email', topic: 'Topic', subject: 'Subject', message: 'Message', file: 'Attachment', existingRef: 'Existing tracking ID', consent: 'Consent' };
const fid = (k: FieldKey) => `sf-${k}`;
const newKey = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : String(Date.now() + Math.random()));
const BOX = 'w-full rounded-xl border bg-white px-4 text-base outline-hidden focus:border-brand';

export default function SupportPage() {
  const [params] = useSearchParams();
  const [v, setV] = useState<FormValues>({ ...EMPTY, existingRef: params.get('ref') ?? '' });
  const [errors, setErrors] = useState<Errors>({});
  const [attempted, setAttempted] = useState(false);
  const [phase, setPhase] = useState<Phase>('form');
  const [receipt, setReceipt] = useState<SupportReceipt | null>(null);
  const [banner, setBanner] = useState<{ tone: 'bad' | 'warn'; text: string } | null>(null);
  const key = useRef(newKey()); // one idempotency key per request context (FR-688)
  const snapshot = useRef<SupportRequestInput | null>(null);
  const summary = useRef<HTMLDivElement>(null);

  const set = <K extends keyof FormValues>(k: K, val: FormValues[K]) => {
    const next = { ...v, [k]: val };
    setV(next);
    if (attempted) setErrors(validate(next)); // once they have tried, errors update as they fix them
  };

  const dirty = useMemo(() => JSON.stringify({ ...v, file: v.file?.name }) !== JSON.stringify({ ...EMPTY, existingRef: params.get('ref') ?? '', file: undefined }), [v, params]);
  useEffect(() => {
    if (phase !== 'form' || !dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault(); // CNF-LP-001, browser-level part
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [phase, dirty]);

  async function send(input: SupportRequestInput) {
    setPhase('sending');
    setBanner(null);
    try {
      setReceipt(await supportApi.submit(input, key.current));
      setPhase('done');
    } catch (err) {
      if (err instanceof SupportError && err.code === 'uncertain') setPhase('uncertain');
      else {
        setPhase('form');
        setBanner({ tone: 'bad', text: 'We could not send your request right now. Nothing was saved. Please try again in a few minutes.' });
      }
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (phase === 'sending') return;
    setAttempted(true);
    const found = validate(v);
    setErrors(found);
    if (Object.keys(found).length) {
      requestAnimationFrame(() => summary.current?.focus());
      return;
    }
    const input: SupportRequestInput = {
      fullName: v.fullName.trim(),
      email: v.email.trim(),
      business: v.business.trim() || undefined,
      topic: v.topic as SupportRequestInput['topic'],
      subject: v.subject.trim(),
      message: v.message.trim(),
      existingRef: v.existingRef.trim().toUpperCase() || undefined,
      attachment: v.file ? { name: v.file.name, size: v.file.size } : undefined,
      file: v.file ?? undefined,
      consentVersion: CONSENT_VERSION,
    };
    snapshot.current = input; // kept so an uncertain outcome is resolved, never silently re-sent edited (FR-691)
    void send(input);
  }

  function reset(existingRef = '') {
    key.current = newKey(); // a new request context after confirmed acceptance (FR-697)
    snapshot.current = null;
    setV({ ...EMPTY, existingRef });
    setErrors({});
    setAttempted(false);
    setReceipt(null);
    setBanner(null);
    setPhase('form');
  }

  const errList = FIELD_ORDER.filter((k) => errors[k]);

  return (
    <PublicShell>
      <div className="mx-auto grid max-w-[1120px] gap-12 px-6 py-12 lg:grid-cols-[340px_1fr] lg:gap-20 lg:py-16">
        <Intro />
        <section aria-live="polite">
          {phase === 'done' && receipt ? (
            <Receipt receipt={receipt} onFollowUp={() => reset(receipt.trackingId)} onAnother={() => reset()} />
          ) : phase === 'uncertain' && snapshot.current ? (
            <Uncertain input={snapshot.current} idemKey={key.current} onResolved={(r) => { setReceipt(r); setPhase('done'); }} onResend={() => void send(snapshot.current!)} />
          ) : (
            <form onSubmit={submit} noValidate className="flex flex-col gap-6">
              <h2 className="m-0 font-heading text-[26px] font-normal tracking-tight">Send a support request</h2>
              {banner && <Notice tone={banner.tone}>{banner.text}</Notice>}

              {errList.length > 0 && (
                <div ref={summary} tabIndex={-1} role="alert" className="rounded-[14px] border border-st-declined-accent bg-bad-tint p-4 outline-hidden">
                  <p className="m-0 text-[15px] font-bold text-st-declined-fg">Please fix {errList.length === 1 ? '1 thing' : `${errList.length} things`} before sending</p>
                  <ul className="m-0 mt-2 flex list-none flex-col gap-1 p-0 text-sm">
                    {errList.map((k) => (
                      <li key={k}>
                        <a
                          href={`#${fid(k)}`}
                          onClick={(ev) => {
                            ev.preventDefault();
                            document.getElementById(fid(k))?.focus();
                          }}
                          className="font-semibold text-st-declined-fg underline"
                        >
                          {LABEL[k]}
                        </a>
                        : {errors[k]}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="grid gap-5 sm:grid-cols-2">
                <TextField id={fid('fullName')} label={<Lbl text="Full name" required />} value={v.fullName} onChange={(x) => set('fullName', x)} error={errors.fullName} autoComplete="name" />
                <TextField id={fid('email')} label={<Lbl text="Email" required />} type="email" value={v.email} onChange={(x) => set('email', x)} error={errors.email} autoComplete="email" />
              </div>
              <TextField id="sf-business" label={<Lbl text="Restaurant or business name" />} value={v.business} onChange={(x) => set('business', x)} autoComplete="organization" />

              <Select id={fid('topic')} label={<Lbl text="Topic" required />} value={v.topic} onChange={(x) => set('topic', x)} error={errors.topic} />
              <TextField id={fid('subject')} label={<Lbl text="Subject" required />} value={v.subject} onChange={(x) => set('subject', x)} error={errors.subject} />
              <TextArea id={fid('message')} label={<Lbl text="Message" required />} value={v.message} onChange={(x) => set('message', x)} error={errors.message} />

              <FileField id={fid('file')} file={v.file} error={errors.file} onPick={(f) => set('file', f)} />
              <TextField
                id={fid('existingRef')}
                label={<Lbl text="Existing tracking ID" />}
                value={v.existingRef}
                onChange={(x) => set('existingRef', x.toUpperCase())}
                error={errors.existingRef}
                placeholder="EZ-7K3QPX"
              />
              <p className="-mt-3 text-[13px] leading-relaxed text-ink-muted">Following up? Add the ID from your receipt so we can link it to your earlier request.</p>

              <Consent checked={v.consent} error={errors.consent} onChange={(c) => set('consent', c)} />

              <Button type="submit" disabled={phase === 'sending'} className="sm:w-auto sm:self-start">
                {phase === 'sending' ? 'Sending…' : 'Send support request'}
              </Button>
              <p className="m-0 text-[13px] text-ink-muted">
                Already have an account? <Link to="/login" className="font-semibold text-brand-deep hover:underline">Sign in</Link>
              </p>
            </form>
          )}
        </section>
      </div>
    </PublicShell>
  );
}

/* ---------- left column ---------- */

function Intro() {
  const steps = [
    ['Send the form', 'Tell us what you need. It takes about two minutes.'],
    ['Get a tracking ID', 'You see it straight away and we email it to you.'],
    ['We follow up by email', 'A support agent replies to the address you give us.'],
  ];
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <h1 className="m-0 font-display text-[44px] font-extrabold leading-[1.04] tracking-tight">
          Get <span className="text-brand">support.</span>
        </h1>
        <p className="m-0 text-base leading-relaxed text-ink-soft">No account needed. Whether you are a restaurant, a franchise partner or just curious, send us a note and a person will pick it up.</p>
      </div>
      <ol className="m-0 flex list-none flex-col p-0">
        {steps.map(([t, d], i) => (
          <li key={t} className="relative flex gap-4 pb-6 last:pb-0">
            {i < steps.length - 1 && <span aria-hidden="true" className="absolute left-[13px] top-8 h-[calc(100%-20px)] w-px bg-line-strong" />}
            <span className="relative flex h-[27px] w-[27px] flex-none items-center justify-center rounded-full border border-brand-ink bg-page text-[13px] font-bold">{i + 1}</span>
            <span className="flex flex-col gap-0.5">
              <span className="text-[15px] font-bold">{t}</span>
              <span className="text-sm leading-relaxed text-ink-soft">{d}</span>
            </span>
          </li>
        ))}
      </ol>
      <div className="flex gap-3 rounded-[14px] bg-warn-tint p-4 text-sm leading-relaxed text-warn-fg">
        <Icon name="warning" size={18} strokeWidth={2.3} className="mt-0.5 flex-none" />
        <span>
          <strong>Keep it safe.</strong> Never put passwords, card numbers or one-time codes in your message or attachment. We will never ask for them.
        </span>
      </div>
    </div>
  );
}

/* ---------- receipt ---------- */

function Receipt({ receipt, onFollowUp, onAnother }: { receipt: SupportReceipt; onFollowUp: () => void; onAnother: () => void }) {
  const [copied, setCopied] = useState(false);
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => head.current?.focus(), []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(receipt.trackingId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the ID is on screen to copy by hand */
    }
  };
  return (
    <div className="flex flex-col gap-6">
      <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-st-accepted-bg text-st-accepted-fg">
        <Icon name="check" size={26} strokeWidth={2.4} />
      </span>
      <div className="flex flex-col gap-2">
        <h2 ref={head} tabIndex={-1} className="m-0 font-heading text-[32px] font-normal tracking-tight outline-hidden">
          Request received
        </h2>
        <p className="m-0 text-base leading-relaxed text-ink-soft">Keep your tracking ID. You will need it if you follow up.</p>
      </div>

      <div className="flex flex-wrap items-center gap-4 border-y border-line py-5">
        <div className="flex flex-col gap-1">
          <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-ink-muted">Tracking ID</span>
          <span className="font-sans text-[40px] font-bold leading-none tracking-wider tabular-nums">{receipt.trackingId}</span>
        </div>
        <span className="flex-1" />
        <button type="button" onClick={copy} className="min-h-[44px] rounded-xl border border-[#D9D1C5] bg-white px-5 text-sm font-bold hover:bg-page">
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>

      <ul className="m-0 flex list-none flex-col gap-2.5 p-0 text-[15px] leading-relaxed text-ink-soft">
        <li>
          We sent a confirmation to <strong className="text-ink">{receipt.email}</strong>. It usually arrives within a few minutes, but delivery is not guaranteed, so check your spam folder.
        </li>
        <li>That email comes from a no-reply address. Replies to it are not read. To follow up, come back to this page and add your tracking ID.</li>
      </ul>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button onClick={onFollowUp} className="sm:w-auto">
          Follow up on this request
        </Button>
        <Button variant="secondary" onClick={onAnother} className="sm:w-auto">
          Submit another request
        </Button>
      </div>
    </div>
  );
}

/* ---------- uncertain outcome (FR-691, FR-692) ---------- */

function Uncertain({ input, idemKey, onResolved, onResend }: { input: SupportRequestInput; idemKey: string; onResolved: (r: SupportReceipt) => void; onResend: () => void }) {
  const [busy, setBusy] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const resolve = async () => {
    setBusy(true);
    const r = await supportApi.resolve(idemKey).catch(() => null);
    setBusy(false);
    if (r) onResolved(r);
    else setNotFound(true);
  };
  return (
    <div className="flex flex-col gap-5">
      <h2 className="m-0 font-heading text-[26px] font-normal tracking-tight">We are not sure it went through</h2>
      <Notice tone="warn">We did not get an answer in time. Your request may or may not have reached us. Check before sending again, so we do not end up with two.</Notice>
      <div className="rounded-xl border border-line bg-white p-4 text-sm leading-relaxed">
        <div className="font-bold">{input.subject}</div>
        <div className="text-ink-soft">From {input.fullName} · {input.email}</div>
      </div>
      {notFound && <Notice tone="warn">We could not find it, so it was not received. You can send it again exactly as it is.</Notice>}
      <div className="flex flex-col gap-3 sm:flex-row">
        {notFound ? (
          <Button onClick={onResend} className="sm:w-auto">Send again</Button>
        ) : (
          <Button onClick={resolve} disabled={busy} className="sm:w-auto">{busy ? 'Checking…' : 'Resolve submission'}</Button>
        )}
      </div>
    </div>
  );
}

/* ---------- small field pieces ---------- */

function Lbl({ text, required }: { text: string; required?: boolean }) {
  return (
    <>
      {text} <span className={`text-[13px] font-medium ${required ? 'text-brand-deep' : 'text-ink-muted'}`}>{required ? '(required)' : '(optional)'}</span>
    </>
  );
}

function Wrap({ id, label, error, children, hint }: { id: string; label: ReactNode; error?: string; children: ReactNode; hint?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">{label}</label>
      {children}
      {hint && !error && <span className="text-[13px] text-ink-muted">{hint}</span>}
      {error && <span id={`${id}-err`} className="text-[13px] font-medium text-bad">{error}</span>}
    </div>
  );
}

function Select({ id, label, value, onChange, error }: { id: string; label: ReactNode; value: string; onChange: (v: string) => void; error?: string }) {
  return (
    <Wrap id={id} label={label} error={error}>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined} className={`${BOX} min-h-[50px] ${error ? 'border-st-declined-accent' : 'border-line-strong'} ${value ? '' : 'text-ink-muted'}`}>
        <option value="">Choose a topic</option>
        {TOPICS.map((t) => (
          <option key={t.id} value={t.id}>{t.label}</option>
        ))}
      </select>
    </Wrap>
  );
}

function TextArea({ id, label, value, onChange, error }: { id: string; label: ReactNode; value: string; onChange: (v: string) => void; error?: string }) {
  return (
    <Wrap id={id} label={label} error={error}>
      <textarea id={id} value={value} onChange={(e) => onChange(e.target.value)} rows={6} aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined} className={`${BOX} min-h-[160px] resize-y py-3 leading-relaxed ${error ? 'border-st-declined-accent' : 'border-line-strong'}`} />
    </Wrap>
  );
}

function FileField({ id, file, error, onPick }: { id: string; file: File | null; error?: string; onPick: (f: File | null) => void }) {
  const hint = useId();
  return (
    <Wrap id={id} label={<Lbl text="Attachment" />} error={error} hint="One file, up to 10 MB. PDF, PNG, JPG or DOCX.">
      <div className="flex flex-wrap items-center gap-3">
        <input
          id={id}
          type="file"
          accept=".pdf,.png,.jpg,.jpeg,.docx"
          aria-describedby={error ? `${id}-err` : hint}
          onChange={(e) => {
            const f = e.target.files?.[0] ?? null;
            onPick(f);
            if (f && fileProblem(f)) e.target.value = '';
          }}
          className="block w-full text-sm file:mr-3 file:min-h-[44px] file:cursor-pointer file:rounded-xl file:border file:border-[#D9D1C5] file:bg-white file:px-4 file:font-bold hover:file:bg-page"
        />
        {file && !error && (
          <button type="button" onClick={() => { onPick(null); const el = document.getElementById(id) as HTMLInputElement | null; if (el) el.value = ''; }} className="min-h-[44px] text-sm font-semibold text-brand-deep hover:underline">
            Remove {file.name}
          </button>
        )}
      </div>
      <span id={hint} className="sr-only">Optional. One file only.</span>
    </Wrap>
  );
}

function Consent({ checked, error, onChange }: { checked: boolean; error?: string; onChange: (c: boolean) => void }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed">
        <input id={fid('consent')} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} aria-invalid={!!error} aria-describedby={error ? 'sf-consent-err' : undefined} className="mt-0.5 h-5 w-5 flex-none accent-brand" />
        <span>
          I agree that EasyEats may process the details I have entered to respond to this request.{' '}
          <a href="/popia" target="_blank" rel="noreferrer" className="font-semibold text-brand-deep underline">
            Read the POPIA notice
          </a>
          <span className="text-ink-muted"> (opens in a new tab)</span>
        </span>
      </label>
      {error && <span id="sf-consent-err" className="text-[13px] font-medium text-bad">{error}</span>}
    </div>
  );
}
