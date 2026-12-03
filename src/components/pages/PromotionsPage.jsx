import React, { useEffect, useMemo, useState } from "react";
import {
  BadgePercent,
  BarChart3,
  CalendarDays,
  Check,
  Clock3,
  Copy,
  Download,
  Edit,
  Eye,
  EyeOff,
  Gift,
  MoreVertical,
  PackageOpen,
  Plus,
  Search,
  ShoppingCart,
  Tag,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import api from "../../lib/api";
import { trackUserAction } from "../../lib/tracker";

const FRANCHISE_API = "/api/franchises";
const promotionTypes = [
  {
    id: "PERCENTAGE",
    title: "Percentage Discount",
    description: "Apply a percentage off the total order",
    icon: BadgePercent,
  },
  {
    id: "HAPPY_HOUR",
    title: "Happy Hour",
    description: "Set a fixed price for items during specific hours",
    icon: Clock3,
  },
  {
    id: "COUPON_CODE",
    title: "Coupon Code",
    description: "Customers enter a code to unlock the discount",
    icon: Tag,
  },
  {
    id: "BUY_X_GET_Y",
    title: "Buy X Get Y",
    description: "Reward customers with free items based on purchase quantity",
    icon: Gift,
  },
];

const customerSegments = [
  ["ALL", "All Customers", "Everyone sees this promotion"],
  ["FIRST_TIME", "First-Time Buyers", "Customers who haven't ordered before"],
  ["LOYAL", "Loyal/Repeat Customers", "Customers with 3+ orders"],
  ["VIP", "VIP", "Top-spending customers"],
];

const appliesToOptions = [
  ["ALL_ITEMS", "All Items", PackageOpen],
  ["CATEGORIES", "Categories", Copy],
  ["SPECIFIC_ITEMS", "Specific Items", Gift],
];

const seedPromotions = [
  {
    id: 1,
    title: "Summer Sizzle Special",
    description: "First-time customer summer offer",
    type: "PERCENTAGE",
    discountValue: 25,
    minSpend: 75,
    startDate: "2025-06-01",
    endDate: "2025-08-15",
    status: "ACTIVE",
    segment: "FIRST_TIME",
    whatsappVisible: true,
    appliesTo: "ALL_ITEMS",
  categoryIds: [],
  specificItemIds: [],
    roi: "18.3%",
    revenue: 45200,
    redemptions: 892,
  },
  {
    id: 2,
    title: "Happy Hour Wings",
    description: "Fixed lunch-time wings price",
    type: "HAPPY_HOUR",
    discountValue: 35,
    startDate: "2025-06-01",
    endDate: "2025-12-31",
    status: "ACTIVE",
    segment: "ALL",
    whatsappVisible: true,
    appliesTo: "SPECIFIC_ITEMS",
    roi: "8.7%",
    revenue: 12800,
    redemptions: 456,
    recurrenceLabel: "Monday-Friday",
  },
  {
    id: 3,
    title: "Winter Warm-Up Deal",
    type: "PERCENTAGE",
    discountValue: 15,
    minSpend: 100,
    startDate: "2025-07-01",
    endDate: "2025-08-31",
    status: "SCHEDULED",
    segment: "LOYAL",
    whatsappVisible: true,
    appliesTo: "ALL_ITEMS",
  },
  {
    id: 4,
    title: "Weekend Family Feast",
    type: "BUY_X_GET_Y",
    buyQuantity: 3,
    getQuantity: 1,
    startDate: "2025-07-05",
    endDate: "2025-07-06",
    status: "SCHEDULED",
    segment: "ALL",
    whatsappVisible: false,
    appliesTo: "SPECIFIC_ITEMS",
  },
  {
    id: 5,
    title: "Spring Launch Special",
    type: "COUPON_CODE",
    couponCode: "SPRING30",
    discountValue: 30,
    minSpend: 50,
    startDate: "2024-09-01",
    endDate: "2024-11-30",
    status: "EXPIRED",
    segment: "FIRST_TIME",
    whatsappVisible: true,
    appliesTo: "ALL_ITEMS",
    roi: "22.1%",
    revenue: 67400,
    redemptions: 1245,
  },
  {
    id: 6,
    title: "Black Friday Mega Sale",
    type: "PERCENTAGE",
    discountValue: 40,
    minSpend: 200,
    startDate: "2025-11-28",
    endDate: "2025-11-29",
    status: "DRAFT",
    segment: "VIP",
    whatsappVisible: true,
    appliesTo: "ALL_ITEMS",
    updatedAt: "2025-06-14T10:00:00.000Z",
  },
  {
    id: 7,
    title: "Easter Weekend Promo",
    type: "COUPON_CODE",
    couponCode: "EASTER25",
    discountValue: 25,
    startDate: "2025-04-18",
    endDate: "2025-04-21",
    status: "AUTO-DEACTIVATED",
    segment: "ALL",
    whatsappVisible: true,
    appliesTo: "ALL_ITEMS",
    roi: "15.4%",
    revenue: 31200,
    redemptions: 534,
  },
  {
    id: 8,
    title: "Midweek Madness",
    type: "COUPON_CODE",
    couponCode: "MADWED",
    discountValue: 20,
    startDate: "2025-05-01",
    endDate: "2025-08-31",
    status: "ACTIVE",
    segment: "ALL",
    whatsappVisible: true,
    appliesTo: "ALL_ITEMS",
    roi: "11.2%",
    revenue: 18900,
    redemptions: 312,
    recurrenceLabel: "Every Wednesday",
  },
];

const emptyForm = {
  title: "",
  description: "",
  franchiseId: "",
  type: "PERCENTAGE",
  discountValue: "",
  minSpend: "",
  maxDiscount: "",
  fixedPrice: "",
  couponCode: "",
  couponDiscountKind: "PERCENTAGE",
  buyQuantity: 2,
  getQuantity: 1,
  freeItemIds: [],
  startDate: "",
  startTime: "00:00",
  endDate: "",
  endTime: "23:59",
  recurring: false,
  segment: "ALL",
  whatsappVisible: true,
  appliesTo: "ALL_ITEMS",
  status: "DRAFT",
};

const redemptionTrend = [
  { date: "23 Apr", redemptions: 34 },
  { date: "24 Apr", redemptions: 36 },
  { date: "25 Apr", redemptions: 29 },
  { date: "26 Apr", redemptions: 38 },
  { date: "27 Apr", redemptions: 48 },
  { date: "28 Apr", redemptions: 42 },
  { date: "29 Apr", redemptions: 52 },
  { date: "30 Apr", redemptions: 56 },
  { date: "01 May", redemptions: 43 },
  { date: "02 May", redemptions: 40 },
  { date: "03 May", redemptions: 37 },
  { date: "04 May", redemptions: 48 },
  { date: "05 May", redemptions: 42 },
  { date: "06 May", redemptions: 36 },
  { date: "07 May", redemptions: 44 },
  { date: "08 May", redemptions: 32 },
  { date: "09 May", redemptions: 38 },
  { date: "10 May", redemptions: 19 },
  { date: "11 May", redemptions: 31 },
  { date: "12 May", redemptions: 16 },
  { date: "13 May", redemptions: 14 },
  { date: "14 May", redemptions: 22 },
  { date: "15 May", redemptions: 23 },
  { date: "16 May", redemptions: 18 },
  { date: "17 May", redemptions: 17 },
  { date: "18 May", redemptions: 20 },
  { date: "19 May", redemptions: 20 },
  { date: "20 May", redemptions: 9 },
  { date: "21 May", redemptions: 16 },
  { date: "22 May", redemptions: 27 },
];

const performanceByType = [
  { type: "Coupon Code", redemptions: 1260 },
  { type: "Percentage Discount", redemptions: 900 },
  { type: "Happy Hour", redemptions: 460 },
  { type: "Buy X Get Y", redemptions: 315 },
];

const segmentBreakdown = [
  { name: "First-Time", value: 35, color: "#00c853" },
  { name: "Loyal/Repeat", value: 40, color: "#ffb000" },
  { name: "VIP", value: 15, color: "#003b7a" },
  { name: "All", value: 10, color: "#a6a6a6" },
];

const topPromotionsByRoi = [
  ["Spring Launch Special", "Coupon", "EXPIRED", "22.1%", "R67,400", "1,245"],
  ["Summer Sizzle Special", "Discount", "ACTIVE", "18.3%", "R45,200", "892"],
  ["Easter Weekend Promo", "Coupon", "AUTO-DEACTIVATED", "15.4%", "R31,200", "534"],
  ["Midweek Madness", "Coupon", "ACTIVE", "11.2%", "R18,900", "312"],
  ["Happy Hour Wings", "Happy Hour", "ACTIVE", "8.7%", "R12,800", "456"],
];

const formatCurrency = (value) => {
  if (value === undefined || value === null || value === "") return "—";
  return new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: "ZAR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
};

const formatRoi = (value) => {
  if (value === undefined || value === null || value === "") return "—";

  const text = String(value);
  if (text.includes("%")) return text;

  const number = Number(value);
  if (Number.isNaN(number)) return "—";

  return `${number}%`;
};

const formatDate = (value) => {
  if (!value) return "Not set";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-ZA", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getTypeLabel = (type) => promotionTypes.find((item) => item.id === type)?.title || "Promotion";
const getSegmentLabel = (segment) => customerSegments.find(([id]) => id === segment)?.[1] || "All Customers";

// A coupon promotion is stored with type "COUPON_CODE" (fixed-amount discount) or
// "COUPON_CODE_PERCENTAGE" (percentage discount). The backend's discount math keys off the
// type string ("PERCENT"/"%" → percentage, else fixed), so the percentage variant carries
// "PERCENTAGE" in its type. This helper keeps all the UI checks (icon, labels, filters) working
// for both variants. (EES-2121)
const isCoupon = (type) => type === "COUPON_CODE" || type === "COUPON_CODE_PERCENTAGE";
const isCouponPercentage = (type) => type === "COUPON_CODE_PERCENTAGE";

const getMechanicLabel = (promotion) => {
  if (promotion.type === "HAPPY_HOUR") return `Happy Hour — ${formatCurrency(promotion.discountValue)} fixed price`;
  if (promotion.type === "BUY_X_GET_Y") return `Buy ${promotion.buyQuantity || 3} Get ${promotion.getQuantity || 1} Free`;
  if (isCoupon(promotion.type)) {
    const amount = isCouponPercentage(promotion.type)
      ? `${promotion.discountValue || 0}% off`
      : `${formatCurrency(promotion.discountValue)} off`;
    return `Coupon Code: ${promotion.couponCode || "PROMO"} (${amount})`;
  }
  return `Percentage Discount (${promotion.discountValue || 0}%)`;
};

const getStatusStyle = (status) => {
  switch (status) {
    case "ACTIVE":
      return "bg-emerald-100 text-emerald-700";
    case "SCHEDULED":
      return "bg-amber-100 text-amber-700";
    case "DRAFT":
      return "bg-slate-100 text-slate-600";
    case "EXPIRED":
      return "bg-slate-100 text-slate-400";
    case "AUTO-DEACTIVATED":
    case "DEACTIVATED":
      return "bg-red-100 text-red-600";
    default:
      return "bg-slate-100 text-slate-600";
  }
};

const StepIndicator = ({ step }) => {
  const steps = ["Basics", "Schedule & Targeting", "Review & Activate"];

  return (
    <div className="border-b border-slate-200 px-8 py-4">
      <div className="flex items-center justify-center gap-4">
        {steps.map((label, index) => {
          const number = index + 1;
          const done = number < step;
          const active = number === step;

          return (
            <React.Fragment key={label}>
              <div className="flex flex-col items-center gap-1">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full border-2 text-sm font-bold ${
                    done || active
                      ? "border-emerald-500 bg-emerald-500 text-white"
                      : "border-slate-300 bg-white text-slate-400"
                  }`}
                >
                  {done ? <Check className="h-4 w-4" /> : number}
                </div>
                <span className={`text-xs ${active ? "font-semibold text-slate-900" : "text-slate-500"}`}>
                  {label}
                </span>
              </div>
              {index < steps.length - 1 && (
                <div className={`h-0.5 w-24 ${number < step ? "bg-emerald-500" : "bg-slate-200"}`} />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

const AnalyticsDashboard = () => {
  const [analytics, setAnalytics] = useState(null);
  const [redemptionTrendData, setRedemptionTrendData] = useState([]);
  const [performanceByTypeData, setPerformanceByTypeData] = useState([]);
  const [segmentBreakdownData, setSegmentBreakdownData] = useState([]);
  const [topPromotionsByRoiData, setTopPromotionsByRoiData] = useState([]);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState("");

  useEffect(() => {
    const loadAnalytics = async () => {
      setAnalyticsLoading(true);
      setAnalyticsError("");

      try {
        const [overviewRes, trendRes, performanceRes, segmentRes, topRoiRes] =
          await Promise.all([
            api.get("/api/promotions/analytics/overview"),
            api.get("/api/promotions/analytics/redemptions"),
            api.get("/api/promotions/analytics/performance-by-type"),
            api.get("/api/promotions/analytics/segments"),
            api.get("/api/promotions/analytics/top-roi"),
          ]);

        setAnalytics(overviewRes.data || {});
        setRedemptionTrendData(Array.isArray(trendRes.data) ? trendRes.data : []);
        setPerformanceByTypeData(Array.isArray(performanceRes.data) ? performanceRes.data : []);
        setSegmentBreakdownData(Array.isArray(segmentRes.data) ? segmentRes.data : []);
        setTopPromotionsByRoiData(Array.isArray(topRoiRes.data) ? topRoiRes.data : []);
      } catch (error) {
        console.error("Failed to load promotion analytics:", error);
        setAnalyticsError(
          typeof error?.response?.data === "string"
            ? error.response.data
            : error?.response?.data?.message ||
                error?.response?.data?.error ||
                "Failed to load analytics from backend."
        );
      } finally {
        setAnalyticsLoading(false);
      }
    };

    loadAnalytics();
  }, []);

  const formatNumber = (value) => Number(value || 0).toLocaleString("en-ZA");
  const formatGrowth = (value, suffix = "%") => {
    const number = Number(value || 0);
    return `${number >= 0 ? "↗ +" : "↘ "}${number}${suffix} from last month`;
  };

  const metricCards = [
    {
      label: "Active Promotions",
      value: formatNumber(analytics?.activePromotions),
      sub: `of ${formatNumber(analytics?.totalPromotions)} total`,
      icon: Check,
      tone: "emerald",
    },
    {
      label: "Redemptions This Month",
      value: formatNumber(analytics?.monthlyRedemptions),
      sub: formatGrowth(analytics?.redemptionGrowth),
      icon: ShoppingCart,
      tone: "slate",
    },
    {
      label: "Revenue Impact",
      value: formatCurrency(analytics?.revenueImpact || 0),
      sub: formatGrowth(analytics?.revenueGrowth),
      icon: Wallet,
      tone: "emerald",
    },
    {
      label: "Average ROI",
      value: `${Number(analytics?.averageRoi || 0)}%`,
      sub: formatGrowth(analytics?.roiGrowth, "pp"),
      icon: TrendingUp,
      tone: "amber",
    },
  ];

  if (analyticsLoading) {
    return (
      <div className="p-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-500 shadow-sm">
          Loading analytics...
        </div>
      </div>
    );
  }

  if (analyticsError) {
    return (
      <div className="p-6">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-10 text-center text-red-600 shadow-sm">
          {analyticsError}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {metricCards.map(({ label, value, sub, icon: Icon, tone }) => (
          <div key={label} className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">{label}</p>
                <p className="mt-8 text-4xl font-bold text-slate-950">{value}</p>
                <p
                  className={`mt-2 text-sm font-semibold ${
                    String(sub).includes("↘")
                      ? "text-red-500"
                      : String(sub).includes("↗")
                      ? "text-emerald-500"
                      : "text-slate-500"
                  }`}
                >
                  {sub}
                </p>
              </div>
              <div
                className={`rounded-full p-3 ${
                  tone === "emerald"
                    ? "bg-emerald-100 text-emerald-500"
                    : tone === "amber"
                    ? "bg-amber-100 text-amber-500"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                <Icon className="h-5 w-5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold">Redemptions Over Time</h2>
          <p className="text-sm text-slate-500">Daily redemption count across all promotions</p>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={redemptionTrendData} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} interval={1} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Line type="monotone" dataKey="redemptions" stroke="#00c853" strokeWidth={3} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold">Performance by Type</h2>
          <div className="mt-8 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={performanceByTypeData} layout="vertical" margin={{ top: 0, right: 20, left: 40, bottom: 0 }}>
                <XAxis type="number" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="type" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} width={120} />
                <Tooltip />
                <Bar dataKey="redemptions" fill="#00c853" radius={[0, 4, 4, 0]} barSize={30} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold">Redemptions by Segment</h2>
          <div className="mt-6 flex flex-col items-center">
            <div className="relative h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={segmentBreakdownData} dataKey="value" innerRadius={60} outerRadius={105} startAngle={90} endAngle={-270}>
                    {segmentBreakdownData.map((entry, index) => (
                      <Cell key={entry.name} fill={entry.color || ["#00c853", "#ffb000", "#003b7a", "#a6a6a6"][index % 4]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => `${value}%`} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <p className="text-3xl font-bold">
                  {formatNumber(segmentBreakdownData.reduce((sum, item) => sum + Number(item.redemptions || 0), 0))}
                </p>
                <p className="text-sm text-slate-500">Total</p>
              </div>
            </div>
            <div className="flex flex-wrap justify-center gap-5 text-sm">
              {segmentBreakdownData.map((item, index) => (
                <div key={item.name} className="flex items-center gap-2">
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: item.color || ["#00c853", "#ffb000", "#003b7a", "#a6a6a6"][index % 4] }}
                  />
                  <span>{item.name}</span>
                  <span className="text-slate-500">{item.value}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold">Top 5 Promotions by ROI</h2>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-100 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Promotion</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">ROI</th>
                  <th className="px-4 py-3">Revenue</th>
                  <th className="px-4 py-3">Redemptions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {topPromotionsByRoiData.map((promotion) => (
                  <tr key={promotion.id || promotion.title}>
                    <td className="px-4 py-4 font-semibold">{promotion.title}</td>
                    <td className="px-4 py-4 text-slate-600">{promotion.type}</td>
                    <td className="px-4 py-4">
                      <span className={`rounded-md px-2 py-1 text-xs font-bold ${getStatusStyle(promotion.status)}`}>{promotion.status}</span>
                    </td>
                    <td className="px-4 py-4 font-bold">
                      {Number(promotion.roi || 0)}% <span className="text-emerald-500">↗</span>
                    </td>
                    <td className="px-4 py-4 font-semibold">{formatCurrency(promotion.revenue || 0)}</td>
                    <td className="px-4 py-4 font-semibold">{formatNumber(promotion.redemptions)}</td>
                  </tr>
                ))}
                {topPromotionsByRoiData.length === 0 && (
                  <tr>
                    <td colSpan="6" className="px-4 py-8 text-center text-slate-500">
                      No ROI analytics available yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

const PromotionDetailDrawer = ({ promotion, onClose, onEdit, onDuplicate, onDeactivate, onActivate }) => {
  if (!promotion) return null;

  const status = promotion.status || "DRAFT";
  const isActive = status === "ACTIVE";
  const canDeactivate = status === "ACTIVE" || status === "SCHEDULED";
  const canActivate = status === "DEACTIVATED" || status === "AUTO-DEACTIVATED";
  const createdBy = promotion.createdByName || promotion.createdBy || promotion.createdByEmail || "SYSTEM";
  const updatedBy = promotion.updatedByName || promotion.updatedBy || promotion.updatedByEmail || "SYSTEM";
  const createdAt = promotion.createdAt || promotion.createdDate || promotion.created_at;
  const updatedAt = promotion.updatedAt || promotion.updatedDate || promotion.updated_at;
  const branchName = promotion.franchiseName || promotion.branchName || promotion.franchise?.name || "Not assigned";
  const dateRange = `${formatDate(promotion.startDate)}, ${promotion.startTime || "00:00"} → ${formatDate(promotion.endDate)}, ${promotion.endTime || "23:59"}`;
  const timeWindow = `${promotion.startTime || "00:00"} → ${promotion.endTime || "23:59"}${promotion.recurring ? " daily" : ""}`;
  const trendData = Array.from({ length: 14 }, (_, index) => ({
    date: `${index + 1}`,
    redemptions: Math.max(0, Number(promotion.redemptions || 0) % 20 + ((index * 7) % 18)),
  }));

  const detailRows = [
    ["Type", getTypeLabel(promotion.type)],
    ["Mechanics", getMechanicLabel(promotion)],
    ["Min Spend", promotion.minSpend ? formatCurrency(promotion.minSpend) : "No minimum"],
    ["Date Range", dateRange],
    ["Recurrence", promotion.recurrenceLabel || promotion.recurrencePattern || (promotion.recurring ? "Recurring" : "No")],
    ["Time Window", timeWindow],
    ["Target Segment", getSegmentLabel(promotion.segment)],
    ["WhatsApp", promotion.whatsappVisible ? "Visible in Promos menu" : "Hidden from WhatsApp"],
    ["Applies To", appliesToOptions.find(([id]) => id === promotion.appliesTo)?.[1] || "All Items"],
    ["Branch", branchName],
    ["Description", promotion.description || "No description"],
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/55">
      <button type="button" aria-label="Close details" className="flex-1" onClick={onClose} />

      <aside className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold text-slate-950">{promotion.title || "Promotion Details"}</h2>
            <span className={`inline-flex items-center rounded-md px-3 py-1 text-xs font-bold ${getStatusStyle(status)}`}>
              {isActive && <span className="mr-1 h-2 w-2 rounded-full bg-emerald-400" />}
              {status}
            </span>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          <section>
            <h3 className="mb-4 text-lg font-bold text-slate-950">Configuration</h3>
            <div className="space-y-3 text-sm">
              {detailRows.map(([label, value]) => (
                <div key={label} className="grid grid-cols-[130px_1fr] gap-4">
                  <span className="text-right text-xs font-bold uppercase tracking-wide text-slate-500">{label}</span>
                  <span className={label === "WhatsApp" && promotion.whatsappVisible ? "font-semibold text-emerald-600" : "font-semibold text-slate-800"}>
                    {value}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <div className="my-6 border-t border-slate-200" />

          <section>
            <h3 className="mb-4 text-lg font-bold text-slate-950">Performance</h3>
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-lg bg-slate-100 p-4">
                <p className="text-2xl font-bold text-slate-950">{formatRoi(promotion.roi)}</p>
                <p className="mt-1 text-xs text-slate-500">Return on Investment</p>
              </div>
              <div className="rounded-lg bg-slate-100 p-4">
                <p className="text-2xl font-bold text-slate-950">{promotion.revenue ? formatCurrency(promotion.revenue) : "—"}</p>
                <p className="mt-1 text-xs text-slate-500">Revenue Impact</p>
              </div>
              <div className="rounded-lg bg-slate-100 p-4">
                <p className="text-2xl font-bold text-slate-950">{Number(promotion.redemptions || 0).toLocaleString("en-ZA")}</p>
                <p className="mt-1 text-xs text-slate-500">Total Redemptions</p>
              </div>
            </div>
          </section>

          <div className="my-6 border-t border-slate-200" />

          <section>
            <h3 className="mb-4 text-lg font-bold text-slate-950">Redemption Trend</h3>
            <div className="h-44 min-h-[176px] w-full min-w-0 rounded-lg bg-slate-100 p-3">
              <ResponsiveContainer width="100%" height={150}>
                <LineChart data={trendData} margin={{ top: 10, right: 15, left: 0, bottom: 0 }}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Line type="monotone" dataKey="redemptions" stroke="#00c853" strokeWidth={3} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          <div className="my-6 border-t border-slate-200" />

          <section>
            <h3 className="mb-4 text-lg font-bold text-slate-950">Audit History</h3>
            <div className="space-y-5">
              <div className="relative pl-5">
                <span className="absolute left-0 top-1.5 h-2 w-2 rounded-full bg-emerald-500" />
                <p className="font-bold text-slate-900">Created by {createdBy}</p>
                <p className="text-sm text-slate-500">{createdAt ? formatDate(createdAt) : "Date not available"}</p>
                <p className="text-sm text-slate-500">{branchName}</p>
              </div>
              {updatedAt && (
                <div className="relative pl-5">
                  <span className="absolute left-0 top-1.5 h-2 w-2 rounded-full bg-emerald-500" />
                  <p className="font-bold text-slate-900">Updated by {updatedBy}</p>
                  <p className="text-sm text-slate-500">{formatDate(updatedAt)}</p>
                  <p className="text-sm text-slate-500">Promotion details changed</p>
                </div>
              )}
              {isActive && (
                <div className="relative pl-5">
                  <span className="absolute left-0 top-1.5 h-2 w-2 rounded-full bg-emerald-500" />
                  <p className="font-bold text-slate-900">Activated by {updatedBy}</p>
                  <p className="text-sm text-slate-500">{formatDate(promotion.startDate)}</p>
                  <p className="text-sm text-slate-500">Promotion went live</p>
                </div>
              )}
            </div>
          </section>
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-200 bg-white px-6 py-4">
          <button type="button" onClick={() => onEdit(promotion)} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 font-semibold hover:bg-slate-50">
            <Edit className="h-4 w-4" /> Edit
          </button>
          <button type="button" onClick={() => onDuplicate(promotion)} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 font-semibold hover:bg-slate-50">
            <Copy className="h-4 w-4" /> Duplicate
          </button>
          {canDeactivate && (
            <button type="button" onClick={() => onDeactivate(promotion)} className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2 font-semibold text-red-600 hover:bg-red-50">
              <X className="h-4 w-4" /> Deactivate
            </button>
          )}
          {canActivate && (
            <button type="button" onClick={() => onActivate(promotion)} className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 font-bold text-white hover:bg-emerald-600">
              <Check className="h-4 w-4" /> Activate
            </button>
          )}
        </div>
      </aside>
    </div>
  );
};

const PromotionsPage = () => {
  const [franchises, setFranchises] = useState([]);
  const [promotions, setPromotions] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [segmentFilter, setSegmentFilter] = useState("ALL");
  const [visibilityFilter, setVisibilityFilter] = useState("ALL");
  const [activeTab, setActiveTab] = useState("PROMOTIONS");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [editingId, setEditingId] = useState(null);
  const [expandedCategories, setExpandedCategories] = useState({});
  const [freeItemSearch, setFreeItemSearch] = useState("");
  const [openMenuId, setOpenMenuId] = useState(null);
  const [selectedPromotion, setSelectedPromotion] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);

      try {
        const franchiseResponse = await api.get(FRANCHISE_API);
        const franchiseData = Array.isArray(franchiseResponse.data)
          ? franchiseResponse.data
          : [];

        setFranchises(franchiseData);

        if (franchiseData.length > 0) {
          setForm((prev) => ({
            ...prev,
            franchiseId: prev.franchiseId || String(franchiseData[0].id),
          }));
        }

        const promotionResponse = await api.get("/api/promotions");
        const promotionData = Array.isArray(promotionResponse.data)
          ? promotionResponse.data
          : [];

        setPromotions(promotionData);
      } catch (error) {
        console.error("Failed to load promotion data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const filteredPromotions = useMemo(() => {
    const searchValue = query.trim().toLowerCase();

    return promotions.filter((promotion) => {
      const matchesSearch =
        !searchValue ||
        [promotion.title, promotion.description, promotion.couponCode]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(searchValue));
      const matchesStatus = statusFilter === "ALL" || promotion.status === statusFilter;
      const matchesType =
        typeFilter === "ALL" ||
        promotion.type === typeFilter ||
        // The "Coupon Code" filter option matches both coupon variants. (EES-2121)
        (typeFilter === "COUPON_CODE" && isCoupon(promotion.type));
      const matchesSegment = segmentFilter === "ALL" || promotion.segment === segmentFilter;
      const matchesVisibility =
        visibilityFilter === "ALL" ||
        (visibilityFilter === "WHATSAPP" && promotion.whatsappVisible) ||
        (visibilityFilter === "PORTAL" && !promotion.whatsappVisible);

      return matchesSearch && matchesStatus && matchesType && matchesSegment && matchesVisibility;
    });
  }, [promotions, query, statusFilter, typeFilter, segmentFilter, visibilityFilter]);

  const selectedFranchise = useMemo(() => {
    if (!franchises.length) return null;
    return franchises.find((franchise) => String(franchise.id) === String(form.franchiseId)) || franchises[0];
  }, [franchises, form.franchiseId]);

  const menuItems = useMemo(() => {
    return Array.isArray(selectedFranchise?.menus) ? selectedFranchise.menus : [];
  }, [selectedFranchise]);

  const menuCategories = useMemo(() => {
    const grouped = {};

    menuItems.forEach((item) => {
      const categoryName =
        item.categoryName ||
        item.category_name ||
        item.category?.categoryName ||
        item.category?.name ||
        item.category ||
        "Uncategorised";

      if (!grouped[categoryName]) grouped[categoryName] = [];
      grouped[categoryName].push(item);
    });

    return grouped;
  }, [menuItems]);

  const filteredMenuCategories = useMemo(() => {
    const search = freeItemSearch.trim().toLowerCase();
    if (!search) return menuCategories;

    return Object.entries(menuCategories).reduce((acc, [category, items]) => {
      const matches = items.filter((item) =>
        [item.name, item.itemName, item.menuName, item.description]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(search))
      );

      if (matches.length > 0) acc[category] = matches;
      return acc;
    }, {});
  }, [menuCategories, freeItemSearch]);

  const toggleCategory = (category) => {
    setExpandedCategories((prev) => ({
      ...prev,
      [category]: !prev[category],
    }));
  };

  const toggleFreeItem = (itemId) => {
    setForm((prev) => {
      const selectedIds = Array.isArray(prev.freeItemIds) ? prev.freeItemIds : [];
      const exists = selectedIds.some((id) => String(id) === String(itemId));

      return {
        ...prev,
        freeItemIds: exists
          ? selectedIds.filter((id) => String(id) !== String(itemId))
          : [...selectedIds, itemId],
      };
    });
  };

  const openCreateModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setStep(1);
    setIsModalOpen(true);
  };

  const handleEdit = (promotion) => {
    setEditingId(promotion.id);
    // EES-2121: a stored coupon type is "COUPON_CODE" (fixed) or "COUPON_CODE_PERCENTAGE"
    // (percentage). Normalize the form type back to "COUPON_CODE" and recover the kind so the
    // coupon card highlights and the discount-kind toggle reflects the saved value.
    const couponKind = isCouponPercentage(promotion.type) ? "PERCENTAGE" : "FIXED";
    setForm({
      ...emptyForm,
      ...promotion,
      type: isCoupon(promotion.type) ? "COUPON_CODE" : promotion.type,
      couponDiscountKind: isCoupon(promotion.type) ? couponKind : emptyForm.couponDiscountKind,
      discountValue: String(promotion.discountValue || ""),
      minSpend: String(promotion.minSpend || ""),
      maxDiscount: String(promotion.maxDiscount || ""),
    });
    setStep(1);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setStep(1);
    setEditingId(null);
    setOpenMenuId(null);
    setForm(emptyForm);
  };

  const validateStep = () => {
    if (step === 1) {
      if (!form.title.trim()) return "Promotion name is required.";
      if (!form.discountValue || Number(form.discountValue) <= 0) return "Enter a valid discount value.";
      if (form.type === "PERCENTAGE" && Number(form.discountValue) > 100) return "Percentage cannot exceed 100%.";
      if (form.type === "HAPPY_HOUR" && (!form.fixedPrice || Number(form.fixedPrice) <= 0)) return "Enter a valid fixed price.";
      if (isCoupon(form.type)) {
        if (!form.couponCode.trim()) return "Coupon code is required.";
        if (form.couponDiscountKind === "PERCENTAGE" && Number(form.discountValue) > 100) {
          return "Percentage cannot exceed 100%.";
        }
      }
      if (form.type === "BUY_X_GET_Y") {
        if (!form.buyQuantity || Number(form.buyQuantity) < 1) return "Buy quantity must be at least 1.";
        if (!form.getQuantity || Number(form.getQuantity) < 1) return "Get quantity must be at least 1.";
        if (!Array.isArray(form.freeItemIds) || form.freeItemIds.length === 0) return "Select at least one free item.";
      }
    }

    if (step === 2) {
      if (!form.startDate || !form.endDate) return "Start and end dates are required.";
      if (new Date(form.endDate) < new Date(form.startDate)) return "End date cannot be before start date.";
    }

    return null;
  };

  const nextStep = () => {
    const message = validateStep();
    if (message) {
      alert(message);
      return;
    }
    setStep((prev) => Math.min(prev + 1, 3));
  };

  const savePromotion = async (status = "ACTIVE") => {
    // EES-2121: for a coupon, encode the chosen discount kind into the type the backend stores.
    // A PERCENTAGE coupon is sent as "COUPON_CODE_PERCENTAGE" (contains "PERCENTAGE", so the
    // backend's computeDiscount treats it as a percentage); a fixed coupon stays "COUPON_CODE"
    // (treated as a fixed Rand amount). Non-coupon types are unchanged.
    const outgoingType = isCoupon(form.type)
      ? (form.couponDiscountKind === "PERCENTAGE" ? "COUPON_CODE_PERCENTAGE" : "COUPON_CODE")
      : form.type;

    const payload = {
      title: form.title,
      description: form.description,
      franchiseId: Number(form.franchiseId),
      type: outgoingType,
      discountValue: Number(form.discountValue || form.fixedPrice || 0),
      minSpend: form.minSpend ? Number(form.minSpend) : 0,
      maxDiscount: form.maxDiscount ? Number(form.maxDiscount) : null,
      fixedPrice: form.fixedPrice ? Number(form.fixedPrice) : null,
      couponCode: form.couponCode || null,
      buyQuantity: form.buyQuantity ? Number(form.buyQuantity) : null,
      getQuantity: form.getQuantity ? Number(form.getQuantity) : null,
      freeItemIds: Array.isArray(form.freeItemIds) ? form.freeItemIds : [],
      categoryIds: Array.isArray(form.categoryIds) ? form.categoryIds : [],
      specificItemIds: Array.isArray(form.specificItemIds) ? form.specificItemIds : [],
      startDate: form.startDate,
      endDate: form.endDate,
      startTime: form.startTime,
      endTime: form.endTime,
      recurring: Boolean(form.recurring),
      recurrencePattern: form.recurrencePattern || null,
      segment: form.segment,
      appliesTo: form.appliesTo,
      whatsappVisible: Boolean(form.whatsappVisible),
      status,
    };

    try {
      let response;

      if (editingId) {
        response = await api.put(`/api/promotions/${editingId}`, payload);
      } else {
        response = await api.post("/api/promotions", payload);
      }

      const savedPromotion = response.data?.promotion || response.data;

      if (selectedPromotion && String(selectedPromotion.id) === String(savedPromotion.id)) {
        setSelectedPromotion(savedPromotion);
      }

      setPromotions((prev) => {
        if (editingId) {
          return prev.map((item) =>
            String(item.id) === String(editingId) ? savedPromotion : item
          );
        }

        return [savedPromotion, ...prev];
      });

      trackUserAction("BUTTON_CLICK", {
        message: `${editingId ? "Updated" : "Created"} promotion: ${payload.title}`,
      });

      closeModal();
    } catch (error) {
      console.error("Failed to save promotion:", error);

      alert(
        typeof error?.response?.data === "string"
          ? error.response.data
          : error?.response?.data?.message ||
            error?.response?.data?.error ||
            "Failed to save promotion"
      );
    }
  };

  const activatePromotion = () => {
    const message = validateStep();
    if (message) {
      alert(message);
      return;
    }
    savePromotion("ACTIVE");
  };

  const deletePromotion = async (promotionId) => {
    if (!promotionId) {
      alert("Promotion ID is missing.");
      return;
    }

    if (!window.confirm("Delete this promotion?")) return;

    try {
      await api.delete(`/api/promotions/${promotionId}`);

      setPromotions((prev) =>
        prev.filter((promotion) => String(promotion.id) !== String(promotionId))
      );

      trackUserAction("BUTTON_CLICK", {
        message: `Deleted promotion ID: ${promotionId}`,
      });
    } catch (error) {
      console.error("Failed to delete promotion:", error);

      alert(
        typeof error?.response?.data === "string"
          ? error.response.data
          : error?.response?.data?.message ||
            error?.response?.data?.error ||
            "Failed to delete promotion"
      );
    }
  };

  const getPromotionAccentClass = (status) => {
    switch (status) {
      case "ACTIVE":
        return "border-l-4 border-l-emerald-500";
      case "SCHEDULED":
        return "border-l-4 border-l-amber-500";
      case "DRAFT":
        return "border-l-4 border-l-slate-500";
      case "EXPIRED":
      case "AUTO-DEACTIVATED":
      case "DEACTIVATED":
        return "border-l-4 border-l-slate-300 opacity-70";
      default:
        return "";
    }
  };

  const getPromotionIcon = (type) => {
    if (type === "PERCENTAGE") return BadgePercent;
    if (type === "HAPPY_HOUR") return Clock3;
    if (isCoupon(type)) return Tag;
    if (type === "BUY_X_GET_Y") return Gift;
    return BadgePercent;
  };

  const formatRoi = (value) => {
    if (value === undefined || value === null || value === "") return "—";
    const textValue = String(value);
    return textValue.includes("%") ? textValue : `${textValue}%`;
  };

  const formatLastEdited = (value) => {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return `Last edited ${date.toLocaleDateString("en-ZA", {
      day: "2-digit",
      month: "short",
    })}`;
  };

  const handleViewDetails = (promotion) => {
    setSelectedPromotion(promotion);
    setOpenMenuId(null);
  };

  const handleDuplicate = (promotion) => {
    setEditingId(null);
    // EES-2121: mirror handleEdit — normalize a coupon's stored type back to "COUPON_CODE" and
    // recover its discount kind so the duplicated draft renders the coupon fields correctly.
    const couponKind = isCouponPercentage(promotion.type) ? "PERCENTAGE" : "FIXED";
    setForm({
      ...emptyForm,
      ...promotion,
      id: undefined,
      type: isCoupon(promotion.type) ? "COUPON_CODE" : promotion.type,
      couponDiscountKind: isCoupon(promotion.type) ? couponKind : emptyForm.couponDiscountKind,
      title: `${promotion.title || "Promotion"} Copy`,
      status: "DRAFT",
      discountValue: String(promotion.discountValue || ""),
      minSpend: String(promotion.minSpend || ""),
      maxDiscount: String(promotion.maxDiscount || ""),
      fixedPrice: String(promotion.fixedPrice || ""),
    });
    setStep(1);
    setIsModalOpen(true);
    setOpenMenuId(null);
  };

  const updatePromotionStatus = async (promotion, nextStatus) => {
    if (!promotion?.id) return;

    const actionLabel = nextStatus === "ACTIVE" ? "activate" : "deactivate";
    if (!window.confirm(`${actionLabel.charAt(0).toUpperCase() + actionLabel.slice(1)} this promotion?`)) return;

    const payload = {
      title: promotion.title,
      description: promotion.description,
      franchiseId: Number(promotion.franchiseId || promotion.franchise?.id || form.franchiseId || 0),
      type: promotion.type,
      discountValue: Number(promotion.discountValue || 0),
      minSpend: promotion.minSpend ? Number(promotion.minSpend) : 0,
      maxDiscount: promotion.maxDiscount ? Number(promotion.maxDiscount) : null,
      fixedPrice: promotion.fixedPrice ? Number(promotion.fixedPrice) : null,
      couponCode: promotion.couponCode || null,
      buyQuantity: promotion.buyQuantity ? Number(promotion.buyQuantity) : null,
      getQuantity: promotion.getQuantity ? Number(promotion.getQuantity) : null,
      freeItemIds: Array.isArray(promotion.freeItemIds) ? promotion.freeItemIds : [],
      categoryIds: Array.isArray(promotion.categoryIds) ? promotion.categoryIds : [],
      specificItemIds: Array.isArray(promotion.specificItemIds) ? promotion.specificItemIds : [],
      startDate: promotion.startDate,
      endDate: promotion.endDate,
      startTime: promotion.startTime || "00:00",
      endTime: promotion.endTime || "23:59",
      recurring: Boolean(promotion.recurring),
      recurrencePattern: promotion.recurrencePattern || null,
      segment: promotion.segment || "ALL",
      appliesTo: promotion.appliesTo || "ALL_ITEMS",
      whatsappVisible: Boolean(promotion.whatsappVisible),
      status: nextStatus,
    };

    try {
      const response = await api.put(`/api/promotions/${promotion.id}`, payload);
      const updatedPromotion = response.data?.promotion || response.data || { ...promotion, status: nextStatus };

      if (selectedPromotion && String(selectedPromotion.id) === String(promotion.id)) {
        setSelectedPromotion(updatedPromotion);
      }

      setPromotions((prev) =>
        prev.map((item) =>
          String(item.id) === String(promotion.id) ? updatedPromotion : item
        )
      );

      trackUserAction("BUTTON_CLICK", {
        message: `${nextStatus === "ACTIVE" ? "Activated" : "Deactivated"} promotion: ${promotion.title}`,
      });

      setOpenMenuId(null);
    } catch (error) {
      console.error(`Failed to ${actionLabel} promotion:`, error);
      alert(
        typeof error?.response?.data === "string"
          ? error.response.data
          : error?.response?.data?.message ||
            error?.response?.data?.error ||
            `Failed to ${actionLabel} promotion`
      );
    }
  };

  const deactivatePromotion = (promotion) => updatePromotionStatus(promotion, "DEACTIVATED");
  const activatePromotionAgain = (promotion) => updatePromotionStatus(promotion, "ACTIVE");

  const submitFinalPromotion = () => {
    const message = validateStep();
    if (message) {
      alert(message);
      return;
    }

    const finalStatus = editingId && form.status !== "DRAFT"
      ? form.status || "ACTIVE"
      : "ACTIVE";

    savePromotion(finalStatus);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="border-b border-slate-200 bg-slate-100 px-6 py-6">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
          <div>
            <div className="mb-2 text-sm text-slate-500">
              Dashboard <span className="mx-2">/</span> <span className="font-semibold text-slate-900">Promotions</span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-950">Promotions</h1>
            <p className="mt-2 text-sm text-slate-600">Create, schedule, and track offers for your WhatsApp customers</p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setActiveTab("ANALYTICS")}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold shadow-sm hover:bg-slate-50"
            >
              <BarChart3 className="h-4 w-4" /> View Analytics
            </button>
            <button type="button" className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold shadow-sm hover:bg-slate-50">
              <Download className="h-4 w-4" /> Export Report
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-600"
            >
              <Plus className="h-4 w-4" /> Create Promotion
            </button>
          </div>
        </div>

        <div className="mt-6 flex gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("PROMOTIONS")}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${activeTab === "PROMOTIONS" ? "bg-white shadow-sm" : "text-slate-600"}`}
          >
            Promotions
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("ANALYTICS")}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${activeTab === "ANALYTICS" ? "bg-white shadow-sm" : "text-slate-600"}`}
          >
            Analytics
          </button>
        </div>
      </div>

      {activeTab === "PROMOTIONS" && (
        <div className="border-b border-slate-200 bg-white px-6 py-4">
          <div className="grid gap-3 md:grid-cols-5">
            <div className="relative md:col-span-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by name or code..."
                className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="h-10 rounded-lg border border-slate-200 bg-slate-100 px-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100">
              <option value="ALL">All</option>
              <option value="ACTIVE">Active</option>
              <option value="SCHEDULED">Scheduled</option>
              <option value="DRAFT">Draft</option>
              <option value="EXPIRED">Expired</option>
              <option value="AUTO-DEACTIVATED">Auto-deactivated</option>
              <option value="DEACTIVATED">Deactivated</option>
            </select>
            <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)} className="h-10 rounded-lg border border-slate-200 bg-slate-100 px-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100">
              <option value="ALL">All Types</option>
              {promotionTypes.map((type) => (
                <option key={type.id} value={type.id}>{type.title}</option>
              ))}
            </select>
            <select value={segmentFilter} onChange={(event) => setSegmentFilter(event.target.value)} className="h-10 rounded-lg border border-slate-200 bg-slate-100 px-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100">
              <option value="ALL">All Segments</option>
              {customerSegments.map(([id, label]) => (
                <option key={id} value={id}>{label}</option>
              ))}
            </select>
            <select value={visibilityFilter} onChange={(event) => setVisibilityFilter(event.target.value)} className="h-10 rounded-lg border border-slate-200 bg-slate-100 px-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100">
              <option value="ALL">All Promotions</option>
              <option value="WHATSAPP">WhatsApp Visible</option>
              <option value="PORTAL">Portal Only</option>
            </select>
          </div>
        </div>
      )}

      {activeTab === "ANALYTICS" ? (
        <AnalyticsDashboard />
      ) : (
        <div className="p-6">
          {loading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-500 shadow-sm">Loading promotions data...</div>
          ) : filteredPromotions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <BadgePercent className="mx-auto mb-3 h-10 w-10 text-slate-400" />
              <h3 className="text-lg font-semibold">No promotions found</h3>
              <p className="mt-1 text-sm text-slate-500">Create your first promotion to start tracking customer offers.</p>
            </div>
          ) : (
            <div className="grid gap-5 lg:grid-cols-2 2xl:grid-cols-3">
              {filteredPromotions.map((promotion) => {
                const PromotionIcon = getPromotionIcon(promotion.type);
                const isInactive =
                  promotion.status === "EXPIRED" ||
                  promotion.status === "AUTO-DEACTIVATED" ||
                  promotion.status === "DEACTIVATED";
                const canDeactivate =
                  promotion.status === "ACTIVE" || promotion.status === "SCHEDULED";
                const canActivateAgain =
                  promotion.status === "DEACTIVATED" || promotion.status === "AUTO-DEACTIVATED";

                return (
                  <div
                    key={promotion.id}
                    onClick={() => setSelectedPromotion(promotion)}
                    className={`relative cursor-pointer overflow-visible rounded-lg border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${getPromotionAccentClass(promotion.status)}`}
                  >
                    <div className="p-5">
                      <div className="mb-4 flex items-start justify-between gap-4">
                        <span className={`inline-flex items-center rounded-md px-3 py-1 text-xs font-bold ${getStatusStyle(promotion.status)}`}>
                          {promotion.status === "ACTIVE" && <span className="mr-1 h-2 w-2 rounded-full bg-emerald-400" />}
                          {promotion.status}
                        </span>

                        <div className="relative flex items-center gap-3 text-slate-500" onClick={(event) => event.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => handleEdit(promotion)}
                            title="Edit"
                            className="rounded-md p-1.5 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Edit className="h-4 w-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDuplicate(promotion)}
                            title="Duplicate"
                            className="rounded-md p-1.5 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Copy className="h-4 w-4" />
                          </button>

                          {canDeactivate && (
                            <button
                              type="button"
                              onClick={() => deactivatePromotion(promotion)}
                              title="Deactivate"
                              className="rounded-md p-1.5 text-red-500 hover:bg-red-50"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          )}

                          {canActivateAgain && (
                            <button
                              type="button"
                              onClick={() => activatePromotionAgain(promotion)}
                              title="Activate"
                              className="rounded-md p-1.5 text-emerald-600 hover:bg-emerald-50"
                            >
                              <Check className="h-4 w-4" />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              setOpenMenuId((current) =>
                                String(current) === String(promotion.id) ? null : promotion.id
                              )
                            }
                            title="More actions"
                            className="rounded-md p-1.5 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <MoreVertical className="h-4 w-4" />
                          </button>

                          <PromotionIcon className="h-5 w-5" />

                          {String(openMenuId) === String(promotion.id) && (
                            <div className="absolute right-8 top-9 z-20 w-44 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-xl">
                              <button
                                type="button"
                                onClick={() => handleViewDetails(promotion)}
                                className="block w-full px-4 py-2.5 text-left text-sm font-medium text-slate-900 hover:bg-slate-100"
                              >
                                View Details
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  handleEdit(promotion);
                                  setOpenMenuId(null);
                                }}
                                className="block w-full px-4 py-2.5 text-left text-sm font-medium text-slate-900 hover:bg-slate-100"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDuplicate(promotion)}
                                className="block w-full px-4 py-2.5 text-left text-sm font-medium text-slate-900 hover:bg-slate-100"
                              >
                                Duplicate
                              </button>
                              {canDeactivate && (
                                <button
                                  type="button"
                                  onClick={() => deactivatePromotion(promotion)}
                                  className="block w-full px-4 py-2.5 text-left text-sm font-medium text-red-600 hover:bg-red-50"
                                >
                                  Deactivate
                                </button>
                              )}

                              {canActivateAgain && (
                                <button
                                  type="button"
                                  onClick={() => activatePromotionAgain(promotion)}
                                  className="block w-full px-4 py-2.5 text-left text-sm font-medium text-emerald-600 hover:bg-emerald-50"
                                >
                                  Activate
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className={isInactive ? "line-through" : ""}>
                        <h3 className="text-xl font-bold text-slate-950">{promotion.title}</h3>
                      </div>

                      <p className="mt-2 text-sm text-slate-500">
                        {formatDate(promotion.startDate)} → {formatDate(promotion.endDate)}
                        {promotion.recurrenceLabel && <span className="text-amber-500"> ({promotion.recurrenceLabel})</span>}
                      </p>

                      <p className="mt-2 text-sm font-semibold text-slate-900">{getMechanicLabel(promotion)}</p>

                      <p className="mt-2 text-sm text-slate-500">
                        Min Spend: {promotion.minSpend ? formatCurrency(promotion.minSpend) : "None"}
                      </p>

                      <p className="text-sm text-slate-500">Target: {getSegmentLabel(promotion.segment)}</p>

                      <p className="mt-2 inline-flex items-center gap-1 text-sm text-slate-500">
                        {promotion.whatsappVisible ? <Eye className="h-4 w-4 text-emerald-500" /> : <EyeOff className="h-4 w-4 text-slate-400" />}
                        {promotion.whatsappVisible ? "Visible in WhatsApp" : "Portal only"}
                      </p>

                      <p className="mt-1 text-sm text-slate-500">
                        Created by: {promotion.createdByName || promotion.createdBy || promotion.createdByEmail || "SYSTEM"}
                      </p>

                      {formatLastEdited(promotion.updatedAt) && (
                        <p className="mt-1 text-sm text-slate-500">{formatLastEdited(promotion.updatedAt)}</p>
                      )}
                    </div>

                    <div className="grid grid-cols-3 border-t border-slate-200 bg-slate-50 px-5 py-4">
                      <div>
                        <p className="text-xs font-semibold uppercase text-slate-500">ROI</p>
                        <p className="mt-1 text-lg font-bold">{formatRoi(promotion.roi)}</p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold uppercase text-slate-500">Revenue</p>
                        <p className="mt-1 text-lg font-bold">{promotion.revenue ? formatCurrency(promotion.revenue) : "—"}</p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold uppercase text-slate-500">Redemptions</p>
                        <p className="mt-1 text-lg font-bold">{promotion.redemptions || "—"}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <p className="mt-8 text-center text-sm text-slate-500">
            Showing 1–{filteredPromotions.length} of {filteredPromotions.length} promotions
          </p>
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 px-4 py-8">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-hidden rounded-xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-8 py-4">
              <h2 className="text-2xl font-bold">{editingId ? "Edit Promotion" : "Create Promotion"}</h2>
              <button onClick={closeModal} type="button" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <StepIndicator step={step} />

            <div className="max-h-[62vh] overflow-y-auto px-8 py-6">
              {step === 1 && (
                <div className="space-y-6">
                  <label className="block">
                    <span className="text-sm font-semibold">Promotion Name <span className="text-red-500">*</span></span>
                    <input
                      value={form.title}
                      maxLength={50}
                      onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
                      placeholder="e.g., Summer Sizzle Special"
                      className="mt-2 h-12 w-full rounded-lg border border-slate-200 px-4 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                    />
                    <p className="mt-1 text-right text-xs text-slate-500">{form.title.length}/50</p>
                  </label>

                  <label className="block">
                    <span className="text-sm font-semibold">Description <span className="font-normal text-slate-500">(Optional)</span></span>
                    <textarea
                      value={form.description}
                      maxLength={200}
                      onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
                      placeholder="Internal notes about this promotion..."
                      className="mt-2 h-24 w-full resize-none rounded-lg border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                    />
                    <p className="mt-1 text-right text-xs text-slate-500">{form.description.length}/200</p>
                  </label>

                  <div>
                    <p className="mb-3 text-sm font-semibold">Promotion Type <span className="text-red-500">*</span></p>
                    <div className="grid gap-3 md:grid-cols-2">
                      {promotionTypes.map(({ id, title, description, icon: Icon }) => {
                        // The "Coupon Code" card represents both coupon variants
                        // (COUPON_CODE / COUPON_CODE_PERCENTAGE); the kind is tracked separately
                        // in couponDiscountKind. (EES-2121)
                        const selected = id === "COUPON_CODE" ? isCoupon(form.type) : form.type === id;
                        return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setForm((prev) => ({ ...prev, type: id }))}
                          className={`rounded-lg border p-5 text-left transition ${
                            selected ? "border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500" : "border-slate-200 hover:border-slate-300"
                          }`}
                        >
                          <Icon className={`mb-3 h-6 w-6 ${selected ? "text-emerald-500" : "text-slate-500"}`} />
                          <h3 className="text-lg font-bold">{title}</h3>
                          <p className="mt-1 text-sm text-slate-500">{description}</p>
                        </button>
                        );
                      })}
                    </div>
                  </div>

                  {form.type === "PERCENTAGE" && (
                    <label className="block">
                      <span className="text-sm font-semibold">Discount Percentage <span className="text-red-500">*</span></span>
                      <div className="mt-2 flex items-center gap-3">
                        <input
                          type="number"
                          min="1"
                          max="100"
                          step="0.01"
                          value={form.discountValue}
                          onChange={(event) => setForm((prev) => ({ ...prev, discountValue: event.target.value }))}
                          placeholder="e.g., 20"
                          className="h-12 flex-1 rounded-lg border border-slate-200 px-4 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                        />
                        <span className="text-lg font-bold">%</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={Number(form.discountValue || 0)}
                        onChange={(event) => setForm((prev) => ({ ...prev, discountValue: event.target.value }))}
                        className="mt-2 w-full accent-emerald-500"
                      />
                    </label>
                  )}

                  {form.type === "HAPPY_HOUR" && (
                    <>
                      <label className="block">
                        <span className="text-sm font-semibold">Fixed Price (R) <span className="text-red-500">*</span></span>
                        <div className="mt-2 flex h-12 items-center rounded-lg border border-slate-200 px-4 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-100">
                          <span className="mr-3 font-semibold">R</span>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={form.fixedPrice}
                            onChange={(event) =>
                              setForm((prev) => ({
                                ...prev,
                                fixedPrice: event.target.value,
                                discountValue: event.target.value,
                              }))
                            }
                            placeholder="45.00"
                            className="w-full outline-none"
                          />
                        </div>
                      </label>

                      <div>
                        <p className="mb-2 text-sm font-semibold">Time Window <span className="text-red-500">*</span></p>
                        <div className="flex items-center gap-3">
                          <input
                            type="time"
                            value={form.startTime}
                            onChange={(event) => setForm((prev) => ({ ...prev, startTime: event.target.value }))}
                            className="h-11 rounded-lg border border-slate-200 px-3 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                          />
                          <span className="text-slate-500">→</span>
                          <input
                            type="time"
                            value={form.endTime}
                            onChange={(event) => setForm((prev) => ({ ...prev, endTime: event.target.value }))}
                            className="h-11 rounded-lg border border-slate-200 px-3 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                          />
                        </div>
                      </div>
                    </>
                  )}

                  {isCoupon(form.type) && (
                    <div className="space-y-4">
                      <label className="block">
                        <span className="text-sm font-semibold">Coupon Code <span className="text-red-500">*</span></span>
                        <input
                          value={form.couponCode}
                          onChange={(event) =>
                            setForm((prev) => ({
                              ...prev,
                              couponCode: event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""),
                            }))
                          }
                          placeholder="E.G., SUMMER25"
                          className="mt-2 h-12 w-full rounded-lg border border-slate-200 px-4 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                        />
                      </label>

                      {/* EES-2121: coupons must capture how much they take off. Owner picks the
                          discount kind (percentage or fixed Rand) and the value. */}
                      <div>
                        <span className="text-sm font-semibold">Discount Type <span className="text-red-500">*</span></span>
                        <div className="mt-2 grid grid-cols-2 gap-3">
                          {[
                            ["PERCENTAGE", "Percentage (%)"],
                            ["FIXED", "Fixed amount (R)"],
                          ].map(([kind, label]) => (
                            <button
                              key={kind}
                              type="button"
                              onClick={() => setForm((prev) => ({ ...prev, couponDiscountKind: kind }))}
                              className={`rounded-lg border px-4 py-3 text-sm font-semibold transition ${
                                form.couponDiscountKind === kind
                                  ? "border-emerald-500 bg-emerald-50 text-emerald-700 ring-1 ring-emerald-500"
                                  : "border-slate-200 text-slate-600 hover:border-slate-300"
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <label className="block">
                        <span className="text-sm font-semibold">
                          {form.couponDiscountKind === "FIXED" ? "Discount Amount (R)" : "Discount Percentage (%)"}
                          <span className="text-red-500"> *</span>
                        </span>
                        <input
                          type="number"
                          min="0"
                          max={form.couponDiscountKind === "FIXED" ? undefined : "100"}
                          step="0.01"
                          value={form.discountValue}
                          onChange={(event) => setForm((prev) => ({ ...prev, discountValue: event.target.value }))}
                          placeholder={form.couponDiscountKind === "FIXED" ? "e.g., 50" : "e.g., 25"}
                          className="mt-2 h-12 w-full rounded-lg border border-slate-200 px-4 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                        />
                      </label>
                    </div>
                  )}

                  {form.type === "BUY_X_GET_Y" && (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-5">
                      <div className="mb-5 flex items-center gap-2 font-bold text-slate-900">
                        <ShoppingCart className="h-5 w-5 text-emerald-500" />
                        Buy X Get Y Configuration
                      </div>

                      <div className="grid gap-4 md:grid-cols-2">
                        <label>
                          <span className="text-sm font-semibold">Buy Quantity <span className="text-red-500">*</span></span>
                          <input
                            type="number"
                            min="1"
                            value={form.buyQuantity}
                            onChange={(event) => setForm((prev) => ({ ...prev, buyQuantity: Number(event.target.value) }))}
                            className="mt-2 h-11 w-full rounded-lg border border-slate-200 px-4 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                          />
                        </label>

                        <label>
                          <span className="text-sm font-semibold">Get Quantity <span className="text-red-500">*</span></span>
                          <input
                            type="number"
                            min="1"
                            value={form.getQuantity}
                            onChange={(event) => setForm((prev) => ({ ...prev, getQuantity: Number(event.target.value) }))}
                            className="mt-2 h-11 w-full rounded-lg border border-slate-200 px-4 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                          />
                        </label>
                      </div>

                      <div className="mt-5">
                        <p className="mb-2 text-sm font-semibold">
                          Free Item(s) <span className="text-red-500">*</span>
                          <span className="ml-2 font-normal text-slate-500">— Select what the customer gets free</span>
                        </p>
                        <div className="relative">
                          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                          <input
                            value={freeItemSearch}
                            onChange={(event) => setFreeItemSearch(event.target.value)}
                            placeholder="Search items or browse categories for free item..."
                            className="h-12 w-full rounded-lg border border-slate-200 pl-10 pr-4 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                          />
                        </div>

                        <p className="mt-3 text-sm text-slate-500">Browse categories below or search above</p>

                        <div className="mt-3 overflow-hidden rounded-lg border border-slate-200 bg-white">
                          {Object.keys(filteredMenuCategories).length === 0 ? (
                            <div className="p-5 text-center text-sm text-slate-500">No menu items found for this franchise.</div>
                          ) : (
                            Object.entries(filteredMenuCategories).map(([category, items]) => {
                              const isExpanded = Boolean(expandedCategories[category]) || freeItemSearch.trim().length > 0;

                              return (
                                <div key={category} className="border-b border-slate-200 last:border-b-0">
                                  <button
                                    type="button"
                                    onClick={() => toggleCategory(category)}
                                    className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-slate-50"
                                  >
                                    <span className="flex items-center gap-3 font-semibold">
                                      <span className={`transition ${isExpanded ? "rotate-90" : ""}`}>›</span>
                                      {category}
                                    </span>
                                    <span className="text-sm text-slate-500">{items.length} items</span>
                                  </button>

                                  {isExpanded && (
                                    <div className="border-t border-slate-100 p-3">
                                      {items.map((item) => {
                                        const itemName = item.name || item.itemName || item.menuName || `Item ${item.id}`;
                                        const isSelected = (form.freeItemIds || []).some((id) => String(id) === String(item.id));

                                        return (
                                          <label key={item.id} className="flex cursor-pointer items-center justify-between rounded-lg px-3 py-2 hover:bg-slate-50">
                                            <span className="flex items-center gap-3">
                                              <input
                                                type="checkbox"
                                                checked={isSelected}
                                                onChange={() => toggleFreeItem(item.id)}
                                                className="h-4 w-4 accent-emerald-500"
                                              />
                                              <span className="font-medium">{itemName}</span>
                                            </span>
                                            {item.price && <span className="text-sm text-slate-500">{formatCurrency(item.price)}</span>}
                                          </label>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              );
                            })
                          )}
                        </div>

                        <p className="mt-3 text-sm text-slate-500">{(form.freeItemIds || []).length} items selected</p>
                      </div>
                    </div>
                  )}

                  <div className="grid gap-4 md:grid-cols-2">
                    <label>
                      <span className="text-sm font-semibold">Minimum Spend <span className="font-normal text-slate-500">(Optional)</span></span>
                      <div className="mt-2 flex h-12 items-center rounded-lg border border-slate-200 px-4 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-100">
                        <span className="mr-3 font-semibold">R</span>
                        <input value={form.minSpend} onChange={(event) => setForm((prev) => ({ ...prev, minSpend: event.target.value }))} type="number" placeholder="0.00" className="w-full outline-none" />
                      </div>
                      <p className="mt-1 text-xs text-slate-500">Leave blank for no minimum spend</p>
                    </label>

                    <label>
                      <span className="text-sm font-semibold">Maximum Discount Cap <span className="font-normal text-slate-500">(Optional)</span></span>
                      <div className="mt-2 flex h-12 items-center rounded-lg border border-slate-200 px-4 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-100">
                        <span className="mr-3 font-semibold">R</span>
                        <input value={form.maxDiscount} onChange={(event) => setForm((prev) => ({ ...prev, maxDiscount: event.target.value }))} type="number" placeholder="No cap" className="w-full outline-none" />
                      </div>
                    </label>
                  </div>

                  <div className="border-t border-slate-200 pt-5">
                    <p className="mb-3 text-sm font-semibold">Applies To <span className="text-red-500">*</span></p>
                    <div className="grid gap-3 md:grid-cols-3">
                      {appliesToOptions.map(([id, label, Icon]) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setForm((prev) => ({ ...prev, appliesTo: id }))}
                          className={`inline-flex items-center gap-3 rounded-lg border px-4 py-3 font-semibold ${
                            form.appliesTo === id ? "border-emerald-500 bg-emerald-50 text-slate-900" : "border-slate-200 text-slate-600"
                          }`}
                        >
                          <Icon className={`h-5 w-5 ${form.appliesTo === id ? "text-emerald-500" : "text-slate-500"}`} />
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-6">
                  <div className="grid gap-4 md:grid-cols-[1fr_120px]">
                    <label>
                      <span className="text-sm font-semibold">Start Date & Time <span className="text-red-500">*</span></span>
                      <div className="mt-2 flex h-12 items-center rounded-lg border border-slate-200 px-4 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-100">
                        <input value={form.startDate} onChange={(event) => setForm((prev) => ({ ...prev, startDate: event.target.value }))} type="date" className="w-full outline-none" />
                        <CalendarDays className="h-4 w-4 text-slate-500" />
                      </div>
                    </label>
                    <label>
                      <span className="sr-only">Start time</span>
                      <input value={form.startTime} onChange={(event) => setForm((prev) => ({ ...prev, startTime: event.target.value }))} type="time" className="mt-7 h-12 w-full rounded-lg border border-slate-200 px-3 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" />
                    </label>
                  </div>

                  <div className="grid gap-4 md:grid-cols-[1fr_120px]">
                    <label>
                      <span className="text-sm font-semibold">End Date & Time <span className="text-red-500">*</span></span>
                      <div className="mt-2 flex h-12 items-center rounded-lg border border-slate-200 px-4 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-100">
                        <input value={form.endDate} onChange={(event) => setForm((prev) => ({ ...prev, endDate: event.target.value }))} type="date" className="w-full outline-none" />
                        <CalendarDays className="h-4 w-4 text-slate-500" />
                      </div>
                    </label>
                    <label>
                      <span className="sr-only">End time</span>
                      <input value={form.endTime} onChange={(event) => setForm((prev) => ({ ...prev, endTime: event.target.value }))} type="time" className="mt-7 h-12 w-full rounded-lg border border-slate-200 px-3 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" />
                    </label>
                  </div>

                  <div className="flex items-center justify-between border-y border-slate-200 py-5">
                    <span className="font-semibold">Recurring Promotion</span>
                    <button
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, recurring: !prev.recurring }))}
                      className={`relative h-6 w-11 rounded-full transition ${form.recurring ? "bg-emerald-500" : "bg-slate-200"}`}
                    >
                      <span className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${form.recurring ? "left-6" : "left-1"}`} />
                    </button>
                  </div>

                  <div>
                    <p className="mb-3 text-sm font-semibold">Target Customer Segment <span className="text-red-500">*</span></p>
                    <div className="space-y-3">
                      {customerSegments.map(([id, label, description]) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setForm((prev) => ({ ...prev, segment: id }))}
                          className={`w-full rounded-lg border p-4 text-left ${form.segment === id ? "border-emerald-500 bg-emerald-50" : "border-slate-200 hover:bg-slate-50"}`}
                        >
                          <p className="font-bold">{label}</p>
                          <p className="text-sm text-slate-500">{description}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold">WhatsApp Display</p>
                      <p className="text-sm text-slate-500">Show in customer's WhatsApp Promos menu</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, whatsappVisible: !prev.whatsappVisible }))}
                      className={`relative h-6 w-11 rounded-full transition ${form.whatsappVisible ? "bg-emerald-500" : "bg-slate-200"}`}
                    >
                      <span className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${form.whatsappVisible ? "left-6" : "left-1"}`} />
                    </button>
                  </div>
                  <p className="text-sm font-semibold text-emerald-600">
                    {form.whatsappVisible ? "✓ Will be visible in WhatsApp Promos menu" : "Portal only promotion"}
                  </p>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-6">
                  <div>
                    <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Preview</p>
                    <div className="rounded-lg bg-slate-50 p-5">
                      <div className="rounded-lg border border-slate-200 border-l-4 border-l-slate-500 bg-white p-5">
                        <span className={`rounded-md px-3 py-1 text-xs font-bold ${getStatusStyle(editingId ? form.status : "DRAFT")}`}>{editingId ? form.status : "DRAFT"}</span>
                        <h3 className="mt-4 text-lg font-bold">{form.title || "Untitled Promotion"}</h3>
                        <p className="mt-2 text-sm text-slate-500">{formatDate(form.startDate)} → {formatDate(form.endDate)}</p>
                        <p className="mt-2 font-semibold">{getMechanicLabel(form)}</p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Summary</p>
                    <div className="rounded-lg border border-slate-200 p-4 font-semibold">
                      A <span className="font-bold">{form.discountValue || 0}{form.type === "PERCENTAGE" ? "%" : " Rand"} discount</span>, for <span className="font-bold">{getSegmentLabel(form.segment)}</span>, active <span className="font-bold">{formatDate(form.startDate)} – {formatDate(form.endDate)}</span>, {form.whatsappVisible ? "Visible in WhatsApp" : "Portal only"}.
                    </div>
                  </div>

                  <div>
                    <p className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">Configuration</p>
                    <div className="divide-y divide-slate-200 text-sm">
                      {[
                        ["Promotion Name", form.title || "Untitled Promotion"],
                        ["Type", getTypeLabel(form.type)],
                        ["Mechanics", form.type === "PERCENTAGE" ? `${form.discountValue || 0}%` : getMechanicLabel(form)],
                        ["Min Spend", form.minSpend ? formatCurrency(form.minSpend) : "None"],
                        ["Max Discount", form.maxDiscount ? formatCurrency(form.maxDiscount) : "No cap"],
                        ["Date Range", `${form.startDate || "Not set"} → ${form.endDate || "Not set"}`],
                        ["Recurring", form.recurring ? "Yes" : "No"],
                        ["Target Segment", getSegmentLabel(form.segment)],
                        ["WhatsApp", form.whatsappVisible ? "Visible" : "Hidden"],
                        ["Applies To", appliesToOptions.find(([id]) => id === form.appliesTo)?.[1] || "All Items"],
                      ].map(([label, value]) => (
                        <div key={label} className="grid grid-cols-3 gap-4 py-3">
                          <span className="font-medium text-slate-500">{label}</span>
                          <span className="col-span-2 font-semibold">{value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-slate-200 px-8 py-4">
              <div className="flex gap-3">
                {step > 1 && (
                  <button onClick={() => setStep((prev) => prev - 1)} type="button" className="rounded-lg border border-slate-200 px-5 py-2.5 font-semibold hover:bg-slate-50">
                    Back
                  </button>
                )}
                <button onClick={closeModal} type="button" className="rounded-lg px-5 py-2.5 font-semibold text-slate-600 hover:bg-slate-50">
                  Cancel
                </button>
              </div>

              <div className="flex gap-3">
                <button onClick={() => savePromotion("DRAFT")} type="button" className="rounded-lg px-5 py-2.5 font-semibold text-slate-600 hover:bg-slate-50">
                  Save as Draft
                </button>
                {step < 3 ? (
                  <button onClick={nextStep} type="button" className="rounded-lg bg-emerald-500 px-6 py-2.5 font-bold text-white hover:bg-emerald-600">
                    Next
                  </button>
                ) : (
                  <button onClick={submitFinalPromotion} type="button" className="rounded-lg bg-emerald-500 px-6 py-2.5 font-bold text-white hover:bg-emerald-600">
                    {editingId && form.status !== "DRAFT" ? "Update" : "Activate Now"}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
      <PromotionDetailDrawer
        promotion={selectedPromotion}
        onClose={() => setSelectedPromotion(null)}
        onEdit={(promotion) => {
          setSelectedPromotion(null);
          handleEdit(promotion);
        }}
        onDuplicate={(promotion) => {
          setSelectedPromotion(null);
          handleDuplicate(promotion);
        }}
        onDeactivate={deactivatePromotion}
        onActivate={activatePromotionAgain}
      />

    </div>
  );
};

export default PromotionsPage;