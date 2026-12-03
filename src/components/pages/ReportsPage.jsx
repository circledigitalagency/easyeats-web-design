import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronDown,
  Download,
  TrendingUp,
  TrendingDown,
  Users,
  DollarSign,
  BarChart3,
  Lightbulb,
  Clock,
} from "lucide-react";
import api from "../../lib/api";
import { authStorage } from "../../lib/authStorage";
import { useAuth } from "../context/AuthContext";
import { exportAnalyticsCSV, exportAnalyticsPDF, PROMOTIONS } from "../../lib/exportAnalytics";

// ─── Defaults for empty state ────────────────────────────────────────────────

const EMPTY_RETENTION = {
  rate: 0, rateChange: 0, returning: 0, returningChange: 0,
  total: 0, totalChange: 0, byLocation: [], trendData: [],
};

const EMPTY_REVENUE = {
  grossOrderValue: 0, completedOrders: 0, totalServiceFees: 0,
  feeTransactions: 0, feePerTransaction: 2.0, netPayout: 0,
  effectiveFeeRate: 0, nextPayout: 0, nextPayoutDate: "—",
  bankAccount: "—", payoutStatus: "Pending",
  feeBreakdown: [], perStore: [], payoutHistory: [],
};

const EMPTY_FULFILLMENT = {
  total: 0, totalChange: 0, prep: 0, prepChange: 0,
  handoff: 0, handoffChange: 0, prepPct: 63, handoffPct: 37,
  byHour: [], byLocation: [],
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

const formatRand = (n) => {
  if (n == null) return "—";
  return `R${Number(n).toLocaleString("en-ZA", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};
const safeLocale = (n) => (n != null ? Number(n).toLocaleString() : "0");
const safeFixed = (n, d = 2) => (n != null ? Number(n).toFixed(d) : "0.00");

const StatusBadge = ({ status }) => {
  const map = { Paid: "bg-green-50 text-green-700", Pending: "bg-amber-50 text-amber-700", Processing: "bg-blue-50 text-blue-700" };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${map[status] || "bg-gray-100 text-gray-600"}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${status === "Paid" ? "bg-green-500" : status === "Pending" ? "bg-amber-500" : "bg-blue-500"}`} />
      {status}
    </span>
  );
};

const TrendIcon = ({ direction }) => {
  if (direction === "up") return <TrendingUp size={14} className="text-green-500" />;
  if (direction === "down") return <TrendingDown size={14} className="text-red-500" />;
  return <span className="text-gray-400">—</span>;
};

const MiniLineChart = ({ data }) => {
  if (!data || data.length < 2) return <div className="h-[60px] w-full rounded bg-gray-100" />;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const h = 60;
  const w = 280;
  const step = w / (data.length - 1);
  const points = data.map((val, i) => `${i * step},${h - ((val - min) / range) * h}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-[60px] w-full" preserveAspectRatio="none">
      <polyline fill="none" stroke="#0ea5e9" strokeWidth="2" points={points} />
    </svg>
  );
};

// ─── Main Component ──────────────────────────────────────────────────────────

const ReportsPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const effectiveRole = (user?.role || authStorage.get("role") || "").toUpperCase();
  const [dateRange, setDateRange] = useState("Last 30 Days");
  const [retentionTab, setRetentionTab] = useState("all");
  const [openSections, setOpenSections] = useState({ retention: true, revenue: true, fulfillment: true });
  const [loading, setLoading] = useState(true);
  const [analyticsData, setAnalyticsData] = useState(null);
  const [showExportMenu, setShowExportMenu] = useState(false);

  // Dashboard data for export (same as AnalyticsDashboardPage)
  const [summary, setSummary] = useState(null);
  const [salesData, setSalesData] = useState(null);
  const [ordersData, setOrdersData] = useState(null);
  const [ticketData, setTicketData] = useState(null);
  const [cancelData, setCancelData] = useState(null);
  const [promoData, setPromoData] = useState(null);
  const [franchises, setFranchises] = useState([]);
  const [selectedStores] = useState([]);
  const [selectedPromotion] = useState(PROMOTIONS[0]);
  const [ticketTarget] = useState(120);

  const selectedDays = { "Last 7 Days": 7, "Last 30 Days": 30, "Last 90 Days": 90, "Last 6 Months": 180, "Last Year": 365 }[dateRange] || 30;
  const customRange = null;

  const toggleSection = (key) => setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  const periodMap = { "Last 7 Days": "7d", "Last 30 Days": "30d", "Last 90 Days": "90d", "Last 6 Months": "6m", "Last Year": "1y" };

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const period = periodMap[dateRange] || "30d";
      const params = { days: selectedDays };

      const [analyticsRes, summaryRes, salesRes, ordersRes, ticketRes, cancelRes, franchiseRes, promoRes] = await Promise.all([
        api.get("/api/analytics/summary", { params: { period } }),
        api.get("/api/dashboard/summary", { params }),
        api.get("/api/dashboard/sales", { params }),
        api.get("/api/dashboard/orders", { params }),
        api.get("/api/dashboard/ticket-size", { params }),
        api.get("/api/dashboard/cancellations", { params }),
        api.get("/api/franchises").catch(() => ({ data: [] })),
        api.get("/api/dashboard/promotions").catch(() => ({ data: null })),
      ]);

      setAnalyticsData(analyticsRes.data);
      setSummary(summaryRes.data);
      setSalesData(salesRes.data);
      setOrdersData(ordersRes.data);
      setTicketData(ticketRes.data);
      setCancelData(cancelRes.data);
      setFranchises(Array.isArray(franchiseRes.data) ? franchiseRes.data : []);
      setPromoData(promoRes.data);
    } catch (err) {
      console.error("Failed to fetch analytics:", err);
      setAnalyticsData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAnalytics(); }, [dateRange]);

  const retention = analyticsData?.retention || EMPTY_RETENTION;
  const revenue = analyticsData?.revenue || EMPTY_REVENUE;
  const fulfillment = analyticsData?.fulfillment || EMPTY_FULFILLMENT;

  // ─── Export Handlers (same as AnalyticsDashboardPage) ───────────────────
  const handleExportCSV = () => {
    exportAnalyticsCSV({ summary, salesData, ordersData, promoData, selectedDays });
    setShowExportMenu(false);
  };

  const handleExportPDF = () => {
    exportAnalyticsPDF({ summary, salesData, ordersData, ticketData, cancelData, promoData, franchises, selectedStores, selectedDays, customRange, ticketTarget, selectedPromotion, user, effectiveRole });
    setShowExportMenu(false);
  };

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <p className="text-sm text-gray-500">Loading analytics...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1100px]">
        {/* Header */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Reports & Analytics</h1>
            <p className="mt-1 text-sm text-gray-500">Analyze your franchise performance across customer behavior and operational efficiency.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <select value={dateRange} onChange={(e) => setDateRange(e.target.value)} className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm">
              {Object.keys(periodMap).map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowExportMenu((v) => !v)}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Download size={13} /> Export <ChevronDown size={10} />
              </button>
              {showExportMenu && (
                <div className="absolute right-0 top-full z-50 mt-1 w-40 rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
                  <button type="button" onClick={handleExportCSV} className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-slate-700 hover:bg-slate-50">
                    <Download size={12} /> Export CSV
                  </button>
                  <button type="button" onClick={handleExportPDF} className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-slate-700 hover:bg-slate-50">
                    <Download size={12} /> Export PDF
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ═══ Section 1: Customer Retention ═══ */}
        <div className="mb-6 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm" style={{ borderLeft: "3px solid #1E3A5F" }}>
          <button onClick={() => toggleSection("retention")} className="flex w-full items-center justify-between px-6 py-5 text-left">
            <div className="flex items-center gap-3">
              <Users size={20} className="text-[#1E3A5F]" />
              <div>
                <h2 className="text-lg font-bold text-gray-900">Customer Retention / Repeat Rate</h2>
                <p className="text-sm text-gray-500">Understand how sticky your customer base is and identify loyalty trends</p>
              </div>
            </div>
            <ChevronDown size={18} className={`text-gray-400 transition ${openSections.retention ? "rotate-180" : ""}`} />
          </button>
          {openSections.retention && (
            <div className="border-t border-gray-100 px-6 pb-6 pt-5">
              {/* KPI Cards */}
              <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Retention Rate</p>
                  <p className="mt-1 text-3xl font-bold text-gray-900">{retention.rate}%</p>
                  <p className={`mt-0.5 text-xs font-medium ${retention.rateChange >= 0 ? "text-green-600" : "text-red-500"}`}>
                    {retention.rateChange >= 0 ? "↑" : "↓"} {retention.rateChange >= 0 ? "+" : ""}{retention.rateChange}% vs last month
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Returning Customers</p>
                  <p className="mt-1 text-3xl font-bold text-gray-900">{retention.returning}</p>
                  <p className={`mt-0.5 text-xs font-medium ${retention.returningChange >= 0 ? "text-green-600" : "text-red-500"}`}>
                    {retention.returningChange >= 0 ? "↑" : "↓"} {retention.returningChange >= 0 ? "+" : ""}{retention.returningChange} vs last month
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Total Unique Customers</p>
                  <p className="mt-1 text-3xl font-bold text-gray-900">{safeLocale(retention.total)}</p>
                  <p className={`mt-0.5 text-xs font-medium ${retention.totalChange >= 0 ? "text-green-600" : "text-red-500"}`}>
                    {retention.totalChange >= 0 ? "↑" : "↓"} {retention.totalChange >= 0 ? "+" : ""}{retention.totalChange} vs last month
                  </p>
                </div>
              </div>

              {/* Promo Split Toggle */}
              <div className="mb-5 flex gap-1 rounded-lg border border-gray-200 bg-gray-50 p-1 w-fit">
                {["all", "promo", "noPromo"].map((tab) => (
                  <button key={tab} onClick={() => setRetentionTab(tab)} className={`rounded-md px-4 py-2 text-sm font-medium transition ${retentionTab === tab ? "bg-[#1E3A5F] text-white shadow-sm" : "text-gray-600 hover:text-gray-900"}`}>
                    {tab === "all" ? "All Returning" : tab === "promo" ? "With Promo" : "Without Promo"}
                  </button>
                ))}
              </div>

              {/* Chart + Location Table */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-[55%_45%]">
                <div>
                  <h3 className="mb-3 text-sm font-semibold text-gray-700">Retention Rate Trend</h3>
                  <div className="rounded-xl border border-gray-100 bg-gray-50/50 p-4">
                    <div className="relative">
                      {/* Y-axis labels */}
                      <div className="absolute left-0 top-0 flex h-[160px] flex-col justify-between text-[10px] text-gray-400">
                        <span>100%</span><span>75%</span><span>50%</span><span>25%</span><span>0%</span>
                      </div>
                      {/* Chart area */}
                      <div className="ml-8">
                        {/* Reference bands */}
                        <div className="relative h-[160px] overflow-hidden rounded">
                          <div className="absolute inset-x-0 top-0 h-[40%] bg-green-50/40" />
                          <div className="absolute inset-x-0 top-[40%] h-[20%] bg-amber-50/40" />
                          <div className="absolute inset-x-0 top-[60%] h-[40%] bg-red-50/30" />
                          {/* Dashed reference lines */}
                          <div className="absolute inset-x-0 top-[60%] border-t border-dashed border-gray-200" />
                          <div className="absolute inset-x-0 top-[40%] border-t border-dashed border-gray-200" />
                          {/* Line chart */}
                          <div className="absolute inset-0">
                            <MiniLineChart data={retention.trendData} />
                          </div>
                        </div>
                        {/* X-axis */}
                        <div className="mt-2 flex justify-between text-[10px] text-gray-400">
                          <span>1</span><span>5</span><span>10</span><span>15</span><span>20</span><span>25</span><span>30</span>
                        </div>
                      </div>
                    </div>
                    {/* Legend */}
                    <div className="mt-3 flex items-center gap-4 text-xs text-gray-500">
                      {retentionTab === "all" ? (
                        <>
                          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-400" /> With Promo</span>
                          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-green-500" /> Without Promo</span>
                        </>
                      ) : retentionTab === "promo" ? (
                        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-400" /> With Promo</span>
                      ) : (
                        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-green-500" /> Without Promo</span>
                      )}
                    </div>
                  </div>
                </div>
                <div>
                  <h3 className="mb-3 text-sm font-semibold text-gray-700">Retention by Location</h3>
                  <div className="overflow-hidden rounded-xl border border-gray-100">
                    <table className="w-full text-sm">
                      <thead><tr className="bg-[#f1f5f9] text-left">
                        <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-gray-500">Location</th>
                        <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-gray-500">Retention</th>
                        <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-gray-500">Customers</th>
                        <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-gray-500">Trend</th>
                      </tr></thead>
                      <tbody>
                        {(retention.byLocation || []).map((row, i) => {
                          const retVal = Number(row.retention) || 0;
                          const badgeColor = retVal >= 40 ? "bg-green-50 text-green-700" : retVal >= 25 ? "bg-amber-50 text-amber-700" : "bg-red-50 text-red-700";
                          return (
                            <tr key={i} className="border-t border-gray-50">
                              <td className="px-4 py-3 font-medium text-gray-900">{row.location}</td>
                              <td className="px-4 py-3"><span className={`rounded-md px-2.5 py-1 text-xs font-semibold ${badgeColor}`}>{row.retention}%</span></td>
                              <td className="px-4 py-3 text-gray-700">{row.customers}</td>
                              <td className="px-4 py-3"><TrendIcon direction={row.trend} /></td>
                            </tr>
                          );
                        })}
                        {(retention.byLocation || []).length === 0 && <tr><td colSpan={4} className="px-4 py-4 text-center text-gray-400">No location data available</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Insight Footer */}
              <div className="mt-5 flex items-start gap-3 rounded-xl border-l-[3px] border-[#2D8CFF] bg-[#EFF6FF] px-5 py-4">
                <Lightbulb size={16} className="mt-0.5 shrink-0 text-[#2D8CFF]" />
                <p className="flex-1 text-sm text-gray-800">
                  {retentionTab === "all" && `Retention is at ${retention.rate}% this month. The promo split shows 64% of returning customers used a promotion while 36% returned at full price.`}
                  {retentionTab === "promo" && `${retention.rate}% of customers return with a promotion applied. Promo-driven returners are up ${Math.abs(retention.rateChange)}% this month — 64% of all returning customers used a promo on their return visit.`}
                  {retentionTab === "noPromo" && `${retention.rate}% of customers return without any promotion — ${retention.rateChange >= 0 ? "up" : "down"} ${Math.abs(retention.rateChange)}% from last month. Consider targeted loyalty offers to re-engage organic returners.`}
                </p>
                <div className="flex shrink-0 gap-3 text-sm font-medium">
                  <button onClick={() => navigate("/dashboard/cohort")} className="whitespace-nowrap text-[#2D8CFF] hover:underline">View Cohort Analysis</button>
                  <button className="flex items-center gap-1 whitespace-nowrap text-gray-600 hover:text-gray-900"><Download size={13} /> Export This Field</button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ═══ Section 2: Revenue & Fee Transparency ═══ */}
        <div className="mb-6 rounded-2xl border border-gray-100 bg-white shadow-sm">
          <button onClick={() => toggleSection("revenue")} className="flex w-full items-center justify-between px-6 py-5 text-left">
            <div className="flex items-center gap-3"><DollarSign size={20} className="text-gray-500" /><div><h2 className="text-lg font-bold text-gray-900">Revenue & Fee Transparency</h2><p className="text-sm text-gray-500">What you earned vs what the platform charged</p></div></div>
            <ChevronDown size={18} className={`text-gray-400 transition ${openSections.revenue ? "rotate-180" : ""}`} />
          </button>
          {openSections.revenue && (
            <div className="border-t border-gray-100 px-6 pb-6 pt-5">
              <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-gray-100 bg-gray-50 p-4"><p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Gross Order Value</p><p className="mt-1 text-2xl font-bold text-gray-900">{formatRand(revenue.grossOrderValue)}</p><p className="mt-0.5 text-xs text-gray-500">{safeLocale(revenue.completedOrders)} completed orders</p></div>
                <div className="rounded-xl border border-red-100 bg-red-50/50 p-4"><p className="text-xs font-semibold uppercase tracking-wider text-red-600">Total Service Fees</p><p className="mt-1 text-2xl font-bold text-red-600">{formatRand(revenue.totalServiceFees)}</p><p className="mt-0.5 text-xs text-red-500">{safeLocale(revenue.feeTransactions)} x R{safeFixed(revenue.feePerTransaction)}</p></div>
                <div className="rounded-xl border border-green-100 bg-green-50/50 p-4"><p className="text-xs font-semibold uppercase tracking-wider text-green-700">Net Payout</p><p className="mt-1 text-2xl font-bold text-green-700">{formatRand(revenue.netPayout)}</p><p className="mt-0.5 text-xs text-green-600">Gross minus fees</p></div>
                <div className="rounded-xl border border-gray-100 bg-gray-50 p-4"><p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Effective Fee Rate</p><p className="mt-1 text-2xl font-bold text-gray-900">{revenue.effectiveFeeRate}%</p><p className="mt-0.5 text-xs text-gray-500">Fees as % of gross</p></div>
              </div>
              <div className="mb-6 flex items-center justify-between rounded-xl border border-green-100 bg-[#f0fdf4] px-5 py-4"><div><p className="text-xs font-semibold uppercase tracking-wider text-gray-600">Next Payout</p><p className="text-2xl font-bold text-green-700">{formatRand(revenue.nextPayout)}</p><p className="text-xs text-gray-500">Scheduled: {revenue.nextPayoutDate} · Bank account ending {revenue.bankAccount}</p></div><StatusBadge status={revenue.payoutStatus} /></div>
              {(revenue.feeBreakdown || []).length > 0 && (<div className="mb-6"><h3 className="mb-1 text-sm font-bold text-gray-900">Transaction Fee Reconciliation</h3><p className="mb-3 text-xs text-gray-500">How the R2.00 flat fee translates at different order values</p><div className="overflow-hidden rounded-xl border border-gray-100"><table className="w-full text-sm"><thead><tr className="bg-gray-50 text-left"><th className="px-4 py-2.5 font-semibold text-gray-600">Order Value</th><th className="px-4 py-2.5 font-semibold text-gray-600">Service Fee</th><th className="px-4 py-2.5 font-semibold text-gray-600">Net to Restaurant</th><th className="px-4 py-2.5 font-semibold text-gray-600">Effective Fee %</th></tr></thead><tbody>{revenue.feeBreakdown.map((row, i) => (<tr key={i} className={`border-t border-gray-50 ${row.label ? "bg-gray-50 font-semibold" : ""}`}><td className="px-4 py-2.5 text-gray-900">{row.orderValue}{row.label && <span className="ml-2 rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-700">{row.label}</span>}</td><td className="px-4 py-2.5 text-red-600">{row.serviceFee}</td><td className="px-4 py-2.5 text-green-700">{row.netToRestaurant}</td><td className="px-4 py-2.5 text-gray-700">{row.effectivePct}</td></tr>))}</tbody></table></div></div>)}
              {(revenue.perStore || []).length > 0 && (<div className="mb-6"><div className="mb-3 flex items-center gap-2"><BarChart3 size={16} className="text-gray-500" /><h3 className="text-sm font-bold text-gray-900">Per-Store Breakdown</h3></div><div className="overflow-hidden rounded-xl border border-gray-100"><table className="w-full text-sm"><thead><tr className="bg-gray-50 text-left"><th className="px-4 py-2.5 font-semibold text-gray-600">Store</th><th className="px-4 py-2.5 font-semibold text-gray-600">Orders</th><th className="px-4 py-2.5 font-semibold text-gray-600">Gross Revenue</th><th className="px-4 py-2.5 font-semibold text-gray-600">Service Fees</th><th className="px-4 py-2.5 font-semibold text-gray-600">Net Payout</th><th className="px-4 py-2.5 font-semibold text-gray-600">% of Total</th></tr></thead><tbody>{revenue.perStore.map((row, i) => (<tr key={i} className="border-t border-gray-50"><td className="px-4 py-2.5 font-medium text-gray-900">{row.store}</td><td className="px-4 py-2.5 text-gray-700">{safeLocale(row.orders)}</td><td className="px-4 py-2.5 text-gray-700">{formatRand(row.gross)}</td><td className="px-4 py-2.5 text-red-600">{formatRand(row.fees)}</td><td className="px-4 py-2.5 font-semibold text-green-700">{formatRand(row.net)}</td><td className="px-4 py-2.5"><div className="flex items-center gap-2"><div className="h-2 w-16 overflow-hidden rounded-full bg-gray-200"><div className="h-full rounded-full bg-blue-600" style={{ width: `${row.pct}%` }} /></div><span className="text-xs text-gray-600">{row.pct}%</span></div></td></tr>))}<tr className="border-t-2 border-gray-200 bg-gray-50 font-semibold"><td className="px-4 py-2.5 text-gray-900">Total (All Stores)</td><td className="px-4 py-2.5 text-gray-900">{safeLocale(revenue.completedOrders)}</td><td className="px-4 py-2.5 text-gray-900">{formatRand(revenue.grossOrderValue)}</td><td className="px-4 py-2.5 text-red-600">{formatRand(revenue.totalServiceFees)}</td><td className="px-4 py-2.5 text-green-700">{formatRand(revenue.netPayout)}</td><td className="px-4 py-2.5 text-gray-600">100%</td></tr></tbody></table></div></div>)}
              {(revenue.payoutHistory || []).length > 0 && (<div className="mb-4"><h3 className="mb-3 text-sm font-bold text-gray-900">Payout History (Last 6 Months)</h3><div className="overflow-hidden rounded-xl border border-gray-100"><table className="w-full text-sm"><thead><tr className="bg-gray-50 text-left"><th className="px-4 py-2.5 font-semibold text-gray-600">Month</th><th className="px-4 py-2.5 font-semibold text-gray-600">Orders</th><th className="px-4 py-2.5 font-semibold text-gray-600">Gross Revenue</th><th className="px-4 py-2.5 font-semibold text-gray-600">Service Fees</th><th className="px-4 py-2.5 font-semibold text-gray-600">Net Payout</th><th className="px-4 py-2.5 font-semibold text-gray-600">Status</th></tr></thead><tbody>{revenue.payoutHistory.map((row, i) => (<tr key={i} className="border-t border-gray-50"><td className="px-4 py-2.5 font-medium text-gray-900">{row.month}{i === 0 && <span className="ml-2 rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-700">SELECTED</span>}</td><td className="px-4 py-2.5 text-gray-700">{safeLocale(row.orders)}</td><td className="px-4 py-2.5 text-gray-700">{formatRand(row.gross)}</td><td className="px-4 py-2.5 text-red-600">{formatRand(row.fees)}</td><td className="px-4 py-2.5 font-semibold text-green-700">{formatRand(row.net)}</td><td className="px-4 py-2.5"><StatusBadge status={row.status} /></td></tr>))}</tbody></table></div></div>)}
              <div className="rounded-xl bg-gray-50 px-5 py-4 text-xs text-gray-600"><span className="font-semibold">Fee Note:</span> A flat service fee of R2.00 is charged per completed transaction. Cancelled orders, failed payments, and refunded orders are excluded from fee calculation.</div>
            </div>
          )}
        </div>

        {/* ═══ Section 3: Average Order Fulfillment Time ═══ */}
        <div className="mb-6 rounded-2xl border border-gray-100 bg-white shadow-sm">
          <button onClick={() => toggleSection("fulfillment")} className="flex w-full items-center justify-between px-6 py-5 text-left">
            <div className="flex items-center gap-3"><Clock size={20} className="text-gray-500" /><div><h2 className="text-lg font-bold text-gray-900">Average Order Fulfillment Time</h2><p className="text-sm text-gray-500">Track kitchen efficiency from order acceptance to customer handoff</p></div></div>
            <ChevronDown size={18} className={`text-gray-400 transition ${openSections.fulfillment ? "rotate-180" : ""}`} />
          </button>
          {openSections.fulfillment && (
            <div className="border-t border-gray-100 px-6 pb-6 pt-5">
              <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div><p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Total</p><p className="mt-1 text-3xl font-bold text-gray-900">{fulfillment.total} min</p><p className="mt-0.5 text-xs font-medium text-green-600">↓ {fulfillment.totalChange} min vs yesterday</p></div>
                <div><p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Prep Time</p><p className="mt-1 text-3xl font-bold text-gray-900">{fulfillment.prep} min</p><p className="mt-0.5 text-xs font-medium text-green-600">↓ {fulfillment.prepChange} min vs yesterday</p></div>
                <div><p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Handoff Time</p><p className="mt-1 text-3xl font-bold text-gray-900">{fulfillment.handoff} min</p><p className="mt-0.5 text-xs font-medium text-green-600">↓ {fulfillment.handoffChange} min vs yesterday</p></div>
              </div>
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div>
                  <h3 className="mb-3 text-sm font-semibold text-gray-700">Average Fulfillment Time by Hour – Today</h3>
                  <div className="rounded-xl border border-gray-100 bg-gray-50/50 p-4">
                    {(fulfillment.byHour || []).length > 0 ? (
                      <div className="flex h-[140px] items-end gap-[3px]">
                        {fulfillment.byHour.map((val, i) => { const maxVal = Math.max(...fulfillment.byHour, 1); const heightPct = (val / maxVal) * 100; let barColor = "bg-green-400"; if (val > 25) barColor = "bg-red-400"; else if (val > 20) barColor = "bg-amber-400"; else if (val > 15) barColor = "bg-yellow-300"; return <div key={i} className="flex flex-1 flex-col items-center"><div className={`w-full rounded-t ${barColor}`} style={{ height: `${heightPct}%`, minHeight: "2px" }} /></div>; })}
                      </div>
                    ) : (<div className="flex h-[140px] items-center justify-center text-sm text-gray-400">No data for today</div>)}
                  </div>
                </div>
                <div>
                  <h3 className="mb-3 text-sm font-semibold text-gray-700">Fulfillment by Location</h3>
                  <div className="overflow-hidden rounded-xl border border-gray-100">
                    <table className="w-full text-sm">
                      <thead><tr className="bg-gray-50 text-left"><th className="px-4 py-2.5 font-semibold text-gray-600">Location</th><th className="px-4 py-2.5 font-semibold text-gray-600">Total</th><th className="px-4 py-2.5 font-semibold text-gray-600">Prep</th><th className="px-4 py-2.5 font-semibold text-gray-600">Handoff</th><th className="px-4 py-2.5 font-semibold text-gray-600">Orders</th></tr></thead>
                      <tbody>
                        {(fulfillment.byLocation || []).map((row, i) => (<tr key={i} className="border-t border-gray-50"><td className="px-4 py-2.5 font-medium text-gray-900">{row.location}</td><td className="px-4 py-2.5 font-semibold text-gray-900">{row.total}</td><td className="px-4 py-2.5 text-gray-600">{row.prep}</td><td className="px-4 py-2.5 text-gray-600">{row.handoff}</td><td className="px-4 py-2.5 text-gray-600">{row.orders}</td></tr>))}
                        {(fulfillment.byLocation || []).length === 0 && <tr><td colSpan={5} className="px-4 py-4 text-center text-gray-400">No fulfillment data available</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
              <div className="mt-5 flex items-start gap-3 rounded-xl bg-blue-50 px-5 py-4"><Lightbulb size={18} className="mt-0.5 shrink-0 text-blue-600" /><p className="flex-1 text-sm text-blue-800">Average fulfillment time is {fulfillment.total} min (Prep: {fulfillment.prep} min, Handoff: {fulfillment.handoff} min).</p></div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ReportsPage;
