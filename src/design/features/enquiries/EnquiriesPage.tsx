import { useCallback, useEffect, useState } from 'react';
import PageHeader from '../../components/PageHeader';
import Button from '../../components/ui/Button';
import { SidePanel } from '../../components/ui/Dialog';
import Notice from '../../components/ui/Notice';
import TextField from '../../components/ui/TextField';
import { enquiriesApi } from './api';
import { EnquiryError, NEXT_STATUS, STATUS_LABEL, type Enquiry, type EnquiryStatus } from './types';

const PILL: Record<EnquiryStatus, string> = {
  NEW: 'bg-page text-ink-soft',
  OPEN: 'bg-page text-ink-soft',
  IN_PROGRESS: 'bg-st-ready-bg text-st-ready-fg',
  WAITING_ON_REQUESTER: 'bg-warn-tint text-st-incoming-fg',
  RESOLVED: 'bg-st-accepted-bg text-st-accepted-fg',
  CLOSED: 'bg-st-accepted-bg text-st-accepted-fg',
  JIRA_RECONCILE: 'bg-warn-tint text-st-incoming-fg',
};

export function age(seconds: number): string {
  if (seconds < 60) return `${Math.floor(seconds)}s`;
  const m = Math.floor(seconds / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h}h` : `${Math.floor(h / 24)}d`;
}

const Pill = ({ s }: { s: EnquiryStatus }) => <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-bold ${PILL[s]}`}>{STATUS_LABEL[s]}</span>;

/** The support queue for EasyEats staff: every enquiry that was accepted, even while Jira is down. */
export default function EnquiriesPage() {
  const [items, setItems] = useState<Enquiry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState<string | null>(null);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      setItems(await enquiriesApi.list());
    } catch {
      setFailed(true);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const current = items?.find((e) => e.id === open) ?? null;

  return (
    <>
      <PageHeader title="Support queue" description="Accepted enquiries from the public site. Available even when Jira is down.">
        <span className="flex-1" />
        <Button variant="secondary" onClick={() => void load()} className="w-auto min-h-[44px]">
          Refresh
        </Button>
      </PageHeader>
      <div className="px-4 py-6 sm:px-8">
        {failed ? (
          <Notice>We could not load the support queue. Please try again.</Notice>
        ) : !items ? (
          <p className="py-16 text-center text-sm text-ink-muted">Loading…</p>
        ) : items.length === 0 ? (
          <p className="py-16 text-center text-sm text-ink-muted">No accepted enquiries yet.</p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-line bg-white">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="text-xs font-bold uppercase tracking-wide text-ink-muted">
                <tr>
                  {['Reference', 'Subject', 'Status', 'Owner', 'Age', 'Jira'].map((h) => (
                    <th key={h} className="px-4 py-3">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((e) => (
                  <tr key={e.id} className="cursor-pointer border-t border-line hover:bg-page" onClick={() => setOpen(e.id)}>
                    <td className="px-4 py-3 font-mono text-xs text-ink-soft">{e.trackingId}</td>
                    <td className="px-4 py-3">
                      <button type="button" onClick={() => setOpen(e.id)} className="bg-transparent p-0 text-left font-semibold hover:underline">
                        {e.subject}
                      </button>
                      {e.hasAttachment && <span className="ml-2 text-xs text-ink-muted">attachment</span>}
                    </td>
                    <td className="px-4 py-3">
                      <Pill s={e.status} />
                    </td>
                    <td className="px-4 py-3 text-ink-soft">{e.owner || '—'}</td>
                    <td className="px-4 py-3 tabular-nums text-ink-soft">{age(e.ageSeconds)}</td>
                    <td className="px-4 py-3">{e.jiraSynced ? <span className="font-semibold text-good">{e.jiraIssueKey}</span> : <span className="font-semibold text-st-incoming-fg">Not synced</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {current && <Detail key={current.id} e={current} onClose={() => setOpen(null)} onChanged={load} />}
    </>
  );
}

function Detail({ e, onClose, onChanged }: { e: Enquiry; onClose: () => void; onChanged: () => Promise<void> }) {
  const [owner, setOwner] = useState(e.owner);
  const [note, setNote] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  async function run(label: string, fn: () => Promise<void>, after?: () => void) {
    setBusy(true);
    setProblem(null);
    setSaved(null);
    try {
      await fn();
      after?.();
      setSaved(label);
      await onChanged();
    } catch (err) {
      setProblem(err instanceof EnquiryError && err.message !== err.code ? err.message : 'That did not work. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <SidePanel title={e.subject} onClose={onClose} footer={<Button variant="secondary" onClick={onClose}>Close</Button>}>
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center gap-3">
          <Pill s={e.status} />
          <span className="font-mono text-xs text-ink-muted">{e.trackingId}</span>
        </div>
        {problem && <Notice>{problem}</Notice>}
        {saved && <Notice tone="info">{saved}</Notice>}

        <section className="flex flex-col gap-2">
          <h3 className="m-0 text-[15px] font-bold">Owner</h3>
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <TextField label="Who is looking after this" value={owner} onChange={setOwner} />
            </div>
            <Button className="w-auto" disabled={busy || !owner.trim() || owner.trim() === e.owner} onClick={() => void run('Owner saved', () => enquiriesApi.assignOwner(e.id, owner))}>
              Assign
            </Button>
          </div>
        </section>

        <section className="flex flex-col gap-2">
          <h3 className="m-0 text-[15px] font-bold">Status</h3>
          {NEXT_STATUS[e.status].length === 0 ? (
            <p className="m-0 text-sm text-ink-muted">This enquiry cannot be moved yet.</p>
          ) : (
            <>
              <TextField label="Reason (optional)" value={reason} onChange={setReason} />
              <div className="flex flex-wrap gap-2">
                {NEXT_STATUS[e.status].map((to) => (
                  <Button key={to} variant="secondary" className="w-auto" disabled={busy} onClick={() => void run(`Moved to ${STATUS_LABEL[to]}`, () => enquiriesApi.transition(e.id, to, reason.trim() || undefined, owner.trim() || undefined), () => setReason(''))}>
                    Move to {STATUS_LABEL[to]}
                  </Button>
                ))}
              </div>
            </>
          )}
        </section>

        <section className="flex flex-col gap-2">
          <h3 className="m-0 text-[15px] font-bold">Add a note</h3>
          <TextField label="Internal note" value={note} onChange={setNote} />
          <div>
            <Button className="w-auto" disabled={busy || !note.trim()} onClick={() => void run('Note added', () => enquiriesApi.addNote(e.id, note), () => setNote(''))}>
              Add note
            </Button>
          </div>
        </section>

        {!e.jiraSynced && (
          <section className="flex flex-col gap-2">
            <h3 className="m-0 text-[15px] font-bold">Jira</h3>
            <p className="m-0 text-sm text-ink-soft">This enquiry is saved, but Jira does not have it yet.</p>
            <div>
              <Button variant="secondary" className="w-auto" disabled={busy} onClick={() => void run('Sent to Jira again', async () => void (await enquiriesApi.replayJira(e.id)))}>
                Send to Jira again
              </Button>
            </div>
          </section>
        )}
      </div>
    </SidePanel>
  );
}
