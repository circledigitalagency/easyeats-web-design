/**
 * Admin support fallback queue (FR-731 / FR-703 / FR-761).
 *
 * Lists all durably accepted public enquiries with their operational state and
 * lets an administrator assign an owner, transition the workflow and add notes.
 * Available regardless of Jira availability (reads persisted state), and the
 * underlying endpoints are restricted to ADMINISTRATOR server-side.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../../lib/api";

const STATUS_LABELS = {
  NEW: "Open",
  OPEN: "Open",
  IN_PROGRESS: "In progress",
  WAITING_ON_REQUESTER: "Waiting on requester",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
};

// Allowed transition targets per current state (mirrors backend Section 7.2).
const ALLOWED_TARGETS = {
  NEW: ["IN_PROGRESS"],
  OPEN: ["IN_PROGRESS"],
  IN_PROGRESS: ["WAITING_ON_REQUESTER", "RESOLVED"],
  WAITING_ON_REQUESTER: ["IN_PROGRESS", "RESOLVED"],
  RESOLVED: ["CLOSED", "IN_PROGRESS"],
  CLOSED: ["IN_PROGRESS"],
};

const STATUS_STYLES = {
  OPEN: "bg-slate-100 text-slate-700",
  NEW: "bg-slate-100 text-slate-700",
  IN_PROGRESS: "bg-sky-100 text-sky-800",
  WAITING_ON_REQUESTER: "bg-amber-100 text-amber-800",
  RESOLVED: "bg-emerald-100 text-emerald-700",
  CLOSED: "bg-emerald-500 text-white",
};

const formatAge = (seconds) => {
  if (seconds == null) return "—";
  const s = Number(seconds);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  return `${Math.floor(h / 24)}d`;
};

const EnquiryQueuePage = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState(false);

  // Per-selection form fields.
  const [ownerInput, setOwnerInput] = useState("");
  const [noteInput, setNoteInput] = useState("");
  const [reasonInput, setReasonInput] = useState("");

  const loadQueue = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const res = await api.get("/api/v1/enquiries/queue");
      setItems(Array.isArray(res.data) ? res.data : []);
    } catch {
      setError("We couldn't load the support queue. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const openDetail = (item) => {
    setSelected(item);
    setOwnerInput(item.owner || "");
    setNoteInput("");
    setReasonInput("");
    setActionError("");
  };

  const targets = useMemo(() => {
    if (!selected) return [];
    return ALLOWED_TARGETS[selected.status] || [];
  }, [selected]);

  const assignOwner = async () => {
    if (!selected || !ownerInput.trim()) return;
    setBusy(true);
    setActionError("");
    try {
      await api.post(`/api/v1/enquiries/${selected.id}/owner`, { owner: ownerInput.trim() });
      await loadQueue();
      setSelected((prev) => (prev ? { ...prev, owner: ownerInput.trim() } : prev));
    } catch (err) {
      setActionError(err?.response?.data?.message || "Could not assign owner.");
    } finally {
      setBusy(false);
    }
  };

  const addNote = async () => {
    if (!selected || !noteInput.trim()) return;
    setBusy(true);
    setActionError("");
    try {
      await api.post(`/api/v1/enquiries/${selected.id}/notes`, { note: noteInput.trim() });
      setNoteInput("");
    } catch (err) {
      setActionError(err?.response?.data?.message || "Could not add note.");
    } finally {
      setBusy(false);
    }
  };

  const replayJira = async () => {
    if (!selected) return;
    setBusy(true);
    setActionError("");
    try {
      const res = await api.post(`/api/v1/enquiries/${selected.id}/replay-jira`);
      await loadQueue();
      setSelected((prev) =>
        prev
          ? { ...prev, status: res.data?.status || prev.status, jiraIssueKey: res.data?.jiraIssueKey || prev.jiraIssueKey, jiraSynced: Boolean(res.data?.jiraIssueKey) }
          : prev
      );
    } catch (err) {
      setActionError(err?.response?.data?.message || "Could not replay Jira sync.");
    } finally {
      setBusy(false);
    }
  };

  const transition = async (targetStatus) => {
    if (!selected) return;
    setBusy(true);
    setActionError("");
    try {
      await api.post(`/api/v1/enquiries/${selected.id}/transition`, {
        targetStatus,
        owner: ownerInput.trim() || undefined,
        reason: reasonInput.trim() || undefined,
      });
      await loadQueue();
      setSelected((prev) => (prev ? { ...prev, status: targetStatus } : prev));
      setReasonInput("");
    } catch (err) {
      setActionError(err?.response?.data?.message || "Could not change status.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="min-h-screen bg-[#F4F7F6] px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-[1100px]">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-[26px] font-bold tracking-tight text-[#144F72]">
              Support queue
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Accepted enquiries. Available even during a Jira outage.
            </p>
          </div>
          <button
            type="button"
            onClick={loadQueue}
            className="h-10 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-[#245975] transition hover:bg-slate-50"
          >
            Refresh
          </button>
        </div>

        {error && (
          <div className="mt-5 rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">
            {error}
          </div>
        )}

        {loading ? (
          <p className="mt-10 text-center text-sm text-slate-500">Loading queue…</p>
        ) : items.length === 0 ? (
          <p className="mt-10 text-center text-sm text-slate-500">No accepted enquiries yet.</p>
        ) : (
          <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Subject</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Owner</th>
                  <th className="px-4 py-3">Age</th>
                  <th className="px-4 py-3">Jira</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="border-t border-slate-100">
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{item.trackingId}</td>
                    <td className="px-4 py-3 text-slate-800">
                      {item.subject}
                      {item.hasAttachment && (
                        <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">file</span>
                      )}
                      {item.hasFollowUpCandidate && (
                        <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] text-amber-700">follow-up</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[item.status] || STATUS_STYLES.OPEN}`}>
                        {STATUS_LABELS[item.status] || item.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{item.owner || "—"}</td>
                    <td className="px-4 py-3 text-slate-600">{formatAge(item.ageSeconds)}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {item.jiraSynced ? (
                        <span className="text-emerald-600">{item.jiraIssueKey}</span>
                      ) : (
                        <span className="text-amber-600">pending</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openDetail(item)}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-[#245975] hover:bg-slate-50"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Manage panel */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4" onClick={() => setSelected(null)}>
          <div className="w-full max-w-[520px] rounded-2xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#144F72]">{selected.subject}</h2>
                <p className="mt-1 font-mono text-xs text-slate-500">{selected.trackingId} · {selected.enquiryReference}</p>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[selected.status] || STATUS_STYLES.OPEN}`}>
                {STATUS_LABELS[selected.status] || selected.status}
              </span>
            </div>

            {actionError && (
              <div className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700" role="alert">
                {actionError}
              </div>
            )}

            {/* Owner */}
            <div className="mt-5">
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">Owner</label>
              <div className="flex gap-2">
                <input
                  value={ownerInput}
                  onChange={(e) => setOwnerInput(e.target.value)}
                  placeholder="Staff name"
                  className="h-10 flex-1 rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-[#164E70]"
                />
                <button type="button" onClick={assignOwner} disabled={busy || !ownerInput.trim()} className="h-10 rounded-lg bg-[#144F72] px-4 text-sm font-semibold text-white disabled:opacity-50">
                  Assign
                </button>
              </div>
            </div>

            {/* Transitions */}
            <div className="mt-5">
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">Change status</label>
              {targets.length === 0 ? (
                <p className="text-sm text-slate-500">No further transitions available.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {targets.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => transition(t)}
                      disabled={busy}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-[#245975] hover:bg-slate-50 disabled:opacity-50"
                    >
                      {STATUS_LABELS[t] || t}
                    </button>
                  ))}
                </div>
              )}
              {/* Reason — required to reopen a closed case. */}
              {selected.status === "CLOSED" && (
                <input
                  value={reasonInput}
                  onChange={(e) => setReasonInput(e.target.value)}
                  placeholder="Reason (required to reopen)"
                  className="mt-2 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-[#164E70]"
                />
              )}
            </div>

            {/* Jira reconcile / replay — shown when not yet synced. */}
            {!selected.jiraSynced && (
              <div className="mt-5">
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">Jira sync</label>
                <div className="flex items-center gap-3">
                  <span className="text-sm text-amber-700">
                    {selected.status === "JIRA_RECONCILE"
                      ? "Needs reconciliation (multiple matches)"
                      : "Not yet synced"}
                  </span>
                  <button
                    type="button"
                    onClick={replayJira}
                    disabled={busy}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-[#245975] hover:bg-slate-50 disabled:opacity-50"
                  >
                    Replay Jira sync
                  </button>
                </div>
              </div>
            )}

            {/* Notes */}
            <div className="mt-5">
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">Add note</label>
              <textarea
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                rows={3}
                placeholder="Record a response or next action"
                className="w-full resize-y rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#164E70]"
              />
              <div className="mt-2 flex justify-end">
                <button type="button" onClick={addNote} disabled={busy || !noteInput.trim()} className="rounded-lg bg-[#144F72] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
                  Add note
                </button>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button type="button" onClick={() => setSelected(null)} className="rounded-lg border border-slate-300 px-5 py-2 text-sm font-semibold text-[#245975] hover:bg-slate-50">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default EnquiryQueuePage;
