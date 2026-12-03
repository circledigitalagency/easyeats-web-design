import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import PageHeader from '../../components/PageHeader';
import { useStore } from '../../components/StoreContext';
import Toast, { useToast } from '../../components/Toast';
import Button from '../../components/ui/Button';
import Notice from '../../components/ui/Notice';
import { useAuth } from '../auth/AuthContext';
import { ROLE_LABEL } from '../auth/permissions';
import { casesApi } from './api';
import NewCaseModal from './NewCaseModal';
import { Avatar, StatusChip } from './parts';
import { AUTO_CLOSE_DAYS, CasesError, dateText, FILE_ACCEPT, fileSize, MAX_FILE_BYTES, MAX_FILES, stampText, type Author, type CaseDetail, type CaseMessage } from './types';
import { dash } from '../../integration/routes';

const MAX_TEXT = 4000;

/** One case: what was asked, what was said, and what you can do next. */
export default function CasePage() {
  const { id = '' } = useParams();
  const { user } = useAuth();
  const { stores } = useStore();
  const toast = useToast();
  const location = useLocation();
  const [c, setC] = useState<CaseDetail | null>(null);
  const [missing, setMissing] = useState(false);
  const [error, setError] = useState(false);
  const [text, setText] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [following, setFollowing] = useState(false);
  const [fail, setFail] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const me: Author | null = user ? { name: `${user.firstName} ${user.surname}`, role: 'franchise', title: ROLE_LABEL[user.role] } : null;

  useEffect(() => {
    let live = true;
    setC(null);
    setMissing(false);
    setError(false);
    casesApi.get(id).then(
      (d) => live && setC(d),
      (e) => live && (e instanceof CasesError && e.code === 'not_found' ? setMissing(true) : setError(true)),
    );
    return () => {
      live = false;
    };
  }, [id]);

  const created = (location.state as { created?: string } | null)?.created;
  useEffect(() => {
    if (created) toast.show(`Case ${created} sent. We will reply within one business day.`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [created]);

  function pick(list: FileList | null) {
    if (!list) return;
    const next = [...files];
    let problem: string | null = null;
    for (const f of Array.from(list)) {
      if (f.size > MAX_FILE_BYTES) problem = `${f.name} is over ${MAX_FILE_BYTES / 1024 / 1024} MB`;
      else if (!FILE_ACCEPT.split(',').includes(f.type)) problem = `${f.name} is not an image or PDF`;
      else if (next.length >= MAX_FILES) problem = `You can attach up to ${MAX_FILES} files`;
      else next.push(f);
    }
    setFileError(problem);
    setFiles(next);
    if (input.current) input.current.value = '';
  }

  async function send() {
    if (!c || !me || !text.trim()) return;
    setBusy(true);
    setFail(null);
    try {
      setC(await casesApi.reply(c.id, text, files, me));
      setText('');
      setFiles([]);
      setTimeout(() => end.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 50);
    } catch (e) {
      setFail(e instanceof CasesError && e.code === 'closed' ? 'This case has been closed. Start a follow-up case instead.' : 'We could not send your reply. Please try again.');
    } finally {
      setBusy(false);
    }
  }
  async function confirm() {
    if (!c || !me) return;
    setBusy(true);
    try {
      setC(await casesApi.confirmResolved(c.id, me));
      toast.show('Thanks for confirming. This case is now closed.');
    } catch {
      setFail('We could not close this case. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const back = (
    <Link to={dash("/cases")} className="inline-flex min-h-[44px] items-center gap-2 text-sm font-bold text-brand-deep hover:underline">
      ← Back to Support
    </Link>
  );
  if (missing || error)
    return (
      <>
        <PageHeader title="Support" />
        <div className="flex max-w-[760px] flex-col gap-4 px-4 py-6 sm:px-8">
          {back}
          <Notice>{missing ? 'We could not find that case.' : 'We could not load this case. Please try again.'}</Notice>
        </div>
      </>
    );
  if (!c)
    return (
      <>
        <PageHeader title="Support" />
        <p className="px-8 py-16 text-center text-sm text-ink-muted">Loading the case…</p>
      </>
    );

  const first = c.messages.find((m) => m.kind === 'message');
  const rest = c.messages.filter((m) => m !== first);
  const store = stores.find((s) => s.id === c.storeId)?.name ?? c.storeId;
  const closesOn = c.resolvedAt ? new Date(new Date(c.resolvedAt).getTime() + AUTO_CLOSE_DAYS * 86_400_000).toISOString() : null;

  return (
    <>
      <PageHeader title={c.title} description={`${c.ref} · ${store} · ${c.category} · Opened ${dateText(c.createdAt)}`}>
        <StatusChip status={c.status} />
      </PageHeader>

      <div className="flex max-w-[860px] flex-col gap-5 px-4 py-6 sm:px-8">
        {back}

        {c.status === 'resolved' && (
          <div role="status" className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-2xl bg-[#E9F6EC] px-5 py-4">
            <div className="min-w-0 flex-1 basis-[280px]">
              <p className="m-0 text-[15px] font-bold text-st-accepted-fg">Support says this is sorted. Is it?</p>
              <p className="m-0 mt-0.5 text-[13px] text-st-accepted-fg">
                If not, reply below and we will reopen it. {closesOn && <>With no reply it closes by itself on {dateText(closesOn)}.</>}
              </p>
            </div>
            <Button className="w-auto!" onClick={() => void confirm()} disabled={busy}>
              Yes, it is resolved
            </Button>
          </div>
        )}
        {c.status === 'waiting' && (
          <div role="status" className="rounded-2xl bg-warn-tint px-5 py-3 text-sm font-medium text-st-incoming-fg">
            Support is waiting for your reply before they can carry on.
          </div>
        )}

        <ol aria-label="Conversation" className="m-0 flex list-none flex-col p-0">
          {first && <Message m={first} label="Original request" />}
          {rest.map((m) => (m.kind === 'event' ? <Event key={m.id} m={m} /> : <Message key={m.id} m={m} />))}
        </ol>
        <div ref={end} />

        {c.status === 'closed' ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white px-5 py-4">
            <p className="m-0 text-sm text-ink-soft">This case is closed. Need more help with it?</p>
            <button type="button" onClick={() => setFollowing(true)} className="inline-flex min-h-[44px] items-center rounded-[10px] border border-[#D9D1C5] bg-white px-4 text-sm font-bold hover:bg-page">
              Start a follow-up case
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-5">
            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              Your reply
              <textarea value={text} onChange={(e) => setText(e.target.value.slice(0, MAX_TEXT))} rows={4} placeholder="Type your reply…" className="w-full resize-y rounded-xl border-2 border-line-strong bg-white px-3.5 py-3 text-[15px] font-normal focus:border-brand focus:outline-hidden" />
            </label>
            {files.length > 0 && (
              <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                {files.map((f, i) => (
                  <li key={f.name + i} className="inline-flex items-center gap-2 rounded-full bg-page px-3 py-1 text-[13px]">
                    {f.name} <span className="text-ink-muted">{fileSize(f.size)}</span>
                    <button type="button" aria-label={`Remove ${f.name}`} onClick={() => setFiles(files.filter((_, j) => j !== i))} className="px-1 font-bold text-ink-muted hover:text-ink">
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {fileError && <span className="text-[13px] font-medium text-bad">{fileError}</span>}
            {fail && <Notice>{fail}</Notice>}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <input ref={input} type="file" accept={FILE_ACCEPT} multiple hidden onChange={(e) => pick(e.target.files)} aria-label="Attachment" />
                <button type="button" onClick={() => input.current?.click()} disabled={files.length >= MAX_FILES} className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border border-[#D9D1C5] bg-white px-3.5 text-[13px] font-bold hover:bg-page disabled:opacity-50">
                  Add attachment
                </button>
                <span className="text-xs text-ink-muted">Please do not share passwords.</span>
              </div>
              <Button className="w-auto!" onClick={() => void send()} disabled={busy || !text.trim()}>
                {busy ? 'Sending…' : c.status === 'resolved' ? 'Reply and reopen' : 'Send reply'}
              </Button>
            </div>
          </div>
        )}
      </div>
      {following && <NewCaseModal prefill={{ follow: c.ref, about: c.title, category: c.category }} onClose={() => setFollowing(false)} />}
      <Toast message={toast.message} side="left" />
    </>
  );
}

/** A person's message. Support's are set apart with a tint so you can tell who is talking at a glance. */
function Message({ m, label }: { m: CaseMessage; label?: string }) {
  const support = m.author?.role === 'support';
  return (
    <li className={`flex flex-col gap-2 border-t border-line px-1 py-5 first:border-t-0 sm:px-3 ${support ? 'bg-[#F7F4EE]' : ''}`}>
      {label && <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">{label}</span>}
      <div className="flex items-start gap-3">
        <Avatar author={m.author!} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <span className="text-[15px] font-bold">{m.author!.name} <span className="ml-1 text-[13px] font-normal text-ink-muted">{m.author!.title}</span></span>
            <time dateTime={m.at} className="text-[13px] text-ink-muted">{stampText(m.at)}</time>
          </div>
          <p className="m-0 mt-1.5 whitespace-pre-wrap wrap-break-word text-[15px] leading-relaxed">{m.text}</p>
          {m.files && m.files.length > 0 && (
            <ul className="m-0 mt-2 flex list-none flex-wrap gap-2 p-0">
              {m.files.map((f) => (
                <li key={f.name} className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-[13px] ring-1 ring-line">
                  {f.name} <span className="text-ink-muted">{fileSize(f.size)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </li>
  );
}

/** Something that happened to the case, in plain words. */
function Event({ m }: { m: CaseMessage }) {
  return (
    <li className="flex items-center gap-3 px-1 py-2 text-[13px] text-ink-muted sm:px-3">
      <span aria-hidden="true" className="h-px flex-1 bg-line" />
      <span>
        {m.text} <span className="text-ink-muted/80">· {stampText(m.at)}</span>
      </span>
      <span aria-hidden="true" className="h-px flex-1 bg-line" />
    </li>
  );
}
