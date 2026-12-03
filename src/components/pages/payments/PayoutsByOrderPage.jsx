import React, { useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search,
} from "lucide-react";
import api from "../../../lib/api";

const PAGE_SIZE = 4;

const formatZAR = (value) => {
  const num = Number(value || 0);

  return `R${num.toLocaleString("en-ZA", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

const formatDateTime = (iso) => {
  if (!iso) return "—";

  const date = new Date(iso);

  return date.toLocaleString("en-ZA", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const StatCard = ({ title, value, dark = false }) => (
  <div
    className={`rounded-2xl border px-5 py-6 ${
      dark
        ? "border-[#10182e] bg-[#10182e] text-white"
        : "border-slate-200 bg-white text-[#08162f]"
    }`}
  >
    <p
      className={`text-[11px] font-bold uppercase tracking-[0.12em] ${
        dark ? "text-slate-400" : "text-slate-400"
      }`}
    >
      {title}
    </p>

    <h3 className="mt-2 font-mono text-[24px] font-bold">
      {value}
    </h3>
  </div>
);

const StatusBadge = ({ status }) => {
  const normalized = String(status || "").toUpperCase();

  const refunded =
    normalized === "REFUNDED" ||
    normalized === "CANCELLED";

  return (
    <span
      className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${
        refunded
          ? "border-red-200 bg-red-50 text-red-600"
          : "border-emerald-200 bg-emerald-50 text-emerald-700"
      }`}
    >
      {refunded ? "Refunded" : "Paid"}
    </span>
  );
};

const PayoutsByOrderPage = () => {
  const [franchiseId, setFranchiseId] = useState("");
  const [data, setData] = useState(null);

  const [period, setPeriod] = useState("18 – 24 Aug 2026");
  const [search, setSearch] = useState("");
  const [expandedOrder, setExpandedOrder] = useState(null);

  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  /*
   * For now we silently use the first franchise returned for the owner.
   * The new design no longer shows a franchise dropdown.
   */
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
        console.error("[Payouts] Failed to load franchise", err);
        setLoading(false);
        setError("We couldn't identify your franchise.");
      }
    };

    loadFranchise();
  }, []);

  useEffect(() => {
    if (!franchiseId) return;

    const loadPayouts = async () => {
      setLoading(true);
      setError("");

      try {
        const res = await api.get(
          `/api/payments/payouts?franchiseId=${franchiseId}`
        );

        setData(res.data);
      } catch (err) {
        console.error("[Payouts] Failed to load payout data", err);

        setError(
          err?.response?.data?.message ||
            "We couldn't load your payout data. Please try again."
        );

        setData(null);
      } finally {
        setLoading(false);
      }
    };

    loadPayouts();
  }, [franchiseId, period]);

  const orders = data?.orders || [];
  const summary = data?.summary || {};

  const filteredOrders = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return orders;

    return orders.filter((order) =>
      [
        order.orderRef,
        order.customerName,
        order.storeName,
        order.status,
      ].some((value) =>
        String(value || "")
          .toLowerCase()
          .includes(term)
      )
    );
  }, [orders, search]);

  useEffect(() => {
    setPage(1);
  }, [search, period]);

  const pageCount = Math.max(
    1,
    Math.ceil(filteredOrders.length / PAGE_SIZE)
  );

  const displayedOrders = filteredOrders.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE
  );

  const toggleFees = (orderId) => {
    setExpandedOrder((current) =>
      current === orderId ? null : orderId
    );
  };

  return (
    <div className="min-h-screen bg-[#f7f8fa] text-[#07152f]">
      {/* Header */}
      <div className="border-b border-slate-200 bg-white px-8 py-5">
        <div className="flex items-center gap-2 text-sm">
          <span className="text-slate-400">Payments</span>
          <span className="text-slate-300">›</span>
          <span className="font-medium text-slate-800">
            Payouts by Order
          </span>
        </div>

        <h1 className="mt-1 text-[21px] font-bold">
          Payouts by Order
        </h1>
      </div>

      <div className="p-8">
        {/* Summary */}
        <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          <StatCard
            title="Gross Order Value"
            value={formatZAR(summary.grossOrderValue)}
          />

          <StatCard
            title="Total Fees Deducted"
            value={formatZAR(summary.totalFeesDeducted)}
          />

          <StatCard
            title="Net Payout"
            value={formatZAR(summary.netPayout)}
            dark
          />
        </div>

        {/* Table card */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex flex-col gap-4 border-b border-slate-200 px-6 py-4 lg:flex-row lg:items-center lg:justify-between">
            <h2 className="font-semibold text-[#07152f]">
              Order-Level Payouts
            </h2>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative">
                <select
                  value={period}
                  onChange={(e) => setPeriod(e.target.value)}
                  className="h-10 appearance-none rounded-xl border border-slate-200 bg-white py-2 pl-4 pr-10 text-sm font-medium text-slate-700 outline-none"
                >
                  <option>18 – 24 Aug 2026</option>
                  <option>11 – 17 Aug 2026</option>
                  <option>04 – 10 Aug 2026</option>
                  <option>28 Jul – 03 Aug 2026</option>
                </select>

                <ChevronDown
                  size={15}
                  className="pointer-events-none absolute right-3 top-[13px] text-slate-400"
                />
              </div>

              <div className="relative">
                <Search
                  size={16}
                  className="absolute left-3 top-3 text-slate-400"
                />

                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search orders..."
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm outline-none placeholder:text-slate-400 sm:w-48"
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px]">
              <thead className="bg-[#fafbfc]">
                <tr className="border-b border-slate-200">
                  {[
                    "WA Order Ref",
                    "Date & Time",
                    "Customer",
                    "Store",
                    "Order Value",
                    "Total Fees",
                    "Net Payout",
                    "Status",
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
                      Loading payouts…
                    </td>
                  </tr>
                )}

                {!loading && error && (
                  <tr>
                    <td
                      colSpan="8"
                      className="px-6 py-12 text-center text-sm text-red-500"
                    >
                      {error}
                    </td>
                  </tr>
                )}

                {!loading &&
                  !error &&
                  displayedOrders.map((order) => (
                    <React.Fragment key={order.orderId}>
                      <tr className="border-b border-slate-100 transition hover:bg-slate-50">
                        <td className="px-6 py-4 font-mono text-xs font-bold">
                          {order.orderRef}
                        </td>

                        <td className="px-6 py-4 text-sm text-slate-500">
                          {formatDateTime(order.dateTime)}
                        </td>

                        <td className="px-6 py-4 text-sm font-medium">
                          {order.customerName || "—"}
                        </td>

                        <td className="px-6 py-4 text-sm text-slate-400">
                          {order.storeName || "—"}
                        </td>

                        <td className="px-6 py-4 text-sm font-bold">
                          {formatZAR(order.orderValue)}
                        </td>

                        <td className="px-6 py-4">
                          <button
                            type="button"
                            onClick={() =>
                              toggleFees(order.orderId)
                            }
                            className="flex items-center gap-1 text-sm font-medium text-slate-600"
                          >
                            {formatZAR(order.totalFees)}

                            <ChevronDown
                              size={14}
                              className={`transition-transform ${
                                expandedOrder === order.orderId
                                  ? "rotate-180"
                                  : ""
                              }`}
                            />
                          </button>
                        </td>

                        <td className="px-6 py-4 text-sm font-bold">
                          {formatZAR(order.netPayout)}
                        </td>

                        <td className="px-6 py-4">
                          <StatusBadge status={order.status} />
                        </td>
                      </tr>

                      {expandedOrder === order.orderId && (
                        <tr>
                          <td
                            colSpan="8"
                            className="bg-emerald-50/50 px-6 py-3"
                          >
                            <div className="flex flex-wrap gap-x-10 gap-y-2 text-xs text-slate-500">
                              <span>
                                <strong className="text-slate-800">
                                  Platform fee
                                </strong>{" "}
                                —{" "}
                                {formatZAR(
                                  order.feeBreakdown
                                    ?.marketplaceFee
                                )}
                              </span>

                              <span>
                                <strong className="text-slate-800">
                                  Gateway fee
                                </strong>{" "}
                                —{" "}
                                {formatZAR(
                                  order.feeBreakdown?.gatewayFee
                                )}
                              </span>

                              <span>
                                <strong className="text-slate-800">
                                  Delivery fee
                                </strong>{" "}
                                —{" "}
                                {formatZAR(
                                  order.feeBreakdown?.deliveryFee
                                )}
                              </span>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}

                {!loading &&
                  !error &&
                  filteredOrders.length === 0 && (
                    <tr>
                      <td
                        colSpan="8"
                        className="px-6 py-12 text-center text-sm text-slate-500"
                      >
                        No matching orders found.
                      </td>
                    </tr>
                  )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between px-6 py-4">
            <span className="text-sm text-slate-400">
              {filteredOrders.length} orders
            </span>

            {filteredOrders.length > 0 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page === 1}
                  onClick={() =>
                    setPage((current) =>
                      Math.max(1, current - 1)
                    )
                  }
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-400 disabled:opacity-40"
                >
                  <ChevronLeft size={15} />
                </button>

                {Array.from(
                  { length: pageCount },
                  (_, index) => index + 1
                ).map((pageNumber) => (
                  <button
                    key={pageNumber}
                    type="button"
                    onClick={() => setPage(pageNumber)}
                    className={`h-8 min-w-8 rounded-lg px-2 text-sm font-medium ${
                      page === pageNumber
                        ? "bg-emerald-500 text-white"
                        : "border border-slate-200 bg-white text-slate-600"
                    }`}
                  >
                    {pageNumber}
                  </button>
                ))}

                <button
                  type="button"
                  disabled={page === pageCount}
                  onClick={() =>
                    setPage((current) =>
                      Math.min(pageCount, current + 1)
                    )
                  }
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-400 disabled:opacity-40"
                >
                  <ChevronRight size={15} />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PayoutsByOrderPage;