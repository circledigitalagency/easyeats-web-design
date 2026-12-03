import { useCallback, useEffect, useState } from 'react';
import LiveLogConsole from '../../../components/LiveLogConsole';
import PageHeader from '../../components/PageHeader';
import Button from '../../components/ui/Button';
import { Modal } from '../../components/ui/Dialog';
import Notice from '../../components/ui/Notice';
import { auditsApi } from './api';
import { AuditError, type AuditEntry } from './types';

export const PAGE_SIZE = 10;

const when = (iso: string) => new Date(iso).toLocaleString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/** The system audit trail for administrators, with the live server log underneath when it is switched on. */
export default function AuditsPage() {
  const [rows, setRows] = useState<AuditEntry[] | null>(null);
  const [problem, setProblem] = useState<'forbidden' | 'failed' | null>(null);
  const [page, setPage] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const [clearing, setClearing] = useState(false);

  const load = useCallback(async () => {
    setProblem(null);
    try {
      setRows(await auditsApi.list());
      setPage(0);
    } catch (e) {
      setProblem(e instanceof AuditError && e.code === 'forbidden' ? 'forbidden' : 'failed');
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function clear() {
    setClearing(true);
    try {
      await auditsApi.clear();
      setRows([]);
      setPage(0);
      setConfirm(false);
    } catch {
      setConfirm(false);
      setProblem('failed');
    } finally {
      setClearing(false);
    }
  }

  const pages = Math.max(1, Math.ceil((rows?.length ?? 0) / PAGE_SIZE));
  const shown = rows?.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE) ?? [];

  return (
    <>
      <PageHeader title="System audit log" description="What people and the system did, newest first.">
        <span className="flex-1" />
        <Button variant="secondary" className="w-auto min-h-[44px]" onClick={() => void load()}>
          Refresh
        </Button>
        <Button variant="danger" onClick={() => setConfirm(true)} disabled={!rows?.length}>
          Clear log
        </Button>
      </PageHeader>
      <div className="flex flex-col gap-8 px-4 py-6 sm:px-8">
        {problem === 'forbidden' ? (
          <Notice>Only administrators can see the audit log.</Notice>
        ) : problem ? (
          <Notice>We could not load the audit log. Please try again.</Notice>
        ) : !rows ? (
          <p className="py-16 text-center text-sm text-ink-muted">Loading…</p>
        ) : rows.length === 0 ? (
          <p className="py-16 text-center text-sm text-ink-muted">The audit log is empty.</p>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-line bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="text-xs font-bold uppercase tracking-wide text-ink-muted">
                  <tr>
                    {['Event', 'Who', 'Category', 'Message', 'When'].map((h) => (
                      <th key={h} className="px-4 py-3">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {shown.map((r) => (
                    <tr key={r.id} className="border-t border-line align-top">
                      <td className="px-4 py-3 font-mono text-xs">{r.eventType || '—'}</td>
                      <td className="px-4 py-3">
                        {r.actor || 'System'}
                        {r.actorType && <span className="block text-xs text-ink-muted">{r.actorType}</span>}
                      </td>
                      <td className="px-4 py-3 text-ink-soft">{r.eventCategory || '—'}</td>
                      <td className="px-4 py-3">{r.message || '—'}</td>
                      <td className="whitespace-nowrap px-4 py-3 tabular-nums text-ink-soft">{r.at ? when(r.at) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center gap-3 border-t border-line px-4 py-3 text-sm">
              <span className="flex-1 text-ink-muted">
                Page {page + 1} of {pages}
              </span>
              <Button variant="secondary" className="w-auto min-h-[44px]" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <Button variant="secondary" className="w-auto min-h-[44px]" disabled={page >= pages - 1} onClick={() => setPage((p) => p + 1)}>
                Next
              </Button>
            </div>
          </div>
        )}
        {problem !== 'forbidden' && <LiveLogConsole />}
      </div>
      {confirm && (
        <Modal
          alert
          title="Clear the audit log?"
          onClose={() => setConfirm(false)}
          footer={
            <>
              <Button variant="secondary" className="w-auto" onClick={() => setConfirm(false)} disabled={clearing}>
                Keep it
              </Button>
              <Button variant="danger" onClick={() => void clear()} disabled={clearing}>
                {clearing ? 'Clearing…' : 'Clear log'}
              </Button>
            </>
          }
        >
          <p className="m-0 text-[15px] text-ink-soft">Every entry is removed. This cannot be undone.</p>
        </Modal>
      )}
    </>
  );
}
