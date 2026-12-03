import React, { useEffect, useState, useRef } from "react";
import {
  TrendingUp,
  TrendingDown,
  Download,
  RefreshCw,
  Store,
  ChevronDown,
  Calendar,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
  AreaChart,
  Area,
  ReferenceLine,
} from "recharts";
import api from "../../lib/api";
import { authStorage } from "../../lib/authStorage";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

// ─── Constants ───────────────────────────────────────────────────────────────
const DATE_PRESETS = [
  { label: "Today", days: 1 },
  { label: "Yesterday", days: 2 },
  { label: "Last 7 Days", days: 7 },
  { label: "Last 30 Days", days: 30 },
];

const HEATMAP_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const HEATMAP_HOURS = Array.from({ length: 24 }, (_, i) => i);

// ─── Utility Functions ───────────────────────────────────────────────────────
const formatCurrency = (val) =>
  `R ${Number(val || 0).toLocaleString("en-ZA", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatCompactCurrency = (val) => {
  const num = Number(val || 0);
  if (num >= 1000000) return `R ${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `R ${(num / 1000).toFixed(0)}K`;
  return `R ${num.toFixed(0)}`;
};

const formatNumber = (val) =>
  Number(val || 0).toLocaleString("en-ZA");

const formatDateLabel = (d) => {
  if (!d) return "";
  const date = new Date(d);
  return date.toLocaleDateString("en-ZA", { month: "short", day: "numeric" });
};

// ─── Mini Sparkline Component ────────────────────────────────────────────────
const MiniSparkline = ({
  data,
  dataKey = "value",
  color = "#10b981",
  height = 42,
}) => {
  const safeData = Array.isArray(data) ? data : [];
  if (safeData.length === 0) return null;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={safeData} margin={{ top: 8, right: 2, bottom: 6, left: 2 }}>
        <Line type="monotone" dataKey={dataKey} stroke={color} strokeWidth={2} dot={false} activeDot={false} isAnimationActive={true} animationDuration={1200} />
      </LineChart>
    </ResponsiveContainer>
  );
};

// ─── KPI Card Component ──────────────────────────────────────────────────────
const KpiCard = ({ title, value, change, badge, badgeColor, active, onClick, sparkData, sparkKey = "value", sparkColor = "#10b981", children }) => {
  const warningCard = title === "Cancelled Orders";
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-[160px] rounded-xl border bg-white px-6 py-5 text-left transition ${
        active ? "border-blue-600 ring-2 ring-blue-100" : warningCard ? "border-amber-400" : "border-slate-200 hover:border-slate-300"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-slate-500">{title}</span>
        {badge && (
          <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badgeColor || "border-emerald-200 bg-emerald-50 text-emerald-600"}`}>
            {badge}
          </span>
        )}
      </div>
      <div className="mt-3 text-3xl font-black leading-none tracking-tight text-slate-950">{value}</div>
      {children}
      <div className="mt-4 flex items-end justify-between gap-5">
        {change !== undefined && (
          <div className={`flex items-center gap-1 text-sm font-semibold ${change >= 0 ? "text-emerald-600" : "text-red-500"}`}>
            {change >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
            {change >= 0 ? "+" : ""}{change}%
          </div>
        )}
        {sparkData && sparkData.length > 0 && (
          <div className="ml-auto h-11 w-28">
            <MiniSparkline data={sparkData} dataKey={sparkKey} color={sparkColor} />
          </div>
        )}
      </div>
    </button>
  );
};

// ─── Ticket Size Progress Bar ────────────────────────────────────────────────
const TicketSizeGauge = ({ current, target, onTargetChange }) => {
  const [editing, setEditing] = useState(false);
  const [tempTarget, setTempTarget] = useState(target);
  const pct = target > 0 ? Math.min(Math.round((current / target) * 100), 200) : 0;
  const barPct = Math.min(pct, 100);
  const barColor = pct >= 100 ? "bg-green-500" : pct >= 80 ? "bg-amber-500" : "bg-red-500";
  return (
    <div className="mt-2">
      <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
        {editing ? (
          <>
            <span>Target: R</span>
            <input type="number" value={tempTarget} onChange={(e) => setTempTarget(Number(e.target.value))} className="w-14 rounded border border-slate-200 px-1 py-0.5 text-[11px] text-slate-700" onClick={(e) => e.stopPropagation()} />
            <span role="button" tabIndex={0} onClick={(e) => { e.stopPropagation(); if (onTargetChange) onTargetChange(tempTarget); setEditing(false); }} className="text-green-500 hover:text-green-700 text-sm cursor-pointer">✓</span>
            <span role="button" tabIndex={0} onClick={(e) => { e.stopPropagation(); setEditing(false); setTempTarget(target); }} className="text-red-400 hover:text-red-600 text-sm cursor-pointer">✗</span>
          </>
        ) : (
          <>
            <span>Target: {formatCurrency(target)}</span>
            <span role="button" tabIndex={0} onClick={(e) => { e.stopPropagation(); setEditing(true); }} className="text-slate-400 hover:text-blue-500 text-xs cursor-pointer">✎</span>
            <span className="ml-auto font-bold text-slate-600">{pct}%</span>
          </>
        )}
      </div>
      <div className="mt-1 h-2 w-full rounded-full bg-slate-100">
        <div className={`h-2 rounded-full ${barColor}`} style={{ width: `${barPct}%` }} />
      </div>
    </div>
  );
};

// ─── Heatmap Component ───────────────────────────────────────────────────────
const HeatmapGrid = ({ data }) => {
  if (!data || data.length === 0) return null;
  const maxVal = Math.max(...data.flat(), 1);

  const getColor = (val) => {
    if (val === 0) return "bg-slate-50";
    const intensity = val / maxVal;
    if (intensity < 0.2) return "bg-blue-50";
    if (intensity < 0.4) return "bg-blue-100";
    if (intensity < 0.6) return "bg-blue-200";
    if (intensity < 0.8) return "bg-blue-400";
    return "bg-blue-600";
  };

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[600px]">
        <div className="mb-1 flex">
          <div className="w-10" />
          {HEATMAP_HOURS.filter((_, i) => i % 4 === 0).map((h) => (
            <div key={h} className="flex-1 text-center text-[10px] text-slate-400">
              {h.toString().padStart(2, "0")}
            </div>
          ))}
        </div>
        {HEATMAP_DAYS.map((day, dayIdx) => (
          <div key={day} className="mb-0.5 flex items-center">
            <div className="w-10 text-[10px] text-slate-500">{day}</div>
            <div className="flex flex-1 gap-0.5">
              {HEATMAP_HOURS.map((hour) => {
                const val = data[dayIdx] ? data[dayIdx][hour] || 0 : 0;
                return (
                  <div
                    key={hour}
                    className={`h-4 flex-1 rounded-sm ${getColor(val)}`}
                    title={`${day} ${hour}:00 — ${val} orders`}
                  />
                );
              })}
            </div>
          </div>
        ))}
        <div className="mt-2 flex items-center justify-end gap-1 text-[10px] text-slate-400">
          <span>Low</span>
          {["bg-slate-50", "bg-blue-50", "bg-blue-100", "bg-blue-200", "bg-blue-400", "bg-blue-600"].map((c) => (
            <div key={c} className={`h-3 w-3 rounded-sm ${c}`} />
          ))}
          <span>High</span>
        </div>
      </div>
    </div>
  );
};

// ─── Donut Gauge (Ticket Size) ───────────────────────────────────────────────
const DonutGauge = ({ value, min = 0, max = 500 }) => {
  const pct = Math.min(((value - min) / (max - min)) * 100, 100);
  const circumference = 2 * Math.PI * 60;
  const dashOffset = circumference - (pct / 100) * circumference * 0.75; // 270° arc
  return (
    <div className="flex flex-col items-center">
      <svg width="180" height="160" viewBox="0 0 180 160">
        <circle
          cx="90" cy="90" r="60"
          fill="none" stroke="#e2e8f0" strokeWidth="14"
          strokeDasharray={`${circumference * 0.75} ${circumference * 0.25}`}
          strokeLinecap="round"
          transform="rotate(135 90 90)"
        />
        <circle
          cx="90" cy="90" r="60"
          fill="none" stroke="#0d9488" strokeWidth="14"
          strokeDasharray={`${circumference * 0.75} ${circumference * 0.25}`}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          transform="rotate(135 90 90)"
        />
        <text x="90" y="78" textAnchor="middle" fill="#94a3b8" fontSize="10">Ticket</text>
        <text x="90" y="98" textAnchor="middle" fill="#1e293b" fontSize="16" fontWeight="800">
          {formatCurrency(value)}
        </text>
        <text x="90" y="114" textAnchor="middle" fill="#94a3b8" fontSize="9">Avg Ticket Size</text>
        <text x="20" y="152" textAnchor="start" fill="#cbd5e1" fontSize="9">R 0</text>
        <text x="90" y="152" textAnchor="middle" fill="#cbd5e1" fontSize="9">Target</text>
        <text x="160" y="152" textAnchor="end" fill="#cbd5e1" fontSize="9">R {max}</text>
      </svg>
    </div>
  );
};

// ─── Store Multi-Select Dropdown ─────────────────────────────────────────────
const StoreDropdown = ({ franchises, selected, onChange }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handleClick = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const grouped = franchises.reduce((acc, f) => {
    const brand = f.brandName || f.name || "Other";
    if (!acc[brand]) acc[brand] = [];
    acc[brand].push(f);
    return acc;
  }, {});

  const toggleStore = (id) => {
    const next = selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id];
    onChange(next);
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
      >
        <Store size={13} />
        Stores <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold">{selected.length}</span>
        <ChevronDown size={12} />
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-3 shadow-xl">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-800">Select Stores</span>
            <div className="flex gap-2 text-xs">
              <button type="button" onClick={() => onChange(franchises.map((f) => f.id))} className="text-blue-600 hover:underline">All</button>
              <span className="text-slate-300">|</span>
              <button type="button" onClick={() => onChange([])} className="text-blue-600 hover:underline">None</button>
            </div>
          </div>
          <div className="max-h-64 overflow-y-auto">
            {Object.entries(grouped).map(([brand, stores]) => (
              <div key={brand} className="mb-2">
                <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-amber-600">{brand}</div>
                {stores.map((s) => (
                  <label key={s.id} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 hover:bg-slate-50">
                    <input
                      type="checkbox"
                      checked={selected.includes(s.id)}
                      onChange={() => toggleStore(s.id)}
                      className="h-3.5 w-3.5 rounded border-slate-300"
                    />
                    <span className="text-sm text-slate-700">{s.name}</span>
                  </label>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Custom Date Range Dropdown ──────────────────────────────────────────────
const CustomDateDropdown = ({ open, onClose, onApply }) => {
  const [step, setStep] = useState(1);
  const [compareEnabled, setCompareEnabled] = useState(true);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [currentMonth, setCurrentMonth] = useState(new Date(2026, 3, 1));

  if (!open) return null;

  const monthNames = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  const getDaysInMonth = (date) => new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  const getFirstDayOfMonth = (date) => new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  const nextMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1);

  const selectDate = (dateStr) => {
    if (!startDate || (startDate && endDate)) { setStartDate(dateStr); setEndDate(""); return; }
    if (dateStr < startDate) { setEndDate(startDate); setStartDate(dateStr); return; }
    setEndDate(dateStr);
  };

  const renderMonth = (monthDate) => {
    const daysInMonth = getDaysInMonth(monthDate);
    const firstDay = getFirstDayOfMonth(monthDate);
    const days = [];
    for (let i = 0; i < firstDay; i++) {
      const prevMonthDays = getDaysInMonth(new Date(monthDate.getFullYear(), monthDate.getMonth() - 1, 1));
      days.push(<span key={`prev-${i}`} className="py-1 text-center text-sm text-slate-300">{prevMonthDays - firstDay + i + 1}</span>);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${monthDate.getFullYear()}-${String(monthDate.getMonth() + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const isSelected = dateStr === startDate || dateStr === endDate;
      const isInRange = startDate && endDate && dateStr > startDate && dateStr < endDate;
      days.push(<button key={dateStr} type="button" onClick={() => selectDate(dateStr)} className={`h-7 rounded-full text-sm transition ${isSelected ? "bg-slate-900 font-semibold text-white" : isInRange ? "bg-slate-100 text-slate-900" : "text-slate-700 hover:bg-slate-100"}`}>{d}</button>);
    }
    return days;
  };

  const handleNext = () => { if (startDate && endDate) setStep(2); };
  const handleApply = () => { if (!startDate || !endDate) return; onApply(startDate, endDate); onClose(); };

  return (
    <div className="absolute right-0 top-full z-50 mt-3 w-[670px] rounded-xl border border-slate-200 bg-white p-5 shadow-2xl">
      <div className="mb-4 flex items-center gap-3">
        <div className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${step === 1 ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-400"}`}>1</div>
        <span className={`text-sm font-semibold ${step === 1 ? "text-blue-700" : "text-slate-400"}`}>Select Prior Period</span>
        <span className="text-xl text-slate-300">→</span>
        <div className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${step === 2 ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-400"}`}>2</div>
        <span className={`text-sm font-semibold ${step === 2 ? "text-blue-700" : "text-slate-400"}`}>Select Current Period</span>
        <span className="ml-auto text-xs text-slate-400">Step {step} of 2</span>
      </div>
      <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-4">
        <button type="button" onClick={() => setCompareEnabled((v) => !v)} className="flex items-center gap-3">
          <span className={`relative h-6 w-10 rounded-full transition ${compareEnabled ? "bg-slate-900" : "bg-slate-300"}`}>
            <span className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition ${compareEnabled ? "left-5" : "left-1"}`} />
          </span>
          <span className="text-sm font-medium text-slate-700">Compare with another period</span>
        </button>
        <span className="text-xs text-slate-400">{compareEnabled ? "Comparison on" : "Comparison off"}</span>
      </div>
      <p className="mb-4 text-xs text-slate-500">Choose the start and end dates for your prior comparison period. Only historical dates are selectable.</p>
      <div className="mb-5 grid grid-cols-2 gap-8">
        <div>
          <div className="mb-3 flex items-center justify-between">
            <button type="button" onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))} className="text-2xl leading-none text-slate-600 hover:text-slate-900">‹</button>
            <span className="text-base font-semibold text-slate-900">{monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}</span>
            <span className="w-4" />
          </div>
          <div className="grid grid-cols-7 gap-1 text-center">
            {["Su","Mo","Tu","We","Th","Fr","Sa"].map((d) => <span key={d} className="pb-1 text-xs font-medium text-slate-400">{d}</span>)}
            {renderMonth(currentMonth)}
          </div>
        </div>
        <div>
          <div className="mb-3 flex items-center justify-between">
            <span className="w-4" />
            <span className="text-base font-semibold text-slate-900">{monthNames[nextMonth.getMonth()]} {nextMonth.getFullYear()}</span>
            <button type="button" onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))} className="text-2xl leading-none text-slate-600 hover:text-slate-900">›</button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center">
            {["Su","Mo","Tu","We","Th","Fr","Sa"].map((d) => <span key={d} className="pb-1 text-xs font-medium text-slate-400">{d}</span>)}
            {renderMonth(nextMonth)}
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between border-t border-slate-100 pt-4">
        <p className="text-xs text-blue-500">Select a start and end date</p>
        <div className="flex gap-3">
          <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm text-slate-600 hover:bg-slate-50">Cancel</button>
          {step === 1 ? (
            <button type="button" onClick={handleNext} disabled={!startDate || !endDate} className="rounded-lg bg-slate-200 px-4 py-2 text-sm font-semibold text-slate-500 disabled:opacity-70 enabled:bg-blue-600 enabled:text-white enabled:hover:bg-blue-700">Next</button>
          ) : (
            <button type="button" onClick={handleApply} disabled={!startDate || !endDate} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 hover:bg-blue-700">Apply</button>
          )}
        </div>
      </div>
    </div>
  );
};

// ─── Conversion Funnel ───────────────────────────────────────────────────────
const ConversionFunnel = ({ data }) => {
  if (!data || data.length === 0) return <div className="py-8 text-center text-slate-400">No funnel data</div>;
  const maxVal = data[0]?.value || 1;
  const colors = ["bg-blue-500", "bg-blue-400", "bg-amber-400", "bg-amber-500", "bg-green-500"];

  return (
    <div className="flex flex-col items-center gap-2">
      {data.map((step, i) => {
        const widthPct = Math.max((step.value / maxVal) * 100, 20);
        const dropoff = i > 0 ? (((data[i - 1].value - step.value) / data[i - 1].value) * -100).toFixed(1) : null;
        return (
          <div key={step.label} className="w-full text-center">
            <div className={`mx-auto rounded-lg ${colors[i % colors.length]} py-2 text-sm font-bold text-white`} style={{ width: `${widthPct}%` }}>
              {formatNumber(step.value)}
            </div>
            <div className="mt-0.5 text-xs text-slate-600">{step.label}</div>
            {dropoff && <div className="text-[10px] text-red-400">{dropoff}%</div>}
          </div>
        );
      })}
    </div>
  );
};

// ─── Promotion Data ──────────────────────────────────────────────────────────
const PROMOTIONS = [
  { name: "Combo Meal Deal", status: "ACTIVE", roi: 310, spend: "R 6 800", revenue: "R 27 880", orders: 520, funnel: [9800, 4900, 2100, 980, 520] },
  { name: "Summer Sizzler Special", status: "ACTIVE", roi: 245, spend: "R 12 500", revenue: "R 43 125", orders: 892, funnel: [11800, 6500, 3300, 1700, 892] },
  { name: "Free Delivery Friday", status: "ACTIVE", roi: 180, spend: "R 8 400", revenue: "R 23 520", orders: 645, funnel: [10200, 5200, 2600, 1200, 645] },
  { name: "Flash Sale 24h", status: "ENDED", roi: 95, spend: "R 5 600", revenue: "R 10 920", orders: 380, funnel: [7200, 3100, 1450, 710, 380] },
  { name: "Winter Warm-Up", status: "ENDED", roi: -15, spend: "R 15 200", revenue: "R 12 920", orders: 410, review: true, funnel: [6100, 2300, 970, 620, 410] },
];

// ─── Main Dashboard Component ────────────────────────────────────────────────
const AnalyticsDashboardPage = () => {
  const { user } = useAuth();
  const effectiveRole = (user?.role || authStorage.get("role") || "").toUpperCase();
  const isManager = effectiveRole === "STOREMANAGER";

  const [selectedDays, setSelectedDays] = useState(30);
  const [customRange, setCustomRange] = useState(null);
  const [showCustomDropdown, setShowCustomDropdown] = useState(false);
  const customDateRef = useRef(null);
  const [activeSection, setActiveSection] = useState("sales");
  const [summary, setSummary] = useState(null);
  const [salesData, setSalesData] = useState(null);
  const [ordersData, setOrdersData] = useState(null);
  const [ticketData, setTicketData] = useState(null);
  const [cancelData, setCancelData] = useState(null);
  const [promoData, setPromoData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [franchises, setFranchises] = useState([]);
  const [selectedStores, setSelectedStores] = useState([]);
  const [selectedPromotion, setSelectedPromotion] = useState(PROMOTIONS[0]);
  const [ticketTarget, setTicketTarget] = useState(120);
  const [showExportMenu, setShowExportMenu] = useState(false);

  // ─── Export Functions ────────────────────────────────────────────────────
  const exportCSV = () => {
    const rows = [["Metric", "Value", "Change %", "Period"]];
    if (summary) {
      rows.push(["Sales", summary.sales?.value || 0, summary.sales?.change || 0, `Last ${selectedDays} days`]);
      rows.push(["Order Volume", summary.orderVolume?.value || 0, summary.orderVolume?.change || 0, `Last ${selectedDays} days`]);
      rows.push(["Ticket Size", summary.ticketSize?.value || 0, summary.ticketSize?.change || 0, `Last ${selectedDays} days`]);
      rows.push(["Cancelled Orders", summary.cancelledOrders?.count || 0, summary.cancelledOrders?.change || 0, `Last ${selectedDays} days`]);
      rows.push(["Cancellation Rate %", summary.cancelledOrders?.rate || 0, "", `Last ${selectedDays} days`]);
    }
    if (salesData?.dailyTrend) {
      rows.push([]);
      rows.push(["Date", "Daily Sales"]);
      salesData.dailyTrend.forEach((d) => rows.push([d.date, d.sales]));
    }
    if (ordersData?.dailyVolume) {
      rows.push([]);
      rows.push(["Date", "Daily Orders"]);
      ordersData.dailyVolume.forEach((d) => rows.push([d.date, d.count]));
    }
    if (promoData?.promotions) {
      rows.push([]);
      rows.push(["Promotion", "Status", "ROI %", "Revenue", "Redemptions"]);
      promoData.promotions.forEach((p) => rows.push([p.name, p.status, p.roi, p.revenue, p.redemptions]));
    }

    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `analytics-dashboard-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportPDF = async () => {
  const PAGE_WIDTH_PX = 794;
  const PAGE_HEIGHT_PX = 1123;

  const escapeHtml = (value) =>
    String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");

  const money = (value, decimals = 2) =>
    `R ${Number(value || 0).toLocaleString("en-ZA", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })}`;

  const number = (value) => Number(value || 0).toLocaleString("en-ZA");

  const compactMoney = (value) => {
    const num = Number(value || 0);
    if (num >= 1000) return `R${(num / 1000).toFixed(1)}k`;
    return `R${num.toFixed(0)}`;
  };

  const formatDateLong = (date) =>
    new Date(date).toLocaleDateString("en-ZA", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

  const formatGeneratedAt = () => {
    const d = new Date();

    const date = d.toLocaleDateString("en-ZA", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    const time = d.toLocaleTimeString("en-ZA", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });

    return `${date} at ${time} SAST`;
  };

  const getCurrentPeriod = () => {
    if (customRange?.start && customRange?.end) {
      return {
        start: new Date(customRange.start),
        end: new Date(customRange.end),
      };
    }

    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - Number(selectedDays || 7) + 1);

    return { start, end };
  };

  const getPriorPeriod = () => {
    const { start, end } = getCurrentPeriod();
    const days =
      Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;

    const priorEnd = new Date(start);
    priorEnd.setDate(priorEnd.getDate() - 1);

    const priorStart = new Date(priorEnd);
    priorStart.setDate(priorStart.getDate() - days + 1);

    return { start: priorStart, end: priorEnd };
  };

  const getPeriodLabel = () => {
    const { start, end } = getCurrentPeriod();
    return `${formatDateLong(start)} - ${formatDateLong(end)}`;
  };

  const getPriorPeriodLabel = () => {
    const { start, end } = getPriorPeriod();
    return `${formatDateLong(start)} - ${formatDateLong(end)}`;
  };

  const getShortPeriodLabel = ({ prior = false } = {}) => {
    const period = prior ? getPriorPeriod() : getCurrentPeriod();

    const start = period.start.toLocaleDateString("en-ZA", {
      day: "numeric",
      month: "short",
    });

    const end = period.end.toLocaleDateString("en-ZA", {
      day: "numeric",
      month: "short",
    });

    return `${start} - ${end}`;
  };

  const getRoleLabel = () => {
    const roleMap = {
      ADMINISTRATOR: "Administrator",
      STOREOWNER: "Franchise Owner",
      STOREMANAGER: "Store Manager",
    };

    return roleMap[effectiveRole] || effectiveRole || "User";
  };

  const getGeneratedByLabel = () => {
    const name =
      user?.fullName ||
      user?.name ||
      user?.username ||
      user?.email ||
      "System User";

    return `${name} (${getRoleLabel()})`;
  };

  const getSelectedFranchises = () => {
    if (effectiveRole === "STOREMANAGER") {
      return [
        {
          id: user?.franchiseId || user?.storeId || "manager-store",
          name: user?.storeName || user?.franchiseName || "My Store",
          brandName: user?.brandName || user?.franchiseName || "Restaurant",
        },
      ];
    }

    if (Array.isArray(selectedStores) && selectedStores.length > 0) {
      return franchises.filter((f) => selectedStores.includes(f.id));
    }

    return franchises || [];
  };

  const getReportName = () => {
    if (effectiveRole === "STOREMANAGER") {
      return user?.franchiseName || user?.brandName || user?.storeName || "Restaurant";
    }

    const selected = getSelectedFranchises();

    if (selected.length === 1) {
      return (
        selected[0]?.brandName ||
        selected[0]?.brand ||
        selected[0]?.franchiseName ||
        selected[0]?.name ||
        "Restaurant"
      );
    }

    if (selected.length > 1) {
      const brands = [
        ...new Set(
          selected.map(
            (s) => s.brandName || s.brand || s.franchiseName || s.name || "Restaurant"
          )
        ),
      ];

      if (brands.length === 1) return brands[0];
      return `${brands.length} Brands Report`;
    }

    return user?.companyName || user?.franchiseName || "Restaurant Group";
  };

  const getBrandStoreMap = () => {
    const selected = getSelectedFranchises();

    return selected.reduce((acc, store) => {
      const brand =
        store.brandName ||
        store.brand ||
        store.franchiseName ||
        store.name ||
        "Restaurant";

      const storeName = store.name || store.storeName || brand;

      if (!acc[brand]) acc[brand] = [];
      acc[brand].push(storeName);

      return acc;
    }, {});
  };

  const getStoresSummary = () => {
    const selected = getSelectedFranchises();
    const brands = Object.keys(getBrandStoreMap());

    if (!selected.length) return "All stores";

    return `${selected.length} store${selected.length === 1 ? "" : "s"} across ${
      brands.length
    } brand${brands.length === 1 ? "" : "s"}`;
  };

  const getHealthBadge = (rate) => {
    const r = Number(rate || 0);
    if (r < 4) return { label: "GREEN", className: "badge-green" };
    if (r <= 8) return { label: "AMBER", className: "badge-amber" };
    return { label: "RED", className: "badge-red" };
  };

  const getHealthLongBadge = (rate) => {
    const r = Number(rate || 0);
    if (r < 4) {
      return {
        label: "GREEN - Healthy, below 4% threshold",
        className: "badge-green",
      };
    }
    if (r <= 8) {
      return {
        label: "AMBER - Warning, between 4% and 8%",
        className: "badge-amber",
      };
    }
    return {
      label: "RED - Critical, above 8% threshold",
      className: "badge-red",
    };
  };

  const WEEK_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  const toWeeklyBuckets = (arr, valueKey, mode = "sum") => {
    const buckets = WEEK_DAYS.map((day) => ({
      label: day,
      value: 0,
      count: 0,
    }));

    if (!Array.isArray(arr) || arr.length === 0) {
      return buckets.map(({ label, value }) => ({ label, value }));
    }

    arr.forEach((item, fallbackIndex) => {
      let index = fallbackIndex % 7;

      if (item?.date) {
        const date = new Date(item.date);
        if (!Number.isNaN(date.getTime())) {
          const jsDay = date.getDay();
          index = jsDay === 0 ? 6 : jsDay - 1;
        }
      }

      const value = Number(
        item?.[valueKey] ??
          item?.value ??
          item?.sales ??
          item?.count ??
          item?.avg ??
          item?.rate ??
          0
      );

      buckets[index].value += value;
      buckets[index].count += 1;
    });

    return buckets.map((bucket) => ({
      label: bucket.label,
      value:
        mode === "avg" && bucket.count > 0
          ? bucket.value / bucket.count
          : bucket.value,
    }));
  };

  const salesCurrent =
    salesData?.dailyTrend?.length > 0
      ? toWeeklyBuckets(salesData.dailyTrend, "sales")
      : [
          { label: "Mon", value: 42500 },
          { label: "Tue", value: 45100 },
          { label: "Wed", value: 48900 },
          { label: "Thu", value: 52300 },
          { label: "Fri", value: 58100 },
          { label: "Sat", value: 35500 },
          { label: "Sun", value: 30000 },
        ];

  const salesPrior =
    salesData?.priorTrend?.length > 0
      ? toWeeklyBuckets(salesData.priorTrend, "sales")
      : [
          { label: "Mon", value: 32500 },
          { label: "Tue", value: 35600 },
          { label: "Wed", value: 42000 },
          { label: "Thu", value: 47000 },
          { label: "Fri", value: 45500 },
          { label: "Sat", value: 38000 },
          { label: "Sun", value: 23000 },
        ];

  const orderDaily =
    ordersData?.dailyVolume?.length > 0
      ? toWeeklyBuckets(ordersData.dailyVolume, "count")
      : [
          { label: "Mon", value: 1120 },
          { label: "Tue", value: 1180 },
          { label: "Wed", value: 1250 },
          { label: "Thu", value: 1320 },
          { label: "Fri", value: 1480 },
          { label: "Sat", value: 1150 },
          { label: "Sun", value: 920 },
        ];

  const cancellationTrend =
    cancelData?.rateTrend?.length > 0
      ? toWeeklyBuckets(cancelData.rateTrend, "rate", "avg")
      : [
          { label: "Mon", value: 2.8 },
          { label: "Tue", value: 3.1 },
          { label: "Wed", value: 3.5 },
          { label: "Thu", value: 2.9 },
          { label: "Fri", value: 3.8 },
          { label: "Sat", value: 3.0 },
          { label: "Sun", value: 2.5 },
        ];

  const reportName = getReportName();
  const generatedAt = formatGeneratedAt();
  const reportPeriod = getPeriodLabel();
  const priorPeriod = getPriorPeriodLabel();
  const supportEmail = user?.supportEmail || "support@easyeats.co.za";
  const brandStoreMap = getBrandStoreMap();

  const salesValue = Number(summary?.sales?.value || 0);
  const orderVolumeValue = Number(summary?.orderVolume?.value || 0);
  const ticketSizeValue = Number(summary?.ticketSize?.value || 0);
  const cancelRateValue = Number(summary?.cancelledOrders?.rate || 0);
  const cancelCountValue = Number(summary?.cancelledOrders?.count || 0);

  const promoRoiValue = Number(promoData?.overallRoi || 0);
  const promoAdSpend = Number(promoData?.totalAdSpend || 0);
  const promoRevenue = Number(promoData?.totalRevenue || 0);

  const ticketAvg =
    Number(ticketData?.avgTicketSize || 0) || Number(summary?.ticketSize?.value || 0);
  const targetValue = Number(ticketTarget || 120);
  const ticketTargetPct = targetValue > 0 ? (ticketAvg / targetValue) * 100 : 0;

  const ticketCategories =
    ticketData?.categoryBreakdown?.length > 0
      ? ticketData.categoryBreakdown.map((cat) => ({
          category: cat.category || cat.name || "Category",
          avgTicket: Number(cat.avgTicket || cat.avg || 0),
          orders: Number(cat.orderCount || cat.orders || 0),
          contribution: Number(cat.contribution || 0),
        }))
      : [
          { category: "Burgers", avgTicket: 98.5, orders: 452, contribution: 35.2 },
          { category: "Pizza", avgTicket: 112, orders: 380, contribution: 28.1 },
          { category: "Sides", avgTicket: 45.2, orders: 312, contribution: 24.3 },
          { category: "Drinks", avgTicket: 28.5, orders: 156, contribution: 12.1 },
          { category: "Desserts", avgTicket: 55, orders: 89, contribution: 6.9 },
        ];

  const leaderboardRows =
    salesData?.leaderboard?.length > 0
      ? salesData.leaderboard.map((s, index) => ({
          rank: index + 1,
          store: s.store || s.name || s.storeName || "Store",
          brand: s.brand || s.brandName || s.franchiseName || "—",
          sales: Number(s.sales || s.value || 0),
          share: Number(s.share || s.percentage || 0),
          trend: Number(s.trend || s.change || 0) >= 0 ? "↑" : "↓",
        }))
      : [
          {
            rank: 1,
            store: "Sandton City",
            brand: "BurgerCraft",
            sales: 87890,
            share: 28.1,
            trend: "↑",
          },
          {
            rank: 2,
            store: "Melrose Arch",
            brand: "BurgerCraft",
            sales: 78450,
            share: 25.1,
            trend: "↑",
          },
          {
            rank: 3,
            store: "Rosebank Mall",
            brand: "BurgerCraft",
            sales: 72120,
            share: 23.1,
            trend: "↓",
          },
          {
            rank: 4,
            store: "Gateway Theatre",
            brand: "PizzaFire",
            sales: 45300,
            share: 14.5,
            trend: "↑",
          },
          {
            rank: 5,
            store: "Canal Walk",
            brand: "PizzaFire",
            sales: 28690,
            share: 9.2,
            trend: "↓",
          },
        ];

  const promotions =
    promoData?.promotions?.length > 0
      ? promoData.promotions
      : PROMOTIONS;

  const promoRows = promotions.map((p) => {
    const rawSpend = p.adSpend ?? p.spend ?? 0;
    const rawRevenue = p.revenue ?? p.totalRevenue ?? 0;

    const parseMoney = (value) => {
      if (typeof value === "number") return value;
      return Number(String(value || "0").replace(/[^\d.-]/g, "")) || 0;
    };

    return {
      name: p.name || p.title || "Promotion",
      status: p.status || "ACTIVE",
      roi: Number(p.roi || p.roiPercentage || 0),
      spend: parseMoney(rawSpend),
      revenue: parseMoney(rawRevenue),
      orders: Number(p.redemptions || p.orders || p.orderCount || 0),
    };
  });

  const selectedPromo = selectedPromotion || promotions[0] || PROMOTIONS[0];
  const funnelValues = Array.isArray(selectedPromo?.funnel)
    ? selectedPromo.funnel
    : [15200, 7850, 3420, 1890, 892];

  const byParty = cancelData?.byParty || {};
  const customerCancels = Number(byParty.customer || byParty.Customer || 0);
  const restaurantCancels = Number(byParty.restaurant || byParty.Restaurant || 0);
  const unknownCancels = Number(byParty.unknown || byParty.Unknown || 0);
  const totalCancels =
    customerCancels + restaurantCancels + unknownCancels || cancelCountValue || 1;

  const deltaClass = (value) => (Number(value || 0) >= 0 ? "up" : "down");
  const deltaArrow = (value) => (Number(value || 0) >= 0 ? "↑" : "↓");
  const deltaSign = (value) => (Number(value || 0) >= 0 ? "+" : "");

  const healthBadge = getHealthBadge(cancelRateValue);
  const healthLongBadge = getHealthLongBadge(cancelRateValue);

  const chartPoints = (data, width, height, options = {}) => {
    const {
      xStart = 80,
      xEnd = 620,
      yTop = 15,
      yBottom = 165,
      maxValue,
      minValue = 0,
    } = options;

    const values = data.map((d) => Number(d.value || 0));
    const max = maxValue || Math.max(...values, 1) * 1.15;
    const range = max - minValue || 1;

    return data.map((d, i) => {
      const x = xStart + ((xEnd - xStart) / Math.max(data.length - 1, 1)) * i;
      const y =
        yBottom -
        ((Number(d.value || 0) - minValue) / range) * (yBottom - yTop);

      return {
        ...d,
        x,
        y,
      };
    });
  };

  const linePath = (points) =>
    points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");

  const polylinePoints = (points) => points.map((p) => `${p.x},${p.y}`).join(" ");

  const renderSalesChart = () => {
    const max = Math.max(
      ...salesCurrent.map((d) => d.value),
      ...salesPrior.map((d) => d.value),
      60000
    );

    const roundedMax = Math.ceil(max / 10000) * 10000;
    const yLabels = [
      roundedMax,
      roundedMax * 0.83,
      roundedMax * 0.66,
      roundedMax * 0.5,
      roundedMax * 0.33,
    ];

    const currentPoints = chartPoints(salesCurrent, 642, 200, {
      yTop: 15,
      yBottom: 165,
      maxValue: roundedMax,
    });

    const priorPoints = chartPoints(salesPrior, 642, 200, {
      yTop: 15,
      yBottom: 165,
      maxValue: roundedMax,
    });

    return `
      <div class="chart-area">
        <svg width="642" height="200" viewBox="0 0 642 200">
          <g stroke="#f1f5f9" stroke-width="1">
            <line x1="50" y1="15" x2="620" y2="15"></line>
            <line x1="50" y1="55" x2="620" y2="55"></line>
            <line x1="50" y1="95" x2="620" y2="95"></line>
            <line x1="50" y1="135" x2="620" y2="135"></line>
            <line x1="50" y1="165" x2="620" y2="165"></line>
          </g>

          <g fill="#718096" font-size="8pt" text-anchor="end" font-family="Arial,sans-serif">
            ${yLabels
              .map((v, i) => {
                const ys = [20, 60, 100, 140, 170];
                return `<text x="45" y="${ys[i]}">R${Math.round(v / 1000)}k</text>`;
              })
              .join("")}
          </g>

          <g fill="#718096" font-size="9pt" text-anchor="middle" font-family="Arial,sans-serif">
            ${currentPoints
              .map((p) => `<text x="${p.x}" y="192">${escapeHtml(p.label)}</text>`)
              .join("")}
          </g>

          <polyline fill="none" stroke="#1a365d" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="${polylinePoints(
            currentPoints
          )}"></polyline>

          <polyline fill="none" stroke="#94a3b8" stroke-width="2" stroke-dasharray="6,4" stroke-linecap="round" points="${polylinePoints(
            priorPoints
          )}"></polyline>

          <g fill="#1a365d">
            ${currentPoints
              .map((p) => `<circle cx="${p.x}" cy="${p.y}" r="4"></circle>`)
              .join("")}
          </g>

          <g fill="#94a3b8">
            ${priorPoints
              .map((p) => `<circle cx="${p.x}" cy="${p.y}" r="3"></circle>`)
              .join("")}
          </g>

          <g fill="#1a365c" font-size="8pt" font-weight="bold" text-anchor="middle" font-family="Arial,sans-serif">
            ${currentPoints
              .map(
                (p) =>
                  `<text x="${p.x}" y="${p.y - 7}">${escapeHtml(
                    compactMoney(p.value)
                  )}</text>`
              )
              .join("")}
          </g>
        </svg>

        <div class="chart-legend">
          <div class="legend-row"><div class="legend-solid"></div><span>Current Period (${escapeHtml(
            getShortPeriodLabel()
          )})</span></div>
          <div class="legend-row"><div class="legend-dashed"></div><span>Prior Period (${escapeHtml(
            getShortPeriodLabel({ prior: true })
          )})</span></div>
        </div>
      </div>
    `;
  };

  const renderOrderChart = () => {
    const max = Math.max(...orderDaily.map((d) => d.value), 1);
    const roundedMax = Math.max(4, Math.ceil(max / 4) * 4);

    const points = orderDaily.map((d, i) => {
      const x = 80 + 90 * i;
      const barHeight = (Number(d.value || 0) / roundedMax) * 110;
      const y = 125 - barHeight;

      return {
        ...d,
        x,
        y,
        barHeight,
      };
    });

    const yLabels = [
      roundedMax,
      roundedMax * 0.75,
      roundedMax * 0.5,
      roundedMax * 0.25,
    ];

    return `
      <div class="chart-area">
        <svg width="642" height="150" viewBox="0 0 642 150">
          <g stroke="#f1f5f9" stroke-width="1">
            <line x1="50" y1="15" x2="620" y2="15"></line>
            <line x1="50" y1="55" x2="620" y2="55"></line>
            <line x1="50" y1="95" x2="620" y2="95"></line>
            <line x1="50" y1="125" x2="620" y2="125"></line>
          </g>

          <g fill="#718096" font-size="8pt" text-anchor="end" font-family="Arial,sans-serif">
            ${yLabels
              .map((v, i) => {
                const ys = [20, 60, 100, 130];
                return `<text x="45" y="${ys[i]}">${escapeHtml(
                  number(Math.round(v))
                )}</text>`;
              })
              .join("")}
          </g>

          <g fill="#718096" font-size="9pt" text-anchor="middle" font-family="Arial,sans-serif">
            ${points
              .map((p) => `<text x="${p.x}" y="145">${escapeHtml(p.label)}</text>`)
              .join("")}
          </g>

          ${points
            .map(
              (p) =>
                `<rect x="${p.x - 16}" y="${p.y}" width="32" height="${p.barHeight}" fill="#1a365d" rx="3"></rect>`
            )
            .join("")}

          <g fill="#1a202c" font-size="8pt" font-weight="bold" text-anchor="middle" font-family="Arial,sans-serif">
            ${points
              .map(
                (p) =>
                  `<text x="${p.x}" y="${p.y - 5}">${escapeHtml(
                    number(Math.round(p.value))
                  )}</text>`
              )
              .join("")}
          </g>
        </svg>
      </div>
    `;
  };

  const renderHeatmap = () => {
    const heatmap = Array.isArray(ordersData?.heatmap) ? ordersData.heatmap : [];
    const flatValues = heatmap.flat().map((v) => Number(v || 0));
    const max = Math.max(...flatValues, 1);

    const rows = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const hours = [0, 4, 8, 12, 16, 20];

    const opacityFor = (value) => {
      const intensity = Number(value || 0) / max;
      if (intensity <= 0) return { fill: "#e2e8f0", opacity: 1 };
      if (intensity < 0.2) return { fill: "#1a365d", opacity: 0.18 };
      if (intensity < 0.4) return { fill: "#1a365d", opacity: 0.3 };
      if (intensity < 0.6) return { fill: "#1a365d", opacity: 0.45 };
      if (intensity < 0.8) return { fill: "#1a365d", opacity: 0.7 };
      return { fill: "#1a365d", opacity: 0.95 };
    };

    return `
      <div style="font-size:9pt; font-weight:bold; color:#4a5568; margin:10px 0 6px;">
        Hourly x Day-of-Week Heatmap
      </div>

      <div class="chart-area">
        <svg width="642" height="170" viewBox="0 0 642 170">
          <g fill="#718096" font-size="8pt" text-anchor="middle" font-family="Arial,sans-serif">
            ${hours
              .map(
                (h, i) =>
                  `<text x="${130 + i * 90}" y="14">${String(h).padStart(
                    2,
                    "0"
                  )}</text>`
              )
              .join("")}
          </g>

          <g fill="#718096" font-size="8pt" text-anchor="end" font-family="Arial,sans-serif">
            ${rows
              .map((day, i) => `<text x="55" y="${42 + i * 25}">${day}</text>`)
              .join("")}
          </g>

          ${rows
            .map((_, rowIndex) =>
              hours
                .map((hour, colIndex) => {
                  const value =
                    heatmap?.[rowIndex + 1]?.[hour] ??
                    heatmap?.[rowIndex]?.[hour] ??
                    0;

                  const color = opacityFor(value);

                  return `<rect x="${85 + colIndex * 93}" y="${
                    28 + rowIndex * 24
                  }" width="82" height="${
                    rowIndex === rows.length - 1 ? 16 : 20
                  }" fill="${color.fill}" opacity="${color.opacity}" rx="2"></rect>`;
                })
                .join("")
            )
            .join("")}
        </svg>
      </div>
    `;
  };

  const renderGauge = () => {
    const pct = ticketTargetPct;
    const clamped = Math.max(0, Math.min(pct / 100, 1));

    const startX = 30;
    const startY = 140;
    const cx = 150;
    const cy = 140;
    const radius = 120;

    const angle = Math.PI - clamped * Math.PI;
    const endX = cx + Math.cos(angle) * radius;
    const endY = cy - Math.sin(angle) * radius;

    const largeArc = clamped > 0.5 ? 1 : 0;

    return `
      <svg width="300" height="160" viewBox="0 0 300 160">
        <path d="M 30 140 A 120 120 0 0 1 270 140" fill="none" stroke="#e2e8f0" stroke-width="22" stroke-linecap="round"></path>
        <path d="M ${startX} ${startY} A ${radius} ${radius} 0 ${largeArc} 1 ${endX} ${endY}" fill="none" stroke="#1a365d" stroke-width="22" stroke-linecap="round"></path>
        <circle cx="${endX}" cy="${endY}" r="6" fill="#2d7d32"></circle>
        <text x="150" y="132" text-anchor="middle" font-size="28pt" font-weight="bold" fill="#1a202c" font-family="Arial,sans-serif">${pct.toFixed(
          1
        )}%</text>
        <text x="150" y="150" text-anchor="middle" font-size="8pt" fill="#718096" font-family="Arial,sans-serif">of ${escapeHtml(
          money(targetValue)
        )} target</text>
        <text x="30" y="155" text-anchor="start" font-size="7pt" fill="#718096" font-family="Arial,sans-serif">R0</text>
        <text x="270" y="155" text-anchor="end" font-size="7pt" fill="#718096" font-family="Arial,sans-serif">R${escapeHtml(
          String(targetValue)
        )}</text>
      </svg>
    `;
  };

  const renderCancellationChart = () => {
    const max = Math.max(8, ...cancellationTrend.map((d) => Number(d.value || 0))) * 1.08;

    const points = cancellationTrend.map((d, i) => {
      const x = 80 + 90 * i;
      const y = 130 - (Number(d.value || 0) / max) * 115;

      return {
        ...d,
        x,
        y,
      };
    });

    const thresholdY = (value) => 130 - (value / max) * 115;

    const areaPath = `${linePath(points)} L 620 130 L 80 130 Z`;

    return `
      <div class="chart-area">
        <svg width="642" height="140" viewBox="0 0 642 140">
          <g stroke="#f1f5f9" stroke-width="1">
            <line x1="50" y1="15" x2="620" y2="15"></line>
            <line x1="50" y1="45" x2="620" y2="45"></line>
            <line x1="50" y1="75" x2="620" y2="75"></line>
            <line x1="50" y1="105" x2="620" y2="105"></line>
          </g>

          <line x1="50" y1="${thresholdY(
            8
          )}" x2="620" y2="${thresholdY(
      8
    )}" stroke="#DC2626" stroke-width="1" stroke-dasharray="4,3" opacity="0.5"></line>

          <line x1="50" y1="${thresholdY(
            4
          )}" x2="620" y2="${thresholdY(
      4
    )}" stroke="#f59e0b" stroke-width="1" stroke-dasharray="4,3" opacity="0.5"></line>

          <g fill="#718096" font-size="7pt" text-anchor="end" font-family="Arial,sans-serif">
            <text x="45" y="${thresholdY(8) + 4}">8%</text>
            <text x="45" y="${thresholdY(4) + 4}">4%</text>
            <text x="45" y="${thresholdY(2) + 4}">2%</text>
          </g>

          <path d="${areaPath}" fill="#1a365d" opacity="0.12"></path>

          <polyline fill="none" stroke="#1a365d" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" points="${polylinePoints(
            points
          )}"></polyline>

          <g fill="#1a365d">
            ${points
              .map((p) => `<circle cx="${p.x}" cy="${p.y}" r="4"></circle>`)
              .join("")}
          </g>

          <g fill="#1a202c" font-size="8pt" font-weight="bold" text-anchor="middle" font-family="Arial,sans-serif">
            ${points
              .map((p) => `<text x="${p.x}" y="138">${escapeHtml(p.label)}</text>`)
              .join("")}
          </g>

          <g fill="#1a365d" font-size="7pt" font-weight="bold" text-anchor="middle" font-family="Arial,sans-serif">
            ${points
              .map(
                (p) =>
                  `<text x="${p.x}" y="${p.y - 10}">${Number(p.value || 0).toFixed(
                    1
                  )}%</text>`
              )
              .join("")}
          </g>

          <g font-size="7pt" text-anchor="start" font-family="Arial,sans-serif">
            <line x1="470" y1="18" x2="500" y2="18" stroke="#DC2626" stroke-width="1" stroke-dasharray="4,3"></line>
            <text x="505" y="22" fill="#DC2626">8% threshold</text>
            <line x1="470" y1="32" x2="500" y2="32" stroke="#f59e0b" stroke-width="1" stroke-dasharray="4,3"></line>
            <text x="505" y="36" fill="#92400e">4% threshold</text>
          </g>
        </svg>
      </div>
    `;
  };

  const renderFunnel = () => {
    const values = funnelValues;
    const labels = [
      ["Promotions Menu Opened", "views"],
      ["Promotion Selected", "views"],
      ["Meal Selected", "selections"],
      ["Confirmed & Checkout", "checkouts"],
    ];

    const polygons = [
      { points: "0,0 250,0 220,55 30,55", fill: "#1a365d", y: 28 },
      { points: "30,82 220,82 195,137 55,137", fill: "#2a5290", y: 110 },
      { points: "55,164 195,164 170,219 80,219", fill: "#3568a0", y: 192 },
      { points: "80,246 170,246 148,301 102,301", fill: "#4a7eb5", y: 274 },
    ];

    return `
      <div class="funnel-wrap">
        <svg width="250" height="350" viewBox="0 0 250 350">
          ${polygons
            .map((p, i) => {
              const value = Number(values[i] || 0);
              const previous = Number(values[i - 1] || 0);
              const drop =
                i > 0 && previous > 0
                  ? `↓ -${(((previous - value) / previous) * 100).toFixed(1)}%`
                  : "";

              const dropY = [72, 154, 236, 318][i];

              return `
                <polygon points="${p.points}" fill="${p.fill}"></polygon>
                <text x="125" y="${p.y}" text-anchor="middle" fill="#fff" font-size="9pt" font-weight="bold" font-family="Arial,sans-serif">${escapeHtml(
                labels[i][0]
              )}</text>
                <text x="125" y="${p.y + 14}" text-anchor="middle" fill="#fff" font-size="7pt" opacity="0.8" font-family="Arial,sans-serif">${escapeHtml(
                number(value)
              )} ${escapeHtml(labels[i][1])}</text>
                ${
                  i > 0
                    ? `<text x="125" y="${dropY}" text-anchor="middle" fill="#DC2626" font-size="8pt" font-weight="bold" font-family="Arial,sans-serif">${escapeHtml(
                        drop
                      )}</text>`
                    : ""
                }
              `;
            })
            .join("")}
        </svg>

        <div class="text-caption" style="margin-top:4px;">
          Payment Completed: <strong style="color:#1a202c;">${escapeHtml(
            number(values[4] || 0)
          )}</strong> purchases
        </div>
      </div>
    `;
  };

  const brandStoreHtml = Object.entries(brandStoreMap)
    .map(
      ([brand, stores]) =>
        `<div><span class="cover-brand-name">${escapeHtml(
          brand
        )}:</span>${escapeHtml(stores.join(", "))}</div>`
    )
    .join("");

  const leaderboardHtml = leaderboardRows
    .slice(0, 5)
    .map(
      (row) => `
        <tr>
          <td>${escapeHtml(row.rank)}</td>
          <td>${escapeHtml(row.store)}</td>
          <td>${escapeHtml(row.brand)}</td>
          <td class="num">${escapeHtml(money(row.sales))}</td>
          <td class="num">${escapeHtml(`${row.share}%`)}</td>
          <td class="ctr ${row.trend === "↑" ? "pos" : "neg"}">${row.trend}</td>
        </tr>
      `
    )
    .join("");

  const ticketCategoryHtml = ticketCategories
    .slice(0, 5)
    .map(
      (row) => `
        <tr>
          <td>${escapeHtml(row.category)}</td>
          <td class="num">${escapeHtml(money(row.avgTicket))}</td>
          <td class="num">${escapeHtml(number(row.orders))}</td>
          <td class="num">${escapeHtml(`${row.contribution}%`)}</td>
        </tr>
      `
    )
    .join("");

  const promoRowsHtml = promoRows
    .slice(0, 5)
    .map((row) => {
      const isNegative = row.roi < 0;
      const statusClass =
        String(row.status).toUpperCase() === "ACTIVE"
          ? "badge-active"
          : "badge-ended";

      return `
        <tr ${isNegative ? 'style="background:#fee2e2;"' : ""}>
          <td>${escapeHtml(row.name)}</td>
          <td class="ctr"><span class="badge ${statusClass}">${escapeHtml(
        row.status
      )}</span></td>
          <td class="num ${isNegative ? "neg" : "pos"}" style="font-weight:bold;">${escapeHtml(
        `${row.roi}%`
      )}</td>
          <td class="num">${escapeHtml(money(row.spend, 0))}</td>
          <td class="num">${escapeHtml(money(row.revenue, 0))}</td>
          <td class="num">${escapeHtml(number(row.orders))}</td>
        </tr>
      `;
    })
    .join("");

  const html = `
    <div id="analytics-pdf-root">
      <style>
        #analytics-pdf-root {
          position: fixed;
          left: -99999px;
          top: 0;
          width: ${PAGE_WIDTH_PX}px;
          background: #c8cdd5;
          font-family: Arial, Helvetica, sans-serif;
          color: #1a202c;
        }

        #analytics-pdf-root * {
          box-sizing: border-box;
        }

        #analytics-pdf-root .page {
          width: 794px;
          height: 1123px;
          background: #ffffff;
          position: relative;
          overflow: hidden;
          flex-shrink: 0;
        }

        #analytics-pdf-root .page-body {
          padding: 76px;
          height: 100%;
          position: relative;
        }

        #analytics-pdf-root .text-section {
          font-size: 14pt;
          font-weight: bold;
          color: #1a202c;
          text-transform: uppercase;
        }

        #analytics-pdf-root .text-body {
          font-size: 10pt;
          color: #1a202c;
          line-height: 1.5;
        }

        #analytics-pdf-root .text-caption {
          font-size: 9pt;
          color: #718096;
        }

        #analytics-pdf-root .page-header-bar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 1.5px solid #1a202c;
          padding-bottom: 8px;
          margin-bottom: 20px;
        }

        #analytics-pdf-root .header-title {
          font-size: 9pt;
          font-weight: bold;
          letter-spacing: 1.5px;
          color: #1a202c;
          text-transform: uppercase;
        }

        #analytics-pdf-root .header-page {
          font-size: 9pt;
          color: #1a202c;
          font-weight: bold;
        }

        #analytics-pdf-root .page-footer-bar {
          position: absolute;
          bottom: 24px;
          left: 76px;
          right: 76px;
          display: flex;
          justify-content: space-between;
          border-top: 1px solid #CBD5E1;
          padding-top: 8px;
          font-size: 8pt;
          color: #718096;
        }

        #analytics-pdf-root .section {
          margin-bottom: 20px;
        }

        #analytics-pdf-root .section-rule {
          border: none;
          border-top: 2px solid #1a202c;
          margin-top: 4px;
          margin-bottom: 12px;
        }

        #analytics-pdf-root .cover-page {
          background: linear-gradient(145deg, #1a365d 0%, #2c5282 50%, #3182ce 100%);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
        }

        #analytics-pdf-root .cover-content {
          text-align: center;
          color: #ffffff;
          padding: 0 80px;
          position: relative;
          z-index: 2;
        }

        #analytics-pdf-root .cover-logo-box {
          width: 72px;
          height: 72px;
          background: #ffffff;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 40px auto;
          box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        }

        #analytics-pdf-root .cover-brand {
          font-size: 28pt;
          font-weight: bold;
          letter-spacing: 6px;
          margin-bottom: 8px;
          text-transform: uppercase;
        }

        #analytics-pdf-root .cover-subtitle {
          font-size: 12pt;
          letter-spacing: 4px;
          opacity: 0.85;
          margin-bottom: 6px;
          text-transform: uppercase;
        }

        #analytics-pdf-root .cover-report-type {
          font-size: 10pt;
          letter-spacing: 3px;
          opacity: 0.7;
          margin-bottom: 48px;
          text-transform: uppercase;
        }

        #analytics-pdf-root .cover-meta {
          text-align: left;
          display: inline-block;
          font-size: 10pt;
          line-height: 2.2;
          opacity: 0.9;
        }

        #analytics-pdf-root .cover-meta-label {
          display: inline-block;
          width: 140px;
          text-align: right;
          padding-right: 14px;
          opacity: 0.55;
        }

        #analytics-pdf-root .cover-brands-section {
          margin-top: 28px;
          text-align: left;
          display: inline-block;
          font-size: 10pt;
          line-height: 2;
          opacity: 0.85;
        }

        #analytics-pdf-root .cover-brand-name {
          display: inline-block;
          width: 110px;
          text-align: right;
          padding-right: 14px;
          font-weight: bold;
          opacity: 0.8;
        }

        #analytics-pdf-root .cover-page-num {
          position: absolute;
          bottom: 40px;
          font-size: 9pt;
          opacity: 0.5;
          letter-spacing: 2px;
          width: 100%;
          text-align: center;
          color: #fff;
        }

        #analytics-pdf-root .cover-circle-lg {
          position: absolute;
          width: 380px;
          height: 380px;
          border: 1px solid rgba(255,255,255,0.06);
          border-radius: 50%;
          top: -120px;
          right: -100px;
        }

        #analytics-pdf-root .cover-circle-sm {
          position: absolute;
          width: 280px;
          height: 280px;
          border: 1px solid rgba(255,255,255,0.04);
          border-radius: 50%;
          bottom: -60px;
          left: -60px;
        }

        #analytics-pdf-root .kpi-row {
          display: flex;
          gap: 12px;
          margin-bottom: 10px;
        }

        #analytics-pdf-root .kpi-row-2 {
          max-width: 66%;
        }

        #analytics-pdf-root .kpi-card {
          flex: 1;
          border: 1px solid #e2e8f0;
          border-radius: 4px;
          padding: 14px 16px;
          background: #fafbfc;
        }

        #analytics-pdf-root .kpi-name {
          font-size: 8pt;
          font-weight: bold;
          color: #718096;
          text-transform: uppercase;
          letter-spacing: 1px;
          margin-bottom: 6px;
        }

        #analytics-pdf-root .kpi-figure {
          font-size: 18pt;
          font-weight: bold;
          color: #1a202c;
          margin-bottom: 6px;
        }

        #analytics-pdf-root .kpi-delta {
          font-size: 9pt;
          font-weight: bold;
        }

        #analytics-pdf-root .kpi-delta.up,
        #analytics-pdf-root .pos {
          color: #2d7d32;
        }

        #analytics-pdf-root .kpi-delta.down,
        #analytics-pdf-root .neg {
          color: #DC2626;
        }

        #analytics-pdf-root .badge {
          display: inline-block;
          padding: 2px 8px;
          border-radius: 10px;
          font-size: 7pt;
          font-weight: bold;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          vertical-align: middle;
          margin-left: 6px;
        }

        #analytics-pdf-root .badge-green {
          background: #dcfce7;
          color: #166534;
        }

        #analytics-pdf-root .badge-amber {
          background: #fef3c7;
          color: #92400e;
        }

        #analytics-pdf-root .badge-red {
          background: #fee2e2;
          color: #991b1b;
        }

        #analytics-pdf-root .badge-active {
          background: #dbeafe;
          color: #1e40af;
        }

        #analytics-pdf-root .badge-ended {
          background: #f3f4f6;
          color: #6b7280;
        }

        #analytics-pdf-root .chart-area {
          margin: 12px 0;
          text-align: center;
        }

        #analytics-pdf-root .chart-legend {
          display: flex;
          justify-content: center;
          gap: 24px;
          font-size: 9pt;
          color: #718096;
          margin-top: 6px;
        }

        #analytics-pdf-root .legend-row {
          display: flex;
          align-items: center;
          gap: 6px;
        }

        #analytics-pdf-root .legend-solid {
          width: 18px;
          height: 3px;
          background: #1e3a5f;
          border-radius: 2px;
        }

        #analytics-pdf-root .legend-dashed {
          width: 18px;
          height: 0;
          border-top: 2px dashed #94a3b8;
        }

        #analytics-pdf-root .data-table {
          width: 100%;
          border-collapse: separate;
          border-spacing: 0;
          font-size: 10pt;
          margin-top: 8px;
        }

        #analytics-pdf-root .data-table thead th {
          background: #E2E8F0;
          border-bottom: 2px solid #CBD5E1;
          padding: 8px 10px;
          text-align: left;
          font-weight: bold;
          color: #1a202c;
          font-size: 9pt;
        }

        #analytics-pdf-root .data-table tbody tr:nth-child(even) {
          background: #F8FAFC;
        }

        #analytics-pdf-root .data-table tbody tr:nth-child(odd) {
          background: #ffffff;
        }

        #analytics-pdf-root .data-table tbody td {
          padding: 7px 10px;
          border-bottom: 1px solid #f1f5f9;
          color: #1a202c;
          font-size: 10pt;
        }

        #analytics-pdf-root .data-table .num {
          text-align: right;
        }

        #analytics-pdf-root .data-table .ctr {
          text-align: center;
        }

        #analytics-pdf-root .gauge-wrap {
          display: flex;
          align-items: center;
          gap: 28px;
          margin: 12px 0;
        }

        #analytics-pdf-root .gauge-chart {
          flex-shrink: 0;
          text-align: center;
        }

        #analytics-pdf-root .funnel-wrap {
          display: flex;
          flex-direction: column;
          align-items: center;
          margin: 16px 0;
        }

        #analytics-pdf-root .cancel-stats-row {
          display: flex;
          gap: 40px;
          margin: 12px 0 16px 0;
        }

        #analytics-pdf-root .cancel-stat-block {
          line-height: 1.6;
        }

        #analytics-pdf-root .cancel-stat-label {
          font-size: 7pt;
          color: #718096;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        #analytics-pdf-root .cancel-stat-value {
          font-size: 20pt;
          font-weight: bold;
          color: #1a202c;
        }

        #analytics-pdf-root .cancel-detail {
          font-size: 10pt;
          line-height: 2;
          color: #1a202c;
          margin: 8px 0;
        }

        #analytics-pdf-root .end-report-box {
          text-align: center;
          padding: 32px 0 16px 0;
          border-top: 2px solid #e2e8f0;
          margin-top: 20px;
        }

        #analytics-pdf-root .end-report-title {
          font-size: 10pt;
          font-weight: bold;
          letter-spacing: 4px;
          margin-bottom: 10px;
          color: #1a202c;
        }

        #analytics-pdf-root .end-report-meta {
          font-size: 8pt;
          color: #718096;
          line-height: 2;
        }
      </style>

      <div class="page cover-page">
        <div class="cover-circle-lg"></div>
        <div class="cover-circle-sm"></div>

        <div class="cover-content">
          <div class="cover-logo-box">
            <svg width="44" height="44" viewBox="0 0 48 48" fill="none">
              <rect x="6" y="12" width="36" height="28" rx="4" fill="#1a365d"></rect>
              <rect x="12" y="18" width="10" height="8" rx="2" fill="#3182ce"></rect>
              <rect x="26" y="18" width="10" height="8" rx="2" fill="#63b3ed"></rect>
              <rect x="12" y="30" width="10" height="6" rx="2" fill="#63b3ed"></rect>
              <rect x="26" y="30" width="10" height="6" rx="2" fill="#3182ce"></rect>
            </svg>
          </div>

          <div class="cover-brand">${escapeHtml(reportName)}</div>
          <div class="cover-subtitle">Restaurant Analytics Dashboard</div>
          <div class="cover-report-type">Performance Report</div>

          <div class="cover-meta">
            <div><span class="cover-meta-label">Report Period:</span>${escapeHtml(
              reportPeriod
            )}</div>
            <div><span class="cover-meta-label">Prior Period:</span>${escapeHtml(
              priorPeriod
            )}</div>
            <div><span class="cover-meta-label">Comparison:</span>Enabled (Period-over-Period)</div>
            <div><span class="cover-meta-label">Generated:</span>${escapeHtml(
              generatedAt
            )}</div>
            <div><span class="cover-meta-label">Generated By:</span>${escapeHtml(
              getGeneratedByLabel()
            )}</div>
            <div><span class="cover-meta-label">Stores:</span>${escapeHtml(
              getStoresSummary()
            )}</div>
          </div>

          <div class="cover-brands-section">
            ${brandStoreHtml}
          </div>
        </div>

        <div class="cover-page-num">Page 1 of 4</div>
      </div>

      <div class="page">
        <div class="page-body">
          <div class="page-header-bar">
            <span class="header-title">${escapeHtml(
              reportName
            )} Analytics Report</span>
            <span class="header-page">Page 2 of 4</span>
          </div>

          <div class="section">
            <div class="text-section">Section 1: Key Performance Indicators</div>
            <hr class="section-rule">

            <div class="kpi-row kpi-row-3">
              <div class="kpi-card">
                <div class="kpi-name">Sales</div>
                <div class="kpi-figure">${escapeHtml(money(salesValue))}</div>
                <div class="kpi-delta ${deltaClass(
                  summary?.sales?.change
                )}">${deltaArrow(summary?.sales?.change)} ${deltaSign(
    summary?.sales?.change
  )}${Number(summary?.sales?.change || 0).toFixed(1)}% vs prior</div>
              </div>

              <div class="kpi-card">
                <div class="kpi-name">Order Volume</div>
                <div class="kpi-figure">${escapeHtml(number(orderVolumeValue))}</div>
                <div class="kpi-delta ${deltaClass(
                  summary?.orderVolume?.change
                )}">${deltaArrow(summary?.orderVolume?.change)} ${deltaSign(
    summary?.orderVolume?.change
  )}${Number(summary?.orderVolume?.change || 0).toFixed(1)}% vs prior</div>
              </div>

              <div class="kpi-card">
                <div class="kpi-name">Ticket Size</div>
                <div class="kpi-figure">${escapeHtml(money(ticketSizeValue))}</div>
                <div class="kpi-delta ${deltaClass(
                  summary?.ticketSize?.change
                )}">${deltaArrow(summary?.ticketSize?.change)} ${deltaSign(
    summary?.ticketSize?.change
  )}${Number(summary?.ticketSize?.change || 0).toFixed(1)}% vs prior</div>
              </div>
            </div>

            <div class="kpi-row kpi-row-2">
              <div class="kpi-card">
                <div class="kpi-name">Cancel Rate</div>
                <div class="kpi-figure" style="font-size:14pt;">
                  ${escapeHtml(`${cancelRateValue}%`)}
                  <span class="badge ${healthBadge.className}">${escapeHtml(
    healthBadge.label
  )}</span>
                </div>
                <div class="kpi-delta ${deltaClass(
                  summary?.cancelledOrders?.change
                )}">${deltaArrow(summary?.cancelledOrders?.change)} ${deltaSign(
    summary?.cancelledOrders?.change
  )}${Number(summary?.cancelledOrders?.change || 0).toFixed(
    1
  )}% vs prior</div>
              </div>

              <div class="kpi-card">
                <div class="kpi-name">Promo ROI</div>
                <div class="kpi-figure">${escapeHtml(
                  `${Math.round(promoRoiValue)}%`
                )}</div>
                <div class="kpi-delta ${deltaClass(
                  promoData?.roiChange
                )}">${deltaArrow(promoData?.roiChange)} ${deltaSign(
    promoData?.roiChange
  )}${Number(promoData?.roiChange || 0).toFixed(1)}% vs prior</div>
              </div>
            </div>
          </div>

          <div class="section">
            <div class="text-section">Section 2: Sales Trend</div>
            <hr class="section-rule">
            ${renderSalesChart()}
          </div>

          <div class="section">
            <div class="text-section">Section 3: Store Leaderboard</div>
            <hr class="section-rule">

            <table class="data-table">
              <thead>
                <tr>
                  <th style="width:8%">Rank</th>
                  <th style="width:24%">Store</th>
                  <th style="width:20%">Brand</th>
                  <th style="width:24%" class="num">Sales</th>
                  <th style="width:14%" class="num">% Share</th>
                  <th style="width:10%" class="ctr">Trend</th>
                </tr>
              </thead>
              <tbody>
                ${leaderboardHtml}
              </tbody>
            </table>
          </div>

          <div class="page-footer-bar">
            <span>Generated: ${escapeHtml(generatedAt)} | ${escapeHtml(
    reportName
  )} Analytics v2.1.0</span>
            <span>${escapeHtml(supportEmail)}</span>
          </div>
        </div>
      </div>

      <div class="page">
        <div class="page-body">
          <div class="page-header-bar">
            <span class="header-title">${escapeHtml(
              reportName
            )} Analytics Report</span>
            <span class="header-page">Page 3 of 4</span>
          </div>

          <div class="section">
            <div class="text-section">Section 4: Order Volume</div>
            <hr class="section-rule">

            ${renderOrderChart()}
            ${renderHeatmap()}
          </div>

          <div class="section">
            <div class="text-section">Section 5: Ticket Size Analysis</div>
            <hr class="section-rule">

            <div class="text-body" style="margin-bottom:10px;">
              <strong>Target: ${escapeHtml(money(targetValue))}</strong>&nbsp;&nbsp;&nbsp;&nbsp;
              Current Average: <strong>${escapeHtml(money(ticketAvg))}</strong>&nbsp;&nbsp;&nbsp;&nbsp;
              <span class="pos" style="font-weight:bold;">${escapeHtml(
                `${ticketTargetPct.toFixed(1)}% of target`
              )}</span>
            </div>

            <div class="gauge-wrap">
              <div class="gauge-chart">
                ${renderGauge()}
              </div>

              <table class="data-table" style="width:330px;">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th class="num">Avg Ticket</th>
                    <th class="num">Orders</th>
                    <th class="num">Contribution</th>
                  </tr>
                </thead>
                <tbody>
                  ${ticketCategoryHtml}
                </tbody>
              </table>
            </div>
          </div>

          <div class="section">
            <div class="text-section">Section 6: Cancellation Analysis</div>
            <hr class="section-rule">

            <div class="cancel-stats-row">
              <div class="cancel-stat-block">
                <div class="cancel-stat-label">Total Orders</div>
                <div class="cancel-stat-value">${escapeHtml(
                  number(orderVolumeValue)
                )}</div>
              </div>

              <div class="cancel-stat-block">
                <div class="cancel-stat-label">Canceled</div>
                <div class="cancel-stat-value">${escapeHtml(
                  number(cancelCountValue)
                )}</div>
              </div>

              <div class="cancel-stat-block">
                <div class="cancel-stat-label">Cancellation Rate</div>
                <div class="cancel-stat-value" style="color:#2d7d32;">${escapeHtml(
                  `${cancelRateValue}%`
                )}</div>
                <span class="badge ${healthLongBadge.className}">${escapeHtml(
    healthLongBadge.label
  )}</span>
              </div>
            </div>

            <div class="cancel-detail">
              <div>Canceled by Customer: <strong>${escapeHtml(
                number(customerCancels)
              )}</strong> (${escapeHtml(
    ((customerCancels / totalCancels) * 100).toFixed(1)
  )}%)</div>
              <div>Canceled by Restaurant: <strong>${escapeHtml(
                number(restaurantCancels)
              )}</strong> (${escapeHtml(
    ((restaurantCancels / totalCancels) * 100).toFixed(1)
  )}%)</div>
              <div>Unknown: <strong>${escapeHtml(number(unknownCancels))}</strong> (${escapeHtml(
    ((unknownCancels / totalCancels) * 100).toFixed(1)
  )}%)</div>
            </div>

            ${renderCancellationChart()}
          </div>

          <div class="page-footer-bar">
            <span>Generated: ${escapeHtml(generatedAt)} | ${escapeHtml(
    reportName
  )} Analytics v2.1.0</span>
            <span>${escapeHtml(supportEmail)}</span>
          </div>
        </div>
      </div>

      <div class="page">
        <div class="page-body">
          <div class="page-header-bar">
            <span class="header-title">${escapeHtml(
              reportName
            )} Analytics Report</span>
            <span class="header-page">Page 4 of 4</span>
          </div>

          <div class="section">
            <div class="text-section">Section 7: Promotion ROI Summary</div>
            <hr class="section-rule">

            <div class="kpi-row kpi-row-3">
              <div class="kpi-card">
                <div class="kpi-name">Overall ROI</div>
                <div class="kpi-figure">${escapeHtml(
                  `${Math.round(promoRoiValue)}%`
                )}</div>
              </div>

              <div class="kpi-card">
                <div class="kpi-name">Total Ad Spend</div>
                <div class="kpi-figure">${escapeHtml(money(promoAdSpend))}</div>
              </div>

              <div class="kpi-card">
                <div class="kpi-name">Total Revenue</div>
                <div class="kpi-figure">${escapeHtml(money(promoRevenue))}</div>
              </div>
            </div>
          </div>

          <div class="section">
            <div class="text-section">Section 8: Promotion Funnel</div>
            <hr class="section-rule">

            ${renderFunnel()}
          </div>

          <div class="section">
            <div class="text-section">Section 9: Promotion Comparison Table</div>
            <hr class="section-rule">

            <table class="data-table">
              <thead>
                <tr>
                  <th>Promotion</th>
                  <th class="ctr">Status</th>
                  <th class="num">ROI</th>
                  <th class="num">Ad Spend</th>
                  <th class="num">Revenue</th>
                  <th class="num">Orders</th>
                </tr>
              </thead>
              <tbody>
                ${promoRowsHtml}
              </tbody>
            </table>

            <div class="text-caption" style="margin-top:6px;">
              * Negative ROI rows highlighted in light red
            </div>
          </div>

          <div class="end-report-box">
            <div class="end-report-title">--- END OF REPORT ---</div>
            <div class="end-report-meta">
              <div>Generated by ${escapeHtml(reportName)} Analytics v2.1.0</div>
              <div>© ${new Date().getFullYear()} ${escapeHtml(
    reportName
  )}. &nbsp; ${escapeHtml(supportEmail)}</div>
            </div>
          </div>

          <div class="page-footer-bar">
            <span>Generated: ${escapeHtml(generatedAt)} | ${escapeHtml(
    reportName
  )} Analytics v2.1.0</span>
            <span>${escapeHtml(supportEmail)}</span>
          </div>
        </div>
      </div>
    </div>
  `;

  const wrapper = document.createElement("div");
  wrapper.innerHTML = html;
  document.body.appendChild(wrapper);

  const root = wrapper.querySelector("#analytics-pdf-root");
  const pages = Array.from(root.querySelectorAll(".page"));

  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "pt",
    format: "a4",
  });

  for (let i = 0; i < pages.length; i += 1) {
    const canvas = await html2canvas(pages[i], {
      scale: 2,
      useCORS: true,
      backgroundColor: "#ffffff",
      width: PAGE_WIDTH_PX,
      height: PAGE_HEIGHT_PX,
      windowWidth: PAGE_WIDTH_PX,
      windowHeight: PAGE_HEIGHT_PX,
    });

    const imgData = canvas.toDataURL("image/png");

    if (i > 0) {
      pdf.addPage();
    }

    pdf.addImage(
      imgData,
      "PNG",
      0,
      0,
      pdf.internal.pageSize.getWidth(),
      pdf.internal.pageSize.getHeight()
    );
  }

  document.body.removeChild(wrapper);

  const fileName = `${String(reportName)
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase()}-analytics-report-${new Date().toISOString().slice(0, 10)}.pdf`;

  pdf.save(fileName);
};
  const fetchData = async () => {
    setLoading(true);
    try {
      const params = { days: customRange ? 0 : selectedDays };
      if (selectedStores.length === 1) params.franchiseId = selectedStores[0];
      if (customRange) {
        params.startDate = customRange.start;
        params.endDate = customRange.end;
      }

      const [summaryRes, salesRes, ordersRes, ticketRes, cancelRes, franchiseRes, promoRes] = await Promise.all([
        api.get("/api/dashboard/summary", { params }),
        api.get("/api/dashboard/sales", { params }),
        api.get("/api/dashboard/orders", { params }),
        api.get("/api/dashboard/ticket-size", { params }),
        api.get("/api/dashboard/cancellations", { params }),
        api.get("/api/franchises").catch(() => ({ data: [] })),
        api.get("/api/dashboard/promotions").catch(() => ({ data: null })),
      ]);

      setSummary(summaryRes.data);
      setSalesData(salesRes.data);
      setOrdersData(ordersRes.data);
      setTicketData(ticketRes.data);
      setCancelData(cancelRes.data);
      setFranchises(Array.isArray(franchiseRes.data) ? franchiseRes.data : []);
      setPromoData(promoRes.data);
      setLastUpdated(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
    } catch (err) {
      console.error("Dashboard fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { fetchData(); }, [selectedDays, selectedStores.length, customRange]);

  // Auto-refresh every 15 minutes
  useEffect(() => {
    const interval = setInterval(() => fetchData(), 15 * 60 * 1000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Close custom date dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (customDateRef.current && !customDateRef.current.contains(event.target)) {
        setShowCustomDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handlePresetClick = (days) => {
    setCustomRange(null);
    setSelectedDays(days);
  };

  const handleCustomApply = (start, end) => {
    setCustomRange({ start, end });
  };

  return (
    <div className="min-h-screen bg-slate-50 px-6 py-5">
      {/* ─── Header ─────────────────────────────────────────────────────────── */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="1" y="8" width="4" height="7" rx="1" fill="#3b82f6"/><rect x="6" y="4" width="4" height="11" rx="1" fill="#3b82f6"/><rect x="11" y="1" width="4" height="14" rx="1" fill="#3b82f6"/></svg>
          </div>
          <h1 className="text-xl font-bold text-slate-900">Analytics Dashboard</h1>
          <span className="rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-bold text-green-700">Operations</span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Date preset tabs */}
          <div className="flex rounded-lg border border-slate-200 bg-white">
            {DATE_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => handlePresetClick(p.days)}
                className={`px-3 py-1.5 text-xs font-medium transition ${
                  !customRange && selectedDays === p.days ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-50"
                } first:rounded-l-lg last:rounded-r-lg`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Custom date dropdown */}
          <div className="relative" ref={customDateRef}>
            <button
              type="button"
              onClick={() => setShowCustomDropdown((v) => !v)}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
                customRange ? "border border-blue-500 bg-blue-50 text-blue-700" : "bg-slate-100 text-slate-600 hover:text-slate-900"
              }`}
            >
              <Calendar size={15} /> Custom <ChevronDown size={14} />
            </button>
            <CustomDateDropdown open={showCustomDropdown} onClose={() => setShowCustomDropdown(false)} onApply={handleCustomApply} />
          </div>

          {/* Store filter — hidden for store managers (they only see their own store) */}
          {!isManager && (
            <StoreDropdown franchises={franchises} selected={selectedStores} onChange={setSelectedStores} />
          )}

          {/* Export dropdown */}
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
                <button type="button" onClick={() => { exportCSV(); setShowExportMenu(false); }} className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-slate-700 hover:bg-slate-50">
                  <Download size={12} /> Export CSV
                </button>
                <button type="button" onClick={() => { exportPDF(); setShowExportMenu(false); }} className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-slate-700 hover:bg-slate-50">
                  <Download size={12} /> Export PDF
                </button>
              </div>
            )}
          </div>

          {/* Last updated + refresh */}
          <span className="text-[10px] text-slate-400">Last updated: {lastUpdated || "--:--"}</span>
          <button type="button" onClick={fetchData} className="text-slate-400 hover:text-slate-700">
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {/* ─── KPI Cards Row ───────────────────────────────────────────────────── */}
      {summary && (
        <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
          <KpiCard
            title="Sales"
            value={formatCurrency(summary.sales?.value)}
            change={summary.sales?.change}
            active={activeSection === "sales"}
            onClick={() => setActiveSection("sales")}
            sparkData={salesData?.dailyTrend || []}
            sparkKey="sales"
            sparkColor="#10b981"
          />
          <KpiCard
            title="Order Volume"
            value={formatNumber(summary.orderVolume?.value)}
            change={summary.orderVolume?.change}
            active={activeSection === "orders"}
            onClick={() => setActiveSection("orders")}
            sparkData={ordersData?.dailyVolume || []}
            sparkKey="count"
            sparkColor="#10b981"
          />
          <KpiCard
            title="Ticket Size"
            value={formatCurrency(summary.ticketSize?.value)}
            active={activeSection === "ticket"}
            onClick={() => setActiveSection("ticket")}
            change={summary.ticketSize?.change}
            sparkData={ticketData?.dailyTrend || []}
            sparkKey="avg"
            sparkColor="#ef4444"
          >
            <TicketSizeGauge current={summary.ticketSize?.value || 0} target={ticketTarget} onTargetChange={setTicketTarget} />
          </KpiCard>
          <KpiCard
            title="Cancelled Orders"
            value={`${formatNumber(summary.cancelledOrders?.count)} | ${summary.cancelledOrders?.rate || 0}%`}
            change={summary.cancelledOrders?.change}
            badge={summary.cancelledOrders?.health || "Warning"}
            badgeColor={
              summary.cancelledOrders?.health === "Healthy" ? "border-emerald-200 bg-emerald-50 text-emerald-600" :
              summary.cancelledOrders?.health === "Warning" ? "border-amber-300 bg-amber-50 text-amber-600" :
              "border-red-200 bg-red-50 text-red-600"
            }
            active={activeSection === "cancel"}
            onClick={() => setActiveSection("cancel")}
            sparkData={cancelData?.rateTrend || []}
            sparkKey="rate"
            sparkColor="#ef4444"
          />
          <KpiCard
            title="Promo ROI"
            value={promoData ? `${Math.round(promoData.overallRoi || 0)}%` : "—"}
            badge={promoData?.overallRoi < 0 ? "Review" : promoData?.promotions?.length > 0 ? "Active" : "No Data"}
            badgeColor={promoData?.overallRoi < 0 ? "border-red-200 bg-red-50 text-red-500" : "border-emerald-200 bg-emerald-50 text-emerald-600"}
            active={activeSection === "promo"}
            onClick={() => setActiveSection("promo")}
            sparkColor="#10b981"
            sparkData={[{value:144},{value:141},{value:139},{value:143},{value:150},{value:147},{value:135},{value:128},{value:132},{value:137}]}
            sparkKey="value"
          >
            <div className="mt-2 text-xs text-slate-400">Rev: {promoData ? formatCurrency(promoData.totalRevenue) : "—"}</div>
          </KpiCard>
        </div>
      )}

      {/* ─── Detail Sections ─────────────────────────────────────────────────── */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">

        {/* ─── SALES ANALYTICS ──────────────────────────────────────────────── */}
        {activeSection === "sales" && salesData && (
          <div>
            <h2 className="mb-4 text-lg font-bold text-slate-900">Sales Analytics</h2>
            <div className={`grid grid-cols-1 gap-6 ${!isManager ? "lg:grid-cols-3" : ""}`}>
              <div className={!isManager ? "lg:col-span-2" : ""}>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart margin={{ top: 5, right: 20, bottom: 5, left: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis
                      dataKey="date"
                      data={salesData.dailyTrend}
                      tick={{ fontSize: 10 }}
                      tickFormatter={formatDateLabel}
                    />
                    <YAxis tick={{ fontSize: 10 }} tickFormatter={(v) => formatCompactCurrency(v)} />
                    <Tooltip formatter={(v) => formatCurrency(v)} labelFormatter={formatDateLabel} />
                    <Legend />
                    <Line
                      data={salesData.dailyTrend}
                      dataKey="sales"
                      name="Current"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      dot={{ r: 3, fill: "#3b82f6" }}
                      activeDot={{ r: 5 }}
                    />
                    <Line
                      data={salesData.priorTrend}
                      dataKey="sales"
                      name="Prior"
                      stroke="#cbd5e1"
                      strokeWidth={2}
                      strokeDasharray="5 5"
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              {/* Store Leaderboard — only visible to Admin and Store Owner */}
              {!isManager && (
                <div>
                  <h3 className="mb-3 text-sm font-bold text-slate-700">Store Leaderboard</h3>
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 text-slate-500">
                        <th className="pb-2 text-left font-medium">Store</th>
                        <th className="pb-2 text-right font-medium">Sales</th>
                        <th className="pb-2 text-right font-medium">Share</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(salesData.leaderboard || []).map((s, i) => (
                        <tr key={i} className="border-b border-slate-50">
                          <td className="py-2.5 font-medium text-slate-700">{s.store}</td>
                          <td className="py-2.5 text-right text-slate-600">{formatCurrency(s.sales)}</td>
                          <td className="py-2.5 text-right text-slate-400">{s.share}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ─── ORDER VOLUME ANALYTICS ────────────────────────────────────────── */}
        {activeSection === "orders" && ordersData && (
          <div>
            <h2 className="mb-4 text-lg font-bold text-slate-900">Order Volume Analytics</h2>

            {/* Hourly Order Heatmap */}
            <div className="mb-8">
              <h3 className="mb-3 text-sm font-bold text-slate-700">Hourly Order Heatmap</h3>
              <HeatmapGrid data={ordersData.heatmap} />
            </div>

            {/* Daily Order Volume Bar Chart */}
            <div>
              <h3 className="mb-3 text-sm font-bold text-slate-700">Daily Order Volume</h3>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={ordersData.dailyVolume} margin={{ top: 5, right: 20, bottom: 5, left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={formatDateLabel} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip labelFormatter={formatDateLabel} />
                  <Bar dataKey="count" fill="#64748b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* ─── TICKET SIZE ANALYTICS ──────────────────────────────────────────── */}
        {activeSection === "ticket" && ticketData && (
          <div>
            <h2 className="mb-5 text-lg font-bold text-slate-950">Ticket Size Analytics</h2>
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
              <div className="flex items-center justify-center">
                <DonutGauge value={ticketData.avgTicketSize || 0} min={0} max={180} />
              </div>
              <div className="lg:col-span-2">
                <h3 className="mb-3 text-sm font-bold text-slate-700">Daily Average Trend</h3>
                <ResponsiveContainer width="100%" height={270}>
                  <LineChart margin={{ top: 10, right: 25, bottom: 5, left: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" />
                    <XAxis dataKey="date" data={ticketData.dailyTrend} tick={{ fontSize: 11, fill: "#94a3b8" }} tickFormatter={formatDateLabel} axisLine={{ stroke: "#e2e8f0" }} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} tickFormatter={(v) => `R${v}`} axisLine={{ stroke: "#e2e8f0" }} tickLine={false} />
                    <Tooltip formatter={(v) => formatCurrency(v)} labelFormatter={formatDateLabel} />
                    <Line data={ticketData.dailyTrend} dataKey="avg" name="Current" type="monotone" stroke="#2563eb" strokeWidth={3} dot={{ r: 4, fill: "#2563eb", strokeWidth: 0 }} activeDot={{ r: 6 }} />
                    <Line data={ticketData.priorTrend} dataKey="avg" name="Prior" type="monotone" stroke="#94a3b8" strokeWidth={2.5} strokeDasharray="5 5" dot={{ r: 3, fill: "#94a3b8", strokeWidth: 0 }} activeDot={{ r: 5 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
            {ticketData.categoryBreakdown?.length > 0 && (
              <div className="mt-8">
                <h3 className="mb-3 text-sm font-bold text-slate-700">Category Breakdown</h3>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-500">
                      <th className="pb-3 text-left font-medium">Category</th>
                      <th className="pb-3 text-right font-medium">Avg Ticket Size ↕</th>
                      <th className="pb-3 text-right font-medium">Order Count ↕</th>
                      <th className="pb-3 text-right font-medium">Contribution</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ticketData.categoryBreakdown.map((cat, i) => (
                      <tr key={i} className="border-b border-slate-100">
                        <td className="py-3 font-semibold text-slate-800">{cat.category}</td>
                        <td className="py-3 text-right text-slate-700">{formatCurrency(cat.avgTicket)}</td>
                        <td className="py-3 text-right text-slate-700">{formatNumber(cat.orderCount)}</td>
                        <td className="py-3 text-right">
                          <div className="flex items-center justify-end gap-3">
                            <div className="h-2 w-16 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-blue-500" style={{ width: `${cat.contribution || 0}%` }} /></div>
                            <span className="text-slate-500">{cat.contribution || 0}%</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ─── CANCELLED ORDERS ANALYTICS ────────────────────────────────────── */}
        {activeSection === "cancel" && cancelData && (
          <div>
            <h2 className="mb-4 text-lg font-bold text-slate-900">Cancelled Orders Analytics</h2>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Cancellation by Party — Stacked Bar */}
              <div>
                <h3 className="mb-3 text-sm font-bold text-slate-700">Cancellation by Party</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart
                    data={[{
                      name: "Cancellations",
                      Customer: cancelData.byParty?.customer || 0,
                      Restaurant: cancelData.byParty?.restaurant || 0,
                      Unknown: cancelData.byParty?.unknown || 0,
                    }]}
                    layout="vertical"
                    margin={{ top: 10, right: 20, bottom: 10, left: 10 }}
                  >
                    <XAxis type="number" tick={{ fontSize: 10 }} />
                    <YAxis type="category" dataKey="name" hide />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="Customer" stackId="a" fill="#ef4444" radius={[4, 0, 0, 4]} />
                    <Bar dataKey="Restaurant" stackId="a" fill="#f59e0b" />
                    <Bar dataKey="Unknown" stackId="a" fill="#94a3b8" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Cancellation Rate Trend */}
              <div>
                <h3 className="mb-3 text-sm font-bold text-slate-700">Cancellation Rate Trend</h3>
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={cancelData.rateTrend} margin={{ top: 10, right: 25, bottom: 5, left: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#94a3b8" }} tickFormatter={formatDateLabel} axisLine={{ stroke: "#e2e8f0" }} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} tickFormatter={(v) => `${v}%`} domain={[0, 12]} axisLine={{ stroke: "#e2e8f0" }} tickLine={false} />
                    <Tooltip formatter={(v) => `${v}%`} labelFormatter={formatDateLabel} />
                    <ReferenceLine y={4} stroke="#22c55e" strokeDasharray="4 4" label={{ value: "4%", position: "right", fontSize: 12, fill: "#22c55e" }} />
                    <ReferenceLine y={8} stroke="#f59e0b" strokeDasharray="4 4" label={{ value: "8%", position: "right", fontSize: 12, fill: "#f59e0b" }} />
                    <Line type="monotone" dataKey="rate" stroke="#ef4444" strokeWidth={2.5} dot={false} activeDot={{ r: 5, fill: "#ef4444" }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Cancellation Summary Table */}
            <div className="mt-6">
              <h3 className="mb-3 text-sm font-bold text-slate-700">Cancellation Summary</h3>
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-500">
                    <th className="pb-2 text-left font-medium">Cancelled By</th>
                    <th className="pb-2 text-right font-medium">Count</th>
                    <th className="pb-2 text-right font-medium">Percentage</th>
                    <th className="pb-2 text-right font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(cancelData.summary || []).map((row, i) => (
                    <tr key={i} className="border-b border-slate-50">
                      <td className="py-2.5 font-medium text-slate-700">{row.cancelledBy}</td>
                      <td className="py-2.5 text-right text-slate-600">{row.count}</td>
                      <td className="py-2.5 text-right text-slate-600">{row.percentage}%</td>
                      <td className="py-2.5 text-right">
                        <span className={`text-xs font-medium ${row.cancelledBy === "Customer" ? "text-red-500" : "text-amber-500"}`}>
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ─── PROMOTION ANALYTICS ────────────────────────────────────────────── */}
        {activeSection === "promo" && (
          <div>
            <h2 className="mb-6 text-lg font-bold text-slate-950">Promotion Analytics</h2>
            <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-xl bg-slate-50 p-5 text-center">
                <div className="text-sm text-slate-500">Overall ROI</div>
                <div className={`mt-1 text-3xl font-black ${(promoData?.overallRoi || 0) >= 0 ? "text-emerald-600" : "text-red-500"}`}>{promoData ? `${Math.round(promoData.overallRoi || 0)}%` : "—"}</div>
              </div>
              <div className="rounded-xl bg-slate-50 p-5 text-center">
                <div className="text-sm text-slate-500">Attributed Revenue</div>
                <div className="mt-1 text-3xl font-black text-slate-950">{promoData ? formatCurrency(promoData.totalRevenue) : "—"}</div>
              </div>
              <div className="rounded-xl bg-slate-50 p-5 text-center">
                <div className="text-sm text-slate-500">Ad Spend</div>
                <div className="mt-1 text-3xl font-black text-slate-950">{promoData ? formatCurrency(promoData.totalAdSpend) : "—"}</div>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
              <div>
                <div className="mb-4 flex items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-700">Conversion Funnel</h3>
                  <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-xs text-slate-700">{selectedPromotion.name}</span>
                </div>
                <div className="flex flex-col items-center gap-4">
                  {["Promotions Menu Opened","Promotion Selected","Meal Selected","Confirmed & Checkout","Payment Completed"].map((label, i) => {
                    const value = selectedPromotion.funnel[i];
                    const maxValue = selectedPromotion.funnel[0];
                    const widthPct = Math.max((value / maxValue) * 100, 25);
                    const colors = ["bg-blue-600","bg-blue-500","bg-blue-400","bg-slate-400","bg-slate-600"];
                    const previous = selectedPromotion.funnel[i - 1];
                    const drop = i === 0 ? "-0%" : `-${(((previous - value) / previous) * 100).toFixed(1)}%`;
                    return (
                      <div key={label} className="w-full text-center">
                        <div className={`mx-auto rounded-lg ${colors[i]} py-3 text-sm font-bold text-white`} style={{ width: `${widthPct}%` }}>{formatNumber(value)}</div>
                        <div className="mt-1 text-xs text-slate-600">{label}</div>
                        <div className="text-xs text-red-400">{drop}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
              <div>
                <h3 className="mb-3 text-sm font-bold text-slate-700">Promotion Performance</h3>
                <table className="w-full overflow-hidden rounded-xl border border-slate-200 text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50 text-slate-500">
                      <th className="px-3 py-3 text-left font-medium">Promotion</th>
                      <th className="px-3 py-3 text-left font-medium">Status</th>
                      <th className="px-3 py-3 text-right font-medium">ROI ↕</th>
                      <th className="px-3 py-3 text-right font-medium">Revenue</th>
                      <th className="px-3 py-3 text-right font-medium">Orders</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(promoData?.promotions || PROMOTIONS).map((p) => {
                      const name = p.name || p.title;
                      const roi = p.roi || 0;
                      const status = p.status || "ACTIVE";
                      const revenue = p.revenue || 0;
                      const orders = p.redemptions || p.orders || 0;
                      return (
                        <tr key={name} className="cursor-pointer border-b border-slate-100 bg-white hover:bg-slate-50">
                          <td className="px-3 py-3 font-semibold text-slate-800">{name}</td>
                          <td className="px-3 py-3"><span className={`rounded-full px-2 py-1 text-xs font-bold ${status === "ACTIVE" ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-500"}`}>{status}</span></td>
                          <td className={`px-3 py-3 text-right font-bold ${roi < 0 ? "text-red-500" : "text-emerald-600"}`}>{roi}%</td>
                          <td className="px-3 py-3 text-right text-slate-600">{formatCurrency(revenue)}</td>
                          <td className="px-3 py-3 text-right text-slate-600">{orders}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Loading state */}
        {loading && !summary && (
          <div className="flex items-center justify-center py-20">
            <RefreshCw size={24} className="animate-spin text-slate-400" />
            <span className="ml-3 text-sm text-slate-500">Loading analytics...</span>
          </div>
        )}
      </div>

    </div>
  );
};

export default AnalyticsDashboardPage;
