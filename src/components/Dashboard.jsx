import React, { useEffect, useMemo, useRef, useState } from "react";
import Sidebar from "./Sidebar";
import {
  Routes,
  Route,
  useLocation,
  useNavigate,
} from "react-router-dom";

import DashboardPage from "./pages/DashboardPage";
import AnalyticsDashboardPage from "./pages/AnalyticsDashboardPage";
import FranchisePage from "./pages/FranchisePage";
import FranchiseRedesign from "./franchise/redesign/FranchiseRedesign";
import MenuPage from "./pages/MenuPage";
import PromotionsPage from "./pages/PromotionsPage";
import TransactionsPage from "./pages/TransactionsPage";
import UsersPage from "./pages/UsersPage";
import AuditsPage from "./pages/AuditsPage";
import ReportsPage from "./pages/ReportsPage";
import CohortAnalysisPage from "./pages/CohortAnalysisPage";
import ReviewsPage from "./pages/ReviewsPage";
import SupportCasesPage from "./pages/SupportCasesPage";
import SettingsPage from "./pages/SettingsPage";

import { useAuth } from "./context/AuthContext";
import { Menu, Search, Bell, Settings } from "lucide-react";
import api from "../lib/api";
import { useSessionTimeout } from "../hooks/useSessionTimeout";
import SessionTimeoutModal from "./SessionTimeoutModal";
import { clearSession } from "../lib/api";
import { authStorage } from "../lib/authStorage";

const Dashboard = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [notifications, setNotifications] = useState([]);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [loadingNotifications, setLoadingNotifications] = useState(false);

  const toggleSidebar = () => setIsSidebarOpen((v) => !v);

  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const notifRef = useRef(null);

  // --- Session Timeout (EES-614) ---
  const { showWarning, remainingSeconds, extendSession } = useSessionTimeout({
    enabled: !!user,
    onTimeout: () => {
      clearSession();
      window.location.href = "/?reason=timeout";
    },
  });

  const effectiveRole = (
    user?.role ||
    authStorage.get("role") ||
    ""
  ).toUpperCase();

  const displayName =
    user?.name ||
    authStorage.get("name") ||
    authStorage.get("username") ||
    "Admin User";

  const initials = (
    user?.username ||
    authStorage.get("username") ||
    user?.name ||
    authStorage.get("name") ||
    "AD"
  )
    .slice(0, 2)
    .toUpperCase();

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setIsNotifOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const fetchNotifications = async () => {
    if (effectiveRole !== "ADMINISTRATOR") {
      setNotifications([]);
      return;
    }

    try {
      setLoadingNotifications(true);

      const res = await api.get("/api/reports/audit-logs");

      const filtered = (Array.isArray(res.data) ? res.data : [])
        .filter((log) =>
          ["FRANCHISE_CREATED", "FRANCHISE_UPDATED"].includes(
            log.action?.toUpperCase()
          )
        )
        .slice(0, 10);

      setNotifications(filtered);
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
    } finally {
      setLoadingNotifications(false);
    }
  };

  const handleNotificationClick = async () => {
    setIsNotifOpen((prev) => !prev);

    if (!isNotifOpen) {
      await fetchNotifications();
    }
  };

  const pageTitles = useMemo(
    () => ({
      "/dashboard": "Dashboard",
      "/dashboard/franchise": "Franchise",
      "/dashboard/menu": "Menu",
      "/dashboard/transactions": "Transactions",
      "/dashboard/promotions": "Promotions",
      "/dashboard/users": "Users",
      "/dashboard/audits": "Audits",
      "/dashboard/reports": "Reports & Analytics",
      "/dashboard/reviews": "Reviews",
      "/dashboard/support": "Support Cases",
      "/dashboard/settings": "Settings",
    }),
    []
  );

  const currentTitle = pageTitles[location.pathname] || "Dashboard";
  const unreadCount = notifications.length;

  const formatDateTime = (value) => {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return value;
    }

    return date.toLocaleString();
  };

  return (
    <div className="flex min-h-screen bg-slate-100">
      <Sidebar isOpen={isSidebarOpen} toggleSidebar={toggleSidebar} />

      <div className="flex min-w-0 flex-1 flex-col transition-all duration-300 md:pl-0">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-gray-800 px-4 py-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={toggleSidebar}
              className="rounded-2xl p-2 text-slate-300 hover:bg-white/10 hover:text-white md:hidden"
              aria-label="Open sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="relative order-3 w-full flex-1 sm:order-none sm:min-w-[220px]">
              <Search className="absolute left-4 top-2.5 h-5 w-5 text-slate-400" />

              <input
                placeholder={`Search ${currentTitle.toLowerCase()}...`}
                className="h-10 w-full rounded-2xl bg-white/10 pl-12 pr-4 text-sm text-white placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-white/20"
              />
            </div>

            {effectiveRole === "ADMINISTRATOR" && (
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={handleNotificationClick}
                  className="relative rounded-2xl p-2 text-slate-300 hover:bg-white/10 hover:text-white"
                  aria-label="Notifications"
                >
                  <Bell className="h-5 w-5" />

                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  )}
                </button>

                {isNotifOpen && (
                  <div className="absolute right-0 mt-3 w-[calc(100vw-2rem)] max-w-96 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
                    <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
                      <h3 className="text-sm font-semibold text-slate-800">
                        Notifications
                      </h3>

                      <span className="text-xs text-slate-500">
                        {loadingNotifications
                          ? "Refreshing..."
                          : `${notifications.length} items`}
                      </span>
                    </div>

                    <div className="max-h-96 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <div className="px-4 py-6 text-sm text-slate-500">
                          No notifications available
                        </div>
                      ) : (
                        notifications.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setIsNotifOpen(false);
                              navigate("/dashboard/franchise");
                            }}
                            className="w-full border-b border-slate-100 px-4 py-3 text-left hover:bg-slate-50"
                          >
                            <div className="mb-1 flex items-center justify-between gap-3">
                              <span
                                className={`rounded-full px-2 py-1 text-[10px] font-semibold ${
                                  item.action === "FRANCHISE_CREATED"
                                    ? "bg-emerald-100 text-emerald-700"
                                    : "bg-blue-100 text-blue-700"
                                }`}
                              >
                                {item.action?.replaceAll("_", " ")}
                              </span>

                              <span className="text-xs text-slate-400">
                                {formatDateTime(item.createdAt)}
                              </span>
                            </div>

                            <p className="text-sm font-medium text-slate-800">
                              {item.franchiseName}
                            </p>

                            <p className="mt-1 text-xs text-slate-600">
                              {item.message}
                            </p>

                            <p className="mt-1 text-xs text-slate-400">
                              By: {item.actorUsername}
                            </p>
                          </button>
                        ))
                      )}
                    </div>

                    <div className="border-t border-slate-200 px-4 py-3">
                      <button
                        type="button"
                        onClick={() => {
                          setIsNotifOpen(false);
                          navigate("/dashboard/audits");
                        }}
                        className="text-sm font-medium text-blue-600 hover:text-blue-700"
                      >
                        View all
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              className="rounded-2xl p-2 text-slate-300 hover:bg-white/10 hover:text-white"
              aria-label="Settings"
            >
              <Settings className="h-5 w-5" />
            </button>

            <div className="ml-auto flex min-w-0 items-center gap-3 rounded-2xl bg-white/5 px-3 py-2">
              <div className="min-w-0 text-right">
                <p className="text-sm font-semibold text-white">{displayName}</p>

                <p className="text-xs text-slate-300">
                  {(effectiveRole || "SUPER_ADMIN").replaceAll("_", " ")}
                </p>
              </div>

              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-sm font-semibold text-white">
                {initials}
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-4 sm:p-6">
          <Routes>
            <Route
              index
              element={<AnalyticsDashboardPage />}
            />

            <Route path="franchise" element={<FranchiseRedesign />} />
            <Route path="franchise-legacy" element={<FranchisePage />} />
            <Route path="menu" element={<MenuPage />} />
            <Route path="transactions" element={<TransactionsPage />} />
            <Route path="promotions" element={<PromotionsPage />} />
            <Route path="users" element={<UsersPage />} />
            <Route path="audits" element={<AuditsPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="cohort" element={<CohortAnalysisPage />} />
            <Route path="reviews" element={<ReviewsPage />} />
            <Route path="support" element={<SupportCasesPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Routes>
        </main>
      </div>

      {/* Session Timeout Warning Modal (EES-614) */}
      <SessionTimeoutModal
        show={showWarning}
        remainingSeconds={remainingSeconds}
        onExtend={extendSession}
      />
    </div>
  );
};

export default Dashboard;