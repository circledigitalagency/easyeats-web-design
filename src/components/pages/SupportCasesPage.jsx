import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ChevronRight,
  Paperclip,
  Plus,
  Search,
  X,
} from "lucide-react";
import api from "../../lib/api";
import { authStorage } from "../../lib/authStorage";
import { useAuth } from "../context/AuthContext";

const BRAND = {
  navy: "#144F72",
  navyDark: "#103F5B",
  green: "#2FA85F",
  page: "#F4F7F6",
};

const STATUS_LABELS = {
  OPEN: "Open",
  IN_PROGRESS: "In Progress",
  WAITING_FOR_FRANCHISE: "Waiting for Franchise",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
};

const STATUS_STYLES = {
  OPEN: "border border-slate-200 bg-slate-100 text-slate-700",
  IN_PROGRESS: "border border-sky-200 bg-sky-100 text-sky-800",
  WAITING_FOR_FRANCHISE:
    "border border-amber-200 bg-amber-100 text-amber-800",
  RESOLVED: "border border-emerald-400 bg-white text-emerald-700",
  CLOSED: "border border-emerald-500 bg-emerald-500 text-white",
};

const STATUS_DOT_STYLES = {
  OPEN: "bg-slate-400",
  IN_PROGRESS: "bg-sky-600",
  WAITING_FOR_FRANCHISE: "bg-amber-500",
  RESOLVED: "bg-emerald-500",
  CLOSED: "bg-white",
};

const CATEGORIES = [
  { value: "POS_AND_SYSTEMS", label: "POS & Systems" },
  { value: "HARDWARE", label: "Hardware" },
  { value: "EQUIPMENT", label: "Equipment" },
  { value: "BILLING", label: "Billing" },
  { value: "OPERATIONS", label: "Operations" },
  { value: "ACCOUNTS", label: "Accounts" },
  { value: "OTHER", label: "Other" },
];

const SORT_OPTIONS = [
  { value: "RECENTLY_UPDATED", label: "Recently updated" },
  { value: "OLDEST_FIRST", label: "Oldest first" },
  { value: "NEWEST_FIRST", label: "Newest first" },
];

const cx = (...classes) => classes.filter(Boolean).join(" ");

const normalizeStatus = (status) =>
  String(status || "")
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, "_");

const formatDate = (value, withTime = false) => {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-ZA", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(withTime
      ? {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }
      : {}),
  }).format(date);
};

const getCategoryLabel = (value) =>
  CATEGORIES.find((category) => category.value === value)?.label ||
  value ||
  "Other";

const getInitials = (name = "User") =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

const caseTimestamp = (supportCase) =>
  new Date(
    supportCase.updatedAt ||
      supportCase.lastUpdatedAt ||
      supportCase.createdAt ||
      0
  ).getTime();

const StatusBadge = ({ status }) => (
  <span
    className={cx(
      "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
      STATUS_STYLES[status] || STATUS_STYLES.OPEN
    )}
  >
    <span
      className={cx(
        "h-1.5 w-1.5 rounded-full",
        STATUS_DOT_STYLES[status] || STATUS_DOT_STYLES.OPEN
      )}
    />
    {STATUS_LABELS[status] || status}
  </span>
);

const AttachmentPill = ({ attachment }) => (
  <a
    href={attachment.downloadUrl || attachment.url || "#"}
    target="_blank"
    rel="noreferrer"
    className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-[#245975] transition hover:border-[#144F72]"
  >
    <Paperclip className="h-3.5 w-3.5" />
    <span className="max-w-[260px] truncate">
      {attachment.fileName || attachment.name || "Attachment"}
    </span>
  </a>
);

const SupportCasesPage = () => {
  const { user } = useAuth();

  const [cases, setCases] = useState([]);
  const [franchises, setFranchises] = useState([]);
  const [selectedCase, setSelectedCase] = useState(null);
  const [messages, setMessages] = useState([]);

  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [view, setView] = useState("LIST");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("RECENTLY_UPDATED");
  const [replyText, setReplyText] = useState("");
  const [successReference, setSuccessReference] = useState("");

  const [newCase, setNewCase] = useState({
    subject: "",
    category: "POS_AND_SYSTEMS",
    description: "",
    franchiseId: "",
  });

  const [createFiles, setCreateFiles] = useState([]);
  const [replyFiles, setReplyFiles] = useState([]);

  const createFileInputRef = useRef(null);
  const replyFileInputRef = useRef(null);

  const role = (
    user?.role ||
    authStorage.get("role") ||
    ""
  ).toUpperCase();

  const isAdmin = role === "ADMINISTRATOR";

  const selectedFranchise = useMemo(
    () =>
      franchises.find(
        (franchise) => String(franchise.id) === String(newCase.franchiseId)
      ),
    [franchises, newCase.franchiseId]
  );

  const portalSubtitle = isAdmin
    ? "Franchise Support Portal"
    : `${
        selectedFranchise?.name ||
        user?.franchiseName ||
        cases[0]?.franchiseName ||
        "Your store"
      } · Franchise Support Portal`;

  useEffect(() => {
    loadCases();
    loadFranchises();
  }, []);

  const loadCases = async () => {
    try {
      setLoading(true);
      const response = await api.get("/api/v1/cases");
      setCases(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error("Failed to load cases:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadFranchises = async () => {
    try {
      const response = await api.get("/api/franchises");
      const list = Array.isArray(response.data) ? response.data : [];
      setFranchises(list);

      if (list.length > 0) {
        setNewCase((current) => ({
          ...current,
          franchiseId:
            current.franchiseId ||
            String(
              !isAdmin && user?.franchiseId
                ? user.franchiseId
                : list[0].id
            ),
        }));
      }
    } catch (error) {
      console.error("Failed to load franchises:", error);
    }
  };

  const loadCaseDetail = async (caseId) => {
    try {
      setDetailLoading(true);
      const response = await api.get(`/api/v1/cases/${caseId}`);
      setSelectedCase(response.data);
      setMessages(
        Array.isArray(response.data?.messages)
          ? response.data.messages
          : []
      );
      setView("DETAIL");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      console.error("Failed to load case details:", error);
      alert(error?.response?.data?.message || "Failed to load the case.");
    } finally {
      setDetailLoading(false);
    }
  };

  const uploadAttachments = async (caseId, files, messageId) => {
    if (!files.length) return;

    const formData = new FormData();
    files.forEach((file) => formData.append("files", file));

    if (messageId) {
      formData.append("messageId", String(messageId));
    }

    await api.post(`/api/v1/cases/${caseId}/attachments`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  };

  const handleCreateCase = async (event) => {
    event.preventDefault();

    if (
      !newCase.subject.trim() ||
      !newCase.category ||
      !newCase.description.trim() ||
      !newCase.franchiseId
    ) {
      return;
    }

    try {
      setSubmitting(true);

      const response = await api.post("/api/v1/cases", {
        subject: newCase.subject.trim(),
        category: newCase.category,
        description: newCase.description.trim(),
        franchiseId: Number(newCase.franchiseId),
        idempotencyKey: (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2) + Date.now().toString(36)),
      });

      const createdCase = response.data;
      const createdCaseId = createdCase?.id;
      const caseReference =
        createdCase?.caseReference ||
        createdCase?.reference ||
        "submitted";

      if (createdCaseId && createFiles.length > 0) {
        await uploadAttachments(createdCaseId, createFiles);
      }

      setSuccessReference(caseReference);
      setNewCase({
        subject: "",
        category: "POS_AND_SYSTEMS",
        description: "",
        franchiseId:
          franchises.length > 0 ? String(franchises[0].id) : "",
      });
      setCreateFiles([]);
      setView("LIST");
      await loadCases();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      alert(error?.response?.data?.message || "Failed to create case.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleReply = async () => {
    if (!selectedCase || !replyText.trim()) return;

    try {
      setSubmitting(true);

      const response = await api.post(
        `/api/v1/cases/${selectedCase.id}/messages`,
        { message: replyText.trim() }
      );

      if (replyFiles.length > 0) {
        await uploadAttachments(
          selectedCase.id,
          replyFiles,
          response.data?.id
        );
      }

      setReplyText("");
      setReplyFiles([]);
      await loadCaseDetail(selectedCase.id);
      await loadCases();
    } catch (error) {
      alert(error?.response?.data?.message || "Failed to send reply.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (status) => {
    if (!selectedCase) return;

    try {
      setSubmitting(true);
      await api.put(`/api/v1/cases/${selectedCase.id}/status`, {
        status,
      });
      await loadCaseDetail(selectedCase.id);
      await loadCases();
    } catch (error) {
      alert(error?.response?.data?.message || "Failed to update status.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDone = async () => {
    if (!selectedCase) return;

    try {
      setSubmitting(true);
      await api.post(`/api/v1/cases/${selectedCase.id}/confirm-done`);
      await loadCaseDetail(selectedCase.id);
      await loadCases();
    } catch (error) {
      alert(error?.response?.data?.message || "Failed to close the case.");
    } finally {
      setSubmitting(false);
    }
  };

  const visibleCases = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = cases.filter((supportCase) => {
      if (!query) return true;

      return (
        supportCase.subject?.toLowerCase().includes(query) ||
        supportCase.caseReference?.toLowerCase().includes(query) ||
        supportCase.franchiseName?.toLowerCase().includes(query)
      );
    });

    return [...filtered].sort((left, right) => {
      if (sortBy === "OLDEST_FIRST") {
        return caseTimestamp(left) - caseTimestamp(right);
      }

      if (sortBy === "NEWEST_FIRST") {
        return (
          new Date(right.createdAt || 0).getTime() -
          new Date(left.createdAt || 0).getTime()
        );
      }

      return caseTimestamp(right) - caseTimestamp(left);
    });
  }, [cases, searchQuery, sortBy]);

  const selectedStatus = normalizeStatus(selectedCase?.status);

  const isResolvedAwaitingConfirmation =
    selectedCase &&
    !isAdmin &&
    (selectedStatus === "RESOLVED" ||
      selectedStatus === "RESOLVED_PENDING_CONFIRMATION" ||
      selectedCase.awaitingConfirmation === true ||
      selectedCase.requiresConfirmation === true);

  const canReply =
    selectedCase &&
    selectedStatus !== "CLOSED";

  const openCreateView = () => {
    setSuccessReference("");
    setView("CREATE");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const backToCases = () => {
    setSelectedCase(null);
    setMessages([]);
    setReplyText("");
    setReplyFiles([]);
    setView("LIST");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (view === "CREATE") {
    return (
      <section
        className="min-h-screen px-4 py-8 sm:px-8 lg:px-12"
        style={{ backgroundColor: BRAND.page }}
      >
        <div className="mx-auto max-w-[820px]">
          <button
            type="button"
            onClick={backToCases}
            className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-[#245975] hover:text-[#103F5B]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to My Cases
          </button>

          <div className="rounded-2xl border border-slate-200 bg-white px-7 py-7 shadow-sm sm:px-8">
            <h1 className="text-[28px] font-bold tracking-tight text-[#164E70]">
              Create a New Case
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Tell us what&apos;s happening — our support team typically
              responds within one business day.
            </p>

            <form
              onSubmit={handleCreateCase}
              className="mt-8 space-y-5"
            >
              <div>
                <label className="mb-2 block text-sm font-semibold text-[#245975]">
                  Subject <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={newCase.subject}
                  onChange={(event) =>
                    setNewCase((current) => ({
                      ...current,
                      subject: event.target.value,
                    }))
                  }
                  placeholder="e.g. POS terminal not syncing"
                  className="h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#164E70] focus:ring-2 focus:ring-[#164E70]/10"
                  required
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-[#245975]">
                  Category
                </label>
                <select
                  value={newCase.category}
                  onChange={(event) =>
                    setNewCase((current) => ({
                      ...current,
                      category: event.target.value,
                    }))
                  }
                  className="h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-sm text-slate-800 outline-none transition focus:border-[#164E70] focus:ring-2 focus:ring-[#164E70]/10"
                  required
                >
                  {CATEGORIES.map((category) => (
                    <option key={category.value} value={category.value}>
                      {category.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-[#245975]">
                  Store
                </label>
                <select
                  value={newCase.franchiseId}
                  onChange={(event) =>
                    setNewCase((current) => ({
                      ...current,
                      franchiseId: event.target.value,
                    }))
                  }
                  disabled={!isAdmin && franchises.length === 1}
                  className="h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-sm text-slate-800 outline-none transition disabled:cursor-not-allowed disabled:bg-slate-50 focus:border-[#164E70] focus:ring-2 focus:ring-[#164E70]/10"
                  required
                >
                  <option value="">Select a store</option>
                  {franchises.map((franchise) => (
                    <option
                      key={franchise.id}
                      value={String(franchise.id)}
                    >
                      {franchise.name}
                      {franchise.storeNumber
                        ? ` — Store #${franchise.storeNumber}`
                        : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-[#245975]">
                  Description <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={6}
                  value={newCase.description}
                  onChange={(event) =>
                    setNewCase((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  placeholder="Describe the issue, when it started, and any troubleshooting you've already tried..."
                  className="w-full resize-y rounded-xl border border-slate-300 bg-white px-4 py-4 text-sm leading-6 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#164E70] focus:ring-2 focus:ring-[#164E70]/10"
                  required
                />
              </div>

              <div>
                <input
                  ref={createFileInputRef}
                  type="file"
                  multiple
                  className="hidden"
                  onChange={(event) =>
                    setCreateFiles(Array.from(event.target.files || []))
                  }
                />

                <button
                  type="button"
                  onClick={() => createFileInputRef.current?.click()}
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-[#245975] shadow-sm transition hover:border-[#164E70] hover:bg-slate-50"
                >
                  <Paperclip className="h-4 w-4" />
                  Upload attachment
                </button>

                {createFiles.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {createFiles.map((file) => (
                      <span
                        key={`${file.name}-${file.size}`}
                        className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600"
                      >
                        {file.name}
                      </span>
                    ))}
                  </div>
                )}

                <p className="mt-3 text-xs text-slate-500">
                  Please avoid sharing passwords or sensitive account details.
                </p>
              </div>

              <div className="flex justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={backToCases}
                  className="h-12 rounded-xl border border-slate-300 bg-white px-6 text-sm font-semibold text-[#245975] transition hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-12 rounded-xl bg-[#144F72] px-7 text-sm font-semibold text-white shadow-sm transition hover:bg-[#103F5B] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? "Submitting..." : "Submit Case"}
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>
    );
  }

  if (view === "DETAIL") {
    if (detailLoading || !selectedCase) {
      return (
        <div
          className="min-h-screen px-6 py-16 text-center text-sm text-slate-500"
          style={{ backgroundColor: BRAND.page }}
        >
          Loading case...
        </div>
      );
    }

    const originalAttachments =
      selectedCase.attachments ||
      selectedCase.originalAttachments ||
      [];

    return (
      <section
        className="min-h-screen px-4 py-8 sm:px-8 lg:px-12"
        style={{ backgroundColor: BRAND.page }}
      >
        <div className="mx-auto max-w-[820px]">
          <button
            type="button"
            onClick={backToCases}
            className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-[#245975] hover:text-[#103F5B]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to My Cases
          </button>

          <header className="rounded-2xl border border-slate-200 bg-white px-7 py-6 shadow-sm">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="text-[27px] font-bold leading-tight tracking-tight text-[#164E70]">
                    {selectedCase.subject}
                  </h1>
                  <StatusBadge status={selectedStatus} />
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-slate-500">
                  <span className="rounded-md bg-slate-100 px-2 py-1 font-mono text-xs text-slate-600">
                    {selectedCase.caseReference}
                  </span>
                  <span>·</span>
                  <span>{selectedCase.franchiseName}</span>
                </div>
              </div>

              <div className="shrink-0 text-right">
                {isResolvedAwaitingConfirmation && (
                  <>
                    <button
                      type="button"
                      onClick={handleConfirmDone}
                      disabled={submitting}
                      className="h-11 rounded-xl bg-[#144F72] px-6 text-sm font-semibold text-white transition hover:bg-[#103F5B] disabled:opacity-60"
                    >
                      Mark as Done
                    </button>
                    <p className="mt-2 text-xs text-slate-500">
                      You have{" "}
                      {selectedCase.confirmationDaysRemaining ?? 5} days left
                      to confirm
                    </p>
                  </>
                )}

                {selectedStatus === "CLOSED" && (
                  <>
                    <button
                      type="button"
                      disabled
                      className="h-11 cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-6 text-sm font-semibold text-slate-400"
                    >
                      Case Closed
                    </button>
                    <p className="mt-2 text-xs text-slate-500">
                      Thanks for confirming — this case is now closed.
                    </p>
                  </>
                )}
              </div>
            </div>
          </header>

          <div className="mt-8">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
              Original Request
            </h2>

            <article className="rounded-2xl border border-slate-200 bg-white px-7 py-7 shadow-sm">
              <div className="flex items-start justify-between gap-5">
                <div className="flex min-w-0 items-center gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#1C5F88] text-sm font-semibold text-white">
                    {getInitials(
                      selectedCase.requesterName ||
                        selectedCase.createdByName ||
                        user?.name
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="font-semibold text-[#245975]">
                      {selectedCase.requesterName ||
                        selectedCase.createdByName ||
                        user?.name ||
                        "Franchise User"}
                    </p>
                    <p className="text-xs text-slate-500">
                      {selectedCase.requesterRoleLabel ||
                        selectedCase.createdByRoleLabel ||
                        "Franchise Owner"}
                    </p>
                  </div>
                </div>

                <time className="shrink-0 text-xs text-slate-500">
                  {formatDate(selectedCase.createdAt, true)}
                </time>
              </div>

              <p className="mt-6 whitespace-pre-wrap text-[15px] leading-7 text-slate-800">
                {selectedCase.description}
              </p>

              {originalAttachments.length > 0 && (
                <div className="mt-5 flex flex-wrap gap-2">
                  {originalAttachments.map((attachment) => (
                    <AttachmentPill
                      key={
                        attachment.id ||
                        attachment.fileName ||
                        attachment.name
                      }
                      attachment={attachment}
                    />
                  ))}
                </div>
              )}
            </article>
          </div>

          <div className="mt-8">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
              Conversation
            </h2>

            <div className="space-y-5">
              {messages.map((message) => {
                if (message.authorType === "SYSTEM") {
                  return (
                    <div
                      key={message.id}
                      className="flex items-center gap-4 text-xs text-slate-500"
                    >
                      <div className="h-px flex-1 bg-slate-200" />
                      <span className="text-center">
                        {message.message}
                      </span>
                      <div className="h-px flex-1 bg-slate-200" />
                    </div>
                  );
                }

                const isSupport =
                  message.authorType === "ADMIN" ||
                  message.authorType === "SUPPORT";

                return (
                  <article
                    key={message.id}
                    className={cx(
                      "rounded-2xl border px-7 py-7 shadow-sm",
                      isSupport
                        ? "border-sky-100 bg-[#F3FAFD]"
                        : "border-slate-200 bg-white"
                    )}
                  >
                    <div className="flex items-start justify-between gap-5">
                      <div className="flex min-w-0 items-center gap-4">
                        <div
                          className={cx(
                            "flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white",
                            isSupport
                              ? "bg-slate-700"
                              : "bg-[#1C5F88]"
                          )}
                          aria-label={`${message.authorName || "User"} avatar`}
                        >
                          {getInitials(message.authorName)}
                        </div>

                        <div>
                          <p className="font-semibold text-[#245975]">
                            {message.authorName}
                          </p>
                          <p className="text-xs text-slate-500">
                            {message.authorRoleLabel ||
                              (isSupport
                                ? "Support Specialist"
                                : "Franchise Owner")}
                          </p>
                        </div>
                      </div>

                      <time className="shrink-0 text-xs text-slate-500">
                        {formatDate(message.createdAt, true)}
                      </time>
                    </div>

                    <p className="mt-6 whitespace-pre-wrap text-[15px] leading-7 text-slate-800">
                      {message.message}
                    </p>

                    {Array.isArray(message.attachments) &&
                      message.attachments.length > 0 && (
                        <div className="mt-5 flex flex-wrap gap-2">
                          {message.attachments.map((attachment) => (
                            <AttachmentPill
                              key={
                                attachment.id ||
                                attachment.fileName ||
                                attachment.name
                              }
                              attachment={attachment}
                            />
                          ))}
                        </div>
                      )}
                  </article>
                );
              })}

              {selectedCase.resolvedAt && (
                <div className="flex items-center gap-4 text-xs text-slate-500">
                  <div className="h-px flex-1 bg-slate-200" />
                  <span className="text-center">
                    Case marked as Resolved on{" "}
                    {formatDate(selectedCase.resolvedAt)} by{" "}
                    {selectedCase.resolvedByName || "Support"}
                  </span>
                  <div className="h-px flex-1 bg-slate-200" />
                </div>
              )}
            </div>
          </div>

          {isAdmin && selectedStatus !== "CLOSED" && (
            <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Change status
              </p>
              <div className="flex flex-wrap gap-2">
                {Object.entries(STATUS_LABELS).map(([status, label]) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => handleStatusChange(status)}
                    disabled={
                      submitting || selectedStatus === status
                    }
                    className={cx(
                      "rounded-lg px-3 py-2 text-xs font-semibold transition",
                      selectedStatus === status
                        ? "cursor-not-allowed bg-slate-200 text-slate-400"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {canReply && (
            <div className="mt-6 rounded-2xl border border-slate-200 bg-white px-7 py-6 shadow-sm">
              <textarea
                rows={5}
                value={replyText}
                onChange={(event) => setReplyText(event.target.value)}
                placeholder="Type your reply..."
                className="w-full resize-y rounded-xl border border-slate-300 px-4 py-4 text-sm leading-6 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#164E70] focus:ring-2 focus:ring-[#164E70]/10"
              />

              <p className="mt-3 text-xs text-slate-500">
                Please avoid sharing passwords or sensitive account details.
              </p>

              <input
                ref={replyFileInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={(event) =>
                  setReplyFiles(Array.from(event.target.files || []))
                }
              />

              <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <button
                    type="button"
                    onClick={() => replyFileInputRef.current?.click()}
                    className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-[#245975] transition hover:border-[#164E70] hover:bg-slate-50"
                  >
                    <Paperclip className="h-4 w-4" />
                    Upload attachment
                  </button>

                  {replyFiles.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {replyFiles.map((file) => (
                        <span
                          key={`${file.name}-${file.size}`}
                          className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600"
                        >
                          {file.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleReply}
                  disabled={submitting || !replyText.trim()}
                  className="h-11 rounded-xl bg-[#144F72] px-7 text-sm font-semibold text-white transition hover:bg-[#103F5B] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? "Sending..." : "Reply"}
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    );
  }

  return (
    <section
      className="min-h-screen px-4 py-8 sm:px-8 lg:px-12"
      style={{ backgroundColor: BRAND.page }}
    >
      <div className="mx-auto max-w-[840px]">
        <header className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-[28px] font-bold tracking-tight text-[#164E70]">
              {isAdmin ? "All Support Cases" : "My Cases"}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {portalSubtitle}
            </p>
          </div>

          {!isAdmin && (
            <button
              type="button"
              onClick={openCreateView}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#144F72] px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-[#103F5B]"
            >
              <Plus className="h-4 w-4" />
              New Case
            </button>
          )}
        </header>

        {successReference && (
          <div className="mt-7 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm font-semibold text-emerald-700">
            <span>
              Case {successReference} submitted — our support team will be in
              touch shortly.
            </span>
            <button
              type="button"
              onClick={() => setSuccessReference("")}
              className="rounded-md p-1 hover:bg-emerald-100"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search by case title or reference..."
              className="h-12 w-full rounded-xl border border-slate-300 bg-white pl-11 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#164E70] focus:ring-2 focus:ring-[#164E70]/10"
            />
          </div>

          <div className="flex items-center gap-3">
            <label
              htmlFor="support-sort"
              className="text-sm text-slate-500"
            >
              Sort by
            </label>
            <select
              id="support-sort"
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value)}
              className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none focus:border-[#164E70]"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-5 space-y-3">
          {loading ? (
            <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center text-sm text-slate-500">
              Loading cases...
            </div>
          ) : visibleCases.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center text-sm text-slate-500">
              No cases found.
            </div>
          ) : (
            visibleCases.map((supportCase) => {
              const lastMessage =
                supportCase.lastMessage ||
                supportCase.latestMessage ||
                supportCase.messagePreview;

              const lastAuthor =
                supportCase.lastMessageAuthorName ||
                supportCase.latestMessageAuthorName;

              const unread =
                supportCase.unread === true ||
                supportCase.hasUnreadMessages === true;

              return (
                <button
                  key={supportCase.id}
                  type="button"
                  onClick={() => loadCaseDetail(supportCase.id)}
                  className={cx(
                    "group relative w-full rounded-2xl border bg-white px-6 py-5 text-left shadow-sm transition hover:-translate-y-px hover:border-[#164E70]/40 hover:shadow-md",
                    unread
                      ? "border-[#164E70] border-l-[3px]"
                      : "border-slate-200"
                  )}
                >
                  <div className="flex items-start gap-4">
                    {unread && (
                      <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#175B83]" />
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="min-w-0 truncate text-[15px] font-bold text-[#245975]">
                          {supportCase.subject}
                        </h3>

                        <StatusBadge status={supportCase.status} />

                        {supportCase.category && (
                          <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                            {getCategoryLabel(supportCase.category)}
                          </span>
                        )}
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="rounded-md bg-slate-100 px-2 py-1 font-mono text-slate-600">
                          {supportCase.caseReference}
                        </span>
                        <span>·</span>
                        <span>{supportCase.franchiseName}</span>
                      </div>

                      {lastMessage && (
                        <p className="mt-3 truncate text-sm text-slate-500">
                          {lastAuthor && (
                            <strong className="font-semibold text-slate-700">
                              {lastAuthor}
                              {supportCase.lastMessageAuthorType ===
                                "ADMIN" && " (Support)"}
                              :{" "}
                            </strong>
                          )}
                          {lastMessage}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-5">
                      <span className="hidden text-xs text-slate-500 sm:inline">
                        Updated{" "}
                        {formatDate(
                          supportCase.updatedAt ||
                            supportCase.lastUpdatedAt ||
                            supportCase.createdAt
                        )}
                      </span>

                      <ChevronRight className="h-5 w-5 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[#164E70]" />
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
};

export default SupportCasesPage;

