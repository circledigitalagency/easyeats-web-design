import React, { useEffect, useState } from "react";
import {
  ChevronDown,
  Download,
  X,
} from "lucide-react";
import api from "../../../lib/api";

const formatZAR = (value) => {
  const num = Number(value || 0);

  return `R${num.toLocaleString("en-ZA", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

const StatCard = ({ title, value, dark = false }) => (
  <div
    className={`rounded-2xl border px-5 py-6 ${
      dark
        ? "border-[#10182e] bg-[#10182e] text-white"
        : "border-slate-200 bg-white text-[#08162f]"
    }`}
  >
    <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400">
      {title}
    </p>

    <h3 className="mt-2 font-mono text-[24px] font-bold">
      {value}
    </h3>
  </div>
);

const StatusBadge = ({ status }) => {
  const pending =
    String(status || "").toUpperCase() === "PENDING";

  return (
    <span
      className={`inline-flex rounded-full border px-3 py-1 text-[11px] font-medium ${
        pending
          ? "border-amber-300 bg-amber-50 text-amber-700"
          : "border-emerald-200 bg-emerald-50 text-emerald-700"
      }`}
    >
      {pending ? "Pending" : "Completed"}
    </span>
  );
};

const InvoiceModal = ({ invoice, onClose }) => {
  if (!invoice) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4">
      <div className="w-full max-w-xl rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <p className="text-xs text-slate-400">
              Invoice
            </p>

            <h2 className="font-mono font-bold">
              {invoice.invoiceNumber}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6">
          <div className="grid grid-cols-2 gap-5 rounded-xl bg-slate-50 p-5">
            <div>
              <p className="text-xs text-slate-400">
                Invoice Number
              </p>
              <p className="mt-1 text-sm font-semibold">
                {invoice.invoiceNumber}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-400">
                Issue Date
              </p>
              <p className="mt-1 text-sm font-semibold">
                {invoice.issueDate}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-400">
                Period
              </p>
              <p className="mt-1 text-sm font-semibold">
                {invoice.period}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-400">
                Status
              </p>
              <div className="mt-1">
                <StatusBadge status={invoice.status} />
              </div>
            </div>
          </div>

          <div className="ml-auto mt-6 max-w-sm space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">
                Net Amount
              </span>
              <strong>
                {formatZAR(invoice.netAmount)}
              </strong>
            </div>

            <div className="flex justify-between text-sm">
              <span className="text-slate-500">
                VAT (15%)
              </span>
              <strong>
                {formatZAR(invoice.vatAmount)}
              </strong>
            </div>

            <div className="flex justify-between border-t border-slate-200 pt-3">
              <strong>Total Payable</strong>
              <strong>
                {formatZAR(invoice.totalPayable)}
              </strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const InvoicesPage = () => {
  const [franchiseId, setFranchiseId] = useState("");
  const [data, setData] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [timeFilter, setTimeFilter] = useState("All Time");

  const [reportPeriodType, setReportPeriodType] =
    useState("settlement");

  const [reportFormat, setReportFormat] = useState("PDF");

  const [selectedInvoice, setSelectedInvoice] =
    useState(null);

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
          "[Invoices] Failed to load franchise",
          err
        );

        setLoading(false);
        setError("We couldn't identify your franchise.");
      }
    };

    loadFranchise();
  }, []);

  useEffect(() => {
    if (!franchiseId) return;

    const loadInvoices = async () => {
      setLoading(true);
      setError("");

      try {
        const res = await api.get(
          `/api/payments/invoices?franchiseId=${franchiseId}`
        );

        setData(res.data);
      } catch (err) {
        console.error(
          "[Invoices] Failed to load invoices",
          err
        );

        setError(
          err?.response?.data?.message ||
            "We couldn't load your invoices."
        );

        setData(null);
      } finally {
        setLoading(false);
      }
    };

    loadInvoices();
  }, [franchiseId]);

  const invoices = data?.invoices || [];
  const summary = data?.summary || {};

  const handleExport = () => {
    alert(
      `${reportFormat} report export will be connected once the report endpoint is available.`
    );
  };

  return (
    <div className="min-h-screen bg-[#f7f8fa] text-[#07152f]">
      {/* Header */}
      <div className="border-b border-slate-200 bg-white px-8 py-5">
        <div className="flex items-center gap-2 text-sm">
          <span className="text-slate-400">Payments</span>
          <span className="text-slate-300">›</span>
          <span className="font-medium">Invoices</span>
        </div>

        <h1 className="mt-1 text-[21px] font-bold">
          Invoices
        </h1>
      </div>

      <div className="p-8">
        {/* Summary */}
        <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          <StatCard
            title="Outstanding"
            value={formatZAR(summary.outstanding)}
          />

          <StatCard
            title="Total Paid YTD"
            value={formatZAR(summary.totalPaidYtd)}
          />

          <StatCard
            title="Total VAT Charged"
            value={formatZAR(summary.totalVatCharged)}
            dark
          />
        </div>

        {/* History */}
        <div className="mb-5 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <h2 className="font-semibold">
              Invoice History
            </h2>

            <div className="relative">
              <select
                value={timeFilter}
                onChange={(e) =>
                  setTimeFilter(e.target.value)
                }
                className="h-10 appearance-none rounded-xl border border-slate-200 bg-white py-2 pl-4 pr-10 text-sm outline-none"
              >
                <option>All Time</option>
                <option>This Month</option>
                <option>This Quarter</option>
                <option>This Year</option>
              </select>

              <ChevronDown
                size={14}
                className="pointer-events-none absolute right-3 top-[13px] text-slate-400"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px]">
              <thead className="bg-[#fafbfc]">
                <tr>
                  {[
                    "Invoice Number",
                    "Period",
                    "Issue Date",
                    "Net Amount",
                    "VAT (15%)",
                    "Total Payable",
                    "Status",
                    "Actions",
                  ].map((heading) => (
                    <th
                      key={heading}
                      className="px-6 py-3 text-left text-[11px] font-bold uppercase tracking-[0.08em] text-slate-400"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {loading && (
                  <tr>
                    <td
                      colSpan="8"
                      className="px-6 py-12 text-center text-sm text-slate-500"
                    >
                      Loading invoices…
                    </td>
                  </tr>
                )}

                {!loading && error && (
                  <tr>
                    <td
                      colSpan="8"
                      className="px-6 py-12 text-center text-red-500"
                    >
                      {error}
                    </td>
                  </tr>
                )}

                {!loading &&
                  !error &&
                  invoices.map((invoice) => (
                    <tr
                      key={invoice.id}
                      className="border-t border-slate-100"
                    >
                      <td className="px-6 py-4 font-mono text-xs font-bold">
                        {invoice.invoiceNumber}
                      </td>

                      <td className="px-6 py-4 text-sm text-slate-500">
                        {invoice.period}
                      </td>

                      <td className="px-6 py-4 text-sm text-slate-500">
                        {invoice.issueDate}
                      </td>

                      <td className="px-6 py-4 text-sm font-semibold">
                        {formatZAR(invoice.netAmount)}
                      </td>

                      <td className="px-6 py-4 text-sm text-slate-400">
                        {formatZAR(invoice.vatAmount)}
                      </td>

                      <td className="px-6 py-4 text-sm font-bold">
                        {formatZAR(
                          invoice.totalPayable
                        )}
                      </td>

                      <td className="px-6 py-4">
                        <StatusBadge
                          status={invoice.status}
                        />
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex gap-4">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedInvoice(invoice)
                            }
                            className="text-sm font-semibold"
                          >
                            View
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              alert(
                                "Invoice PDF endpoint coming soon."
                              )
                            }
                            className="text-sm font-semibold text-emerald-600"
                          >
                            PDF
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                {!loading &&
                  !error &&
                  invoices.length === 0 && (
                    <tr>
                      <td
                        colSpan="8"
                        className="px-6 py-12 text-center text-sm text-slate-500"
                      >
                        No invoices have been issued yet.
                      </td>
                    </tr>
                  )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Export */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="font-semibold">
            Export Reports
          </h2>

          <div className="mt-5 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="flex gap-7">
                <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
                  <input
                    type="radio"
                    name="periodType"
                    checked={
                      reportPeriodType === "settlement"
                    }
                    onChange={() =>
                      setReportPeriodType("settlement")
                    }
                    className="accent-emerald-500"
                  />
                  Settlement Period
                </label>

                <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
                  <input
                    type="radio"
                    name="periodType"
                    checked={
                      reportPeriodType === "custom"
                    }
                    onChange={() =>
                      setReportPeriodType("custom")
                    }
                    className="accent-emerald-500"
                  />
                  Custom Period
                </label>
              </div>

              <div className="mt-4 flex flex-wrap gap-3">
                {reportPeriodType === "settlement" ? (
                  <select className="h-10 rounded-xl border border-slate-200 bg-white px-4 text-sm">
                    <option>18 – 24 Aug 2026</option>
                    <option>11 – 17 Aug 2026</option>
                    <option>04 – 10 Aug 2026</option>
                  </select>
                ) : (
                  <>
                    <input
                      type="date"
                      className="h-10 rounded-xl border border-slate-200 px-3 text-sm"
                    />
                    <input
                      type="date"
                      className="h-10 rounded-xl border border-slate-200 px-3 text-sm"
                    />
                  </>
                )}

                {["PDF", "CSV", "EXCEL"].map(
                  (format) => (
                    <button
                      key={format}
                      type="button"
                      onClick={() =>
                        setReportFormat(format)
                      }
                      className={`h-10 rounded-xl border px-5 text-xs font-bold tracking-wide ${
                        reportFormat === format
                          ? "border-[#10182e] bg-[#10182e] text-white"
                          : "border-slate-200 bg-white text-slate-500"
                      }`}
                    >
                      {format}
                    </button>
                  )
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={handleExport}
              className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#10182e] px-6 text-sm font-semibold text-white"
            >
              <Download size={15} />
              Download / Export Report
            </button>
          </div>
        </div>
      </div>

      <InvoiceModal
        invoice={selectedInvoice}
        onClose={() => setSelectedInvoice(null)}
      />
    </div>
  );
};

export default InvoicesPage;