import React, { useEffect, useMemo, useState } from "react";
import api from "../../lib/api";
import { authStorage } from "../../lib/authStorage";
import { BsShop, BsPeopleFill } from "react-icons/bs";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Legend,
  CartesianGrid,
} from "recharts";
import {
  Bell,
  ChevronDown,
  FileDown,
  Search,
  LayoutDashboard,
  Building2,
  ClipboardList,
  UtensilsCrossed,
  Package,
  CreditCard,
  ListChecks,
  MessageSquare,
  Users,
  ShieldCheck,
  Settings,
  LogOut,
  Clock,
} from "lucide-react";

const cx = (...c) => c.filter(Boolean).join(" ");

const Badge = ({ children, tone = "neutral", className = "" }) => {
  const tones = {
    neutral: "bg-slate-100 text-slate-700 border-slate-200",
    blue: "bg-blue-50 text-blue-700 border-blue-200",
    green: "bg-emerald-50 text-emerald-700 border-emerald-200",
    amber: "bg-amber-50 text-amber-700 border-amber-200",
    red: "bg-rose-50 text-rose-700 border-rose-200",
  };
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium",
        tones[tone] || tones.neutral,
        className
      )}
    >
      {children}
    </span>
  );
};

const Card = ({ className = "", children }) => (
  <div
    className={cx(
      "rounded-2xl border border-slate-200 bg-white shadow-sm",
      className
    )}
  >
    {children}
  </div>
);

const StatCard = ({ title, value, icon, iconBg = "bg-slate-50" }) => (
  <Card className="p-5">
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <p className="text-sm text-slate-500">{title}</p>
        <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
          {value === null ? (
            <span className="animate-pulse text-slate-300">...</span>
          ) : (
            value
          )}
        </p>
      </div>
      <div
        className={cx(
          "flex h-12 w-12 items-center justify-center rounded-2xl",
          iconBg
        )}
      >
        {icon}
      </div>
    </div>
  </Card>
);

const Select = ({ value, onChange, options }) => (
  <div className="relative">
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-10 appearance-none rounded-xl border border-slate-200 bg-white pl-4 pr-10 text-sm text-slate-700 shadow-sm outline-none focus:ring-2 focus:ring-slate-200"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
    <ChevronDown className="pointer-events-none absolute right-3 top-2.5 h-5 w-5 text-slate-400" />
  </div>
);

const SidebarItem = ({ active, icon, label, right }) => (
  <button
    className={cx(
      "group flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm transition",
      active
        ? "bg-white/10 text-white"
        : "text-slate-300 hover:bg-white/5 hover:text-white"
    )}
  >
    <span className="flex items-center gap-3">
      <span className="text-slate-300 group-hover:text-white">{icon}</span>
      <span className="truncate">{label}</span>
    </span>
    {right}
  </button>
);

const safeNumber = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const DashboardPage = () => {
  const userId = Number(authStorage.get("userId"));
  const role = (authStorage.get("role") || "").toUpperCase();
  const isAdmin = role === "ADMINISTRATOR";
  const isManager = role === "STOREMANAGER";

  const [range, setRange] = useState("7d");

  const baseStats = useMemo(() => {
    const items = [
      {
        key: "totalFranchises",
        name: "Total Franchises",
        icon: <BsShop size={24} className="text-slate-700" />,
        total: null,
        iconBg: "bg-slate-50",
        hex: "#0f172a",
        endpointCountAll: "/api/franchises/count",
      },
      {
        key: "pendingApprovals",
        name: "Pending Approvals",
        icon: <Clock className="h-6 w-6 text-amber-600" />,
        total: null,
        iconBg: "bg-amber-50",
        hex: "#F59E0B",
        endpointCountAll: "/api/franchises/pending-approvals/count",
      },
      {
        key: "users",
        name: "Users",
        icon: <BsPeopleFill size={24} className="text-indigo-700" />,
        total: null,
        iconBg: "bg-indigo-50",
        hex: "#4F46E5",
        endpointCountAll: "/api/users/count",
      },
    ];

    if (isManager) return items.filter((i) => i.key !== "users");
    return items;
  }, [isManager]);

  const [stats, setStats] = useState(baseStats);

  useEffect(() => setStats(baseStats), [baseStats]);

  const getAssignedFranchises = async () => {
    try {
      const res = await api.get("/api/franchises");
      return Array.isArray(res.data) ? res.data : [];
    } catch (e) {
      console.error("Failed to load franchises:", e);
      return [];
    }
  };

  const countScopedUsers = async () => {
    try {
      const res = await api.get("/api/users/count-scoped");
      return safeNumber(res.data?.count ?? res.data);
    } catch (e) {
      console.error("Failed counting scoped users:", e);
      return 0;
    }
  };

  const countPendingApprovals = async () => {
    try {
      const res = await api.get("/api/franchises/pending-approvals/count");
      return safeNumber(res.data?.count ?? res.data);
    } catch (e) {
      console.error("Failed counting pending approvals:", e);
      return 0;
    }
  };

 useEffect(() => {
    let mounted = true;

    const fetchStats = async () => {
      try {
        // 1. Handle Admin Logic
        if (isAdmin) {
          const updated = await Promise.all(
            baseStats.map(async (item) => {
              const res = await api.get(item.endpointCountAll);
              const total = res.data?.count ?? res.data;
              return { ...item, total: safeNumber(total) };
            })
          );
          if (mounted) setStats(updated);
          return;
        }

        // 2. Handle Non-Admin (Owner/Manager) Logic
        const assigned = await getAssignedFranchises();
        const franchiseCount = assigned.length;

        const usersTotal = baseStats.some((s) => s.key === "users")
          ? await countScopedUsers()
          : null;

        const pendingApprovalsTotal = await countPendingApprovals();

        const updated = baseStats.map((item) => {
          if (item.key === "totalFranchises")
            return { ...item, total: safeNumber(franchiseCount) };
          if (item.key === "users")
            return { ...item, total: safeNumber(usersTotal) };
          if (item.key === "pendingApprovals")
            return { ...item, total: safeNumber(pendingApprovalsTotal) };
          return item;
        });

        if (mounted) setStats(updated);
      } catch (err) {
        console.error("Error fetching dashboard stats:", err);
        if (mounted) setStats(baseStats);
      }
    };

    // Initial Execution
    fetchStats();

    return () => {
      mounted = false; // Prevents memory leaks if component unmounts
    };
    
    // Dependencies are kept to essential role changes 
    // to ensure stats refresh if the user logs out/in
  }, [isAdmin, baseStats]);
  
  const barData = useMemo(
    () => stats.map((s) => ({ name: s.name, total: s.total || 0 })),
    [stats]
  );

  const pieData = useMemo(
    () => stats.map((s) => ({ name: s.name, value: s.total || 0 })),
    [stats]
  );

  const nav = useMemo(
    () => [
      { icon: <LayoutDashboard className="h-5 w-5" />, label: "Dashboard", active: true },
      { icon: <Building2 className="h-5 w-5" />, label: "Restaurants" },
      {
        icon: <ClipboardList className="h-5 w-5" />,
        label: "Pending Approvals",
        right: (
          <span className="rounded-full bg-blue-600/20 px-2 py-0.5 text-xs font-semibold text-blue-200">
            {safeNumber(stats.find((s) => s.key === "pendingApprovals")?.total ?? 0)}
          </span>
        ),
      },
      { icon: <UtensilsCrossed className="h-5 w-5" />, label: "Menus" },
      { icon: <Package className="h-5 w-5" />, label: "Orders" },
      { icon: <CreditCard className="h-5 w-5" />, label: "Payments" },
      { icon: <ListChecks className="h-5 w-5" />, label: "Analytics" },
      { icon: <MessageSquare className="h-5 w-5" />, label: "WhatsApp" },
      ...(isAdmin || !isManager
        ? [{ icon: <Users className="h-5 w-5" />, label: "Users & Roles" }]
        : []),
      { icon: <ShieldCheck className="h-5 w-5" />, label: "Support" },
      { icon: <Settings className="h-5 w-5" />, label: "Settings" },
    ],
    [isAdmin, isManager, stats]
  );

  return (
    <div className="min-h-screen bg-slate-100">
      <div className="flex">
        <main className="flex-1">
          {/* Content */}
          <div className="px-6 py-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h1 className="text-2xl font-semibold text-slate-900">
                  Dashboard
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  Platform overview and key metrics
                </p>
              </div>

              <div className="flex items-center gap-3">
                <Select
                  value={range}
                  onChange={setRange}
                  options={[
                    { value: "7d", label: "Last 7 days" },
                    { value: "30d", label: "Last 30 days" },
                    { value: "90d", label: "Last 90 days" },
                  ]}
                />
                <button className="inline-flex h-10 items-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white shadow-sm hover:bg-slate-800">
                  <FileDown className="h-4 w-4" />
                  Download Report
                </button>
              </div>
            </div>

            {/* Stat cards */}
            <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
              {stats.map((s) => (
                <StatCard
                  key={s.key}
                  title={s.name}
                  value={s.total}
                  icon={s.icon}
                  iconBg={s.iconBg}
                />
              ))}
            </div>

            {/* Charts */}
            <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
              <Card>
                <div className="px-6 pt-5">
                  <p className="text-base font-semibold text-slate-900">
                    Stats Bar Chart
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    Current totals (based on your role)
                  </p>
                </div>
                <div className="px-6 pb-6 pt-4">
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={barData} margin={{ left: 8, right: 8 }}>
                        <CartesianGrid strokeDasharray="4 4" />
                        <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                        <YAxis tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Bar dataKey="total" radius={[10, 10, 0, 0]}>
                          {stats.map((s, index) => (
                            <Cell key={index} fill={s.hex} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </Card>

              <Card>
                <div className="px-6 pt-5">
                  <p className="text-base font-semibold text-slate-900">
                    Stats Pie Chart
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    Distribution across metrics
                  </p>
                </div>
                <div className="px-6 pb-6 pt-4">
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={pieData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius={110}
                        >
                          {stats.map((s, index) => (
                            <Cell key={index} fill={s.hex} />
                          ))}
                        </Pie>
                        <Legend />
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default DashboardPage;