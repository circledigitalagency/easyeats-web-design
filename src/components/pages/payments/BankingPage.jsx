import React, { useEffect, useMemo, useState } from "react";
import {
  Building2,
  CheckCircle2,
  CircleAlert,
  Info,
  ShieldCheck,
  X,
} from "lucide-react";
import api from "../../../lib/api";

const formatZAR = (value) => {
  if (value == null) return "—";

  const num = Number(value);

  return `R${num.toLocaleString("en-ZA", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

const friendlyCycle = (cycle) => {
  if (!cycle) return "";

  return (
    cycle.charAt(0) +
    cycle.slice(1).toLowerCase()
  );
};

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString("en-ZA", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const CYCLES = {
  DAILY: {
    title: "Daily",
    description: "Payouts every business day",
    rate: "1.5%",
    processingWindow: "T+1 (next business day)",
    settlementFrequency:
      "Every business day, 23:59 SAST",
    minimumPayout: "R100,00",
  },

  WEEKLY: {
    title: "Weekly",
    description:
      "Payouts every Wednesday at 23:59 SAST",
    rate: "1.5%",
    processingWindow: "7-day rolling",
    settlementFrequency:
      "Every Wednesday at 23:59 SAST",
    minimumPayout: "No minimum",
  },

  MONTHLY: {
    title: "Monthly",
    description:
      "Payouts on the last day of the month",
    rate: "1.5%",
    processingWindow: "Calendar month",
    settlementFrequency:
      "Last calendar day of each month",
    minimumPayout: "No minimum",
  },
};

const BankingPage = () => {
  const [franchiseId, setFranchiseId] = useState("");
  const [banking, setBanking] = useState(null);

  const [selectedCycle, setSelectedCycle] =
    useState("WEEKLY");

  const [confirmOpen, setConfirmOpen] =
    useState(false);

  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const loadFranchise = async () => {
      try {
        const res = await api.get("/api/franchises");

        const list = Array.isArray(res.data)
          ? res.data
          : res.data?.content || [];

        if (list.length > 0) {
          setFranchiseId(list[0].id);
        } else {
          setLoading(false);
          setError("No franchise is linked to this account.");
        }
      } catch (err) {
        console.error(
          "[Banking] Failed to load franchise",
          err
        );

        setLoading(false);
        setError("We couldn't identify your franchise.");
      }
    };

    loadFranchise();
  }, []);

  const loadBanking = async (id) => {
    if (!id) return;

    setLoading(true);
    setError("");

    try {
      const res = await api.get(
        `/api/payments/banking?franchiseId=${id}`
      );

      setBanking(res.data);

      setSelectedCycle(
        res.data?.cycle?.activeCycle || "WEEKLY"
      );
    } catch (err) {
      console.error(
        "[Banking] Failed to load banking",
        err
      );

      setError(
        err?.response?.data?.message ||
          "We couldn't load your banking details."
      );

      setBanking(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (franchiseId) {
      loadBanking(franchiseId);
    }
  }, [franchiseId]);

  const bank = banking?.bankAccount || {};
  const cycle = banking?.cycle || {};

  const activeCycle =
    cycle.activeCycle || "WEEKLY";

  const pendingCycle =
    cycle.pendingCycle || null;

  const hasPendingChange =
    Boolean(pendingCycle);

  const hasUnsavedChange =
    selectedCycle !== activeCycle;

  const selectedConfig =
    CYCLES[selectedCycle] || CYCLES.WEEKLY;

  const estimatedEffectiveDate = useMemo(() => {
    if (cycle.pendingEffectiveDate) {
      return formatDate(cycle.pendingEffectiveDate);
    }

    return "after the current settlement window";
  }, [cycle.pendingEffectiveDate]);

  const handleConfirmChange = async () => {
    setSaving(true);

    try {
      const res = await api.post(
        "/api/payments/cycle-change",
        {
          franchiseId,
          newCycle: selectedCycle,
        }
      );

      const result = res.data;

      setConfirmOpen(false);

      setToast({
        type: "success",
        title: "Schedule updated",
        message: `Effective ${formatDate(
          result.effectiveDate
        )}. Next payment ${formatDate(
          result.nextPaymentDate
        )}.`,
      });

      await loadBanking(franchiseId);

      setTimeout(() => {
        setToast(null);
      }, 7000);
    } catch (err) {
      setConfirmOpen(false);

      setToast({
        type: "error",
        title: "Schedule not updated",
        message:
          err?.response?.data?.message ||
          "We couldn't save your schedule change.",
      });

      setTimeout(() => {
        setToast(null);
      }, 7000);
    } finally {
      setSaving(false);
    }
  };

  if (loading && !banking) {
    return (
      <div className="min-h-screen bg-[#f7f8fa] p-8">
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Loading banking details…
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f8fa] text-[#07152f]">
      {/* Header */}
      <div className="border-b border-slate-200 bg-white px-8 py-5">
        <div className="flex items-center gap-2 text-sm">
          <span className="text-slate-400">
            Payments
          </span>
          <span className="text-slate-300">›</span>
          <span className="font-medium">
            Banking
          </span>
        </div>

        <h1 className="mt-1 text-[21px] font-bold">
          Banking
        </h1>
      </div>

      <div className="p-8">
        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Summary cards */}
        <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white px-5 py-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400">
              Primary Account
            </p>

            <h2 className="mt-2 font-mono text-[24px] font-bold">
              {bank.bankName
                ? `${bank.bankName} ${
                    bank.maskedAccountNumber || ""
                  }`
                : "—"}
            </h2>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white px-5 py-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400">
              Last Payout
            </p>

            <h2 className="mt-2 font-mono text-[24px] font-bold">
              {formatZAR(cycle.lastPayoutAmount)}
            </h2>

            {cycle.lastPayoutDate && (
              <p className="mt-1 text-xs text-slate-400">
                {formatDate(cycle.lastPayoutDate)}
              </p>
            )}
          </div>

          <div className="rounded-2xl bg-[#10182e] px-5 py-6 text-white">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400">
              Next Expected
            </p>

            <h2 className="mt-2 font-mono text-[24px] font-bold">
              {formatZAR(cycle.nextPayoutAmount)}
            </h2>

            <p className="mt-1 text-xs text-slate-400">
              {cycle.nextPayoutDate
                ? `Scheduled ${formatDate(
                    cycle.nextPayoutDate
                  )}`
                : "Not scheduled"}
            </p>
          </div>
        </div>

        {/* Verified bank */}
        <div className="mb-5 rounded-2xl border border-slate-200 bg-white p-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-semibold">
              Verified Bank Account
            </h2>

            {bank.verified && (
              <span className="flex items-center gap-1.5 text-sm font-semibold text-emerald-600">
                <CheckCircle2 size={16} />
                Verified
              </span>
            )}
          </div>

          {bank.bankName ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-100 bg-white text-emerald-600 shadow-sm">
                    <Building2 size={20} />
                  </div>

                  <div>
                    <h3 className="font-bold">
                      {bank.bankName}
                    </h3>

                    <p className="text-xs text-slate-400">
                      South Africa
                    </p>
                  </div>
                </div>

                <span className="rounded-full bg-emerald-500 px-4 py-1 text-[10px] font-bold tracking-[0.1em] text-white">
                  PRIMARY
                </span>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <BankValue
                  label="Account Number"
                  value={bank.maskedAccountNumber}
                />

                <BankValue
                  label="Branch Code"
                  value={bank.branchCode}
                />

                <BankValue
                  label="Account Type"
                  value={bank.accountType}
                />

                <BankValue
                  label="Bank Code"
                  value={bank.bankCode || "—"}
                />
              </div>

              <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
                <ShieldCheck
                  size={15}
                  className="text-emerald-600"
                />

                Confirmed via micro-deposit verification
                {bank.verifiedDate
                  ? ` on ${formatDate(
                      bank.verifiedDate
                    )}`
                  : ""}
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              No bank account is currently configured.
            </p>
          )}
        </div>

        {/* Existing pending change */}
        {hasPendingChange && (
          <div className="mb-5 flex items-center gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 text-sm text-amber-800">
            <CircleAlert
              size={18}
              className="shrink-0 text-amber-500"
            />

            <p>
              <strong>
                A change to{" "}
                {friendlyCycle(pendingCycle)} is
                scheduled.
              </strong>{" "}
              Change effective from{" "}
              {formatDate(
                cycle.pendingEffectiveDate
              )}
              . Your payout schedule will update
              automatically on that date.
            </p>
          </div>
        )}

        {/* Cycle / Summary */}
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          {/* Left */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="font-semibold">
              Change Cycle Type
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              Select a cycle — the Fee & Timing
              summary updates live.
            </p>

            <div className="mt-5 space-y-3">
              {Object.entries(CYCLES).map(
                ([key, option]) => {
                  const selected =
                    selectedCycle === key;

                  const current =
                    activeCycle === key;

                  const pending =
                    pendingCycle === key;

                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={hasPendingChange}
                      onClick={() =>
                        setSelectedCycle(key)
                      }
                      className={`flex w-full items-center justify-between rounded-xl border px-4 py-4 text-left transition ${
                        selected
                          ? "border-emerald-400 bg-emerald-50"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      } ${
                        hasPendingChange
                          ? "cursor-not-allowed"
                          : ""
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className={`mt-1 flex h-4 w-4 items-center justify-center rounded-full border ${
                            selected
                              ? "border-emerald-500"
                              : "border-slate-300"
                          }`}
                        >
                          {selected && (
                            <span className="h-2 w-2 rounded-full bg-emerald-500" />
                          )}
                        </span>

                        <div>
                          <p className="text-sm font-semibold">
                            {option.title}
                          </p>

                          <p className="mt-1 text-xs text-slate-400">
                            {option.description}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`rounded-full px-3 py-1 text-[10px] font-semibold ${
                          current
                            ? "border border-emerald-200 bg-emerald-100 text-emerald-700"
                            : pending
                            ? "border border-amber-200 bg-amber-100 text-amber-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {current
                          ? "Current"
                          : pending
                          ? "Pending"
                          : option.title}
                      </span>
                    </button>
                  );
                }
              )}
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={
                  !hasUnsavedChange ||
                  hasPendingChange
                }
                onClick={() =>
                  setConfirmOpen(true)
                }
                className="h-11 rounded-xl bg-[#10182e] text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
              >
                Save Change
              </button>

              <button
                type="button"
                onClick={() =>
                  setSelectedCycle(activeCycle)
                }
                className="h-11 rounded-xl border border-slate-200 bg-white text-sm font-semibold"
              >
                Cancel
              </button>
            </div>
          </div>

          {/* Right */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">
                Fee & Timing Summary
              </h2>

              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                {selectedConfig.title}
              </span>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <SummaryValue
                label="Settlement Rate"
                value={selectedConfig.rate}
              />

              <SummaryValue
                label="Processing Window"
                value={
                  selectedConfig.processingWindow
                }
              />

              <SummaryValue
                label="Settlement Frequency"
                value={
                  selectedConfig.settlementFrequency
                }
              />

              <SummaryValue
                label="Minimum Payout"
                value={
                  selectedConfig.minimumPayout
                }
              />
            </div>

            <div className="mt-4 flex gap-3 rounded-xl bg-slate-50 px-4 py-4 text-xs text-slate-500">
              <Info
                size={16}
                className="shrink-0 text-slate-400"
              />

              <p>
                <strong className="text-slate-600">
                  Schedule notifications:
                </strong>{" "}
                You will receive an email confirmation
                whenever your payment cycle changes or a
                payout is processed.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation modal */}
      {confirmOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-[460px] rounded-2xl bg-white p-7 shadow-2xl">
            <div className="flex justify-between">
              <div>
                <h3 className="text-lg font-bold">
                  Confirm schedule change
                </h3>

                <p className="mt-3 text-sm leading-5 text-slate-500">
                  Change your payment cycle to{" "}
                  <strong className="text-slate-800">
                    {friendlyCycle(selectedCycle)}
                  </strong>
                  ? Takes effect{" "}
                  {estimatedEffectiveDate}.
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  setConfirmOpen(false)
                }
                className="self-start p-1 text-slate-400"
              >
                <X size={17} />
              </button>
            </div>

            <div className="mt-5 space-y-4 rounded-xl bg-slate-50 p-4 text-sm">
              <ModalRow
                label="Current"
                value={friendlyCycle(activeCycle)}
              />

              <ModalRow
                label="New"
                value={friendlyCycle(selectedCycle)}
              />

              <ModalRow
                label="Effective"
                value={estimatedEffectiveDate}
              />
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() =>
                  setConfirmOpen(false)
                }
                className="h-11 rounded-xl border border-slate-200 font-semibold text-slate-600"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={handleConfirmChange}
                className="h-11 rounded-xl bg-[#10182e] font-semibold text-white disabled:opacity-60"
              >
                {saving
                  ? "Saving…"
                  : "Confirm change"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-[120] w-[290px] rounded-xl px-4 py-4 text-white shadow-2xl ${
            toast.type === "success"
              ? "bg-[#10182e]"
              : "bg-red-700"
          }`}
        >
          <div className="flex items-start gap-3">
            {toast.type === "success" && (
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500">
                <CheckCircle2 size={16} />
              </div>
            )}

            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">
                {toast.title}
              </p>

              <p className="mt-1 text-xs leading-5 text-slate-300">
                {toast.message}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-slate-400"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const BankValue = ({ label, value }) => (
  <div className="rounded-xl bg-white/75 px-3 py-3">
    <p className="text-[10px] font-medium uppercase tracking-[0.1em] text-slate-400">
      {label}
    </p>

    <p className="mt-1 font-mono text-sm font-bold">
      {value || "—"}
    </p>
  </div>
);

const SummaryValue = ({ label, value }) => (
  <div className="min-h-[110px] rounded-xl bg-slate-50 p-4">
    <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400">
      {label}
    </p>

    <p className="mt-2 text-sm font-bold leading-5">
      {value}
    </p>
  </div>
);

const ModalRow = ({ label, value }) => (
  <div className="flex items-center justify-between">
    <span className="text-slate-400">
      {label}
    </span>

    <strong>{value}</strong>
  </div>
);

export default BankingPage;