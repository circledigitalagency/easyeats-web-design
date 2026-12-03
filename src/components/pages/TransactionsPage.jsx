import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  X,
  Bell,
  ChevronDown,
  Clock,
  Store,
  SlidersHorizontal,
  Package,
  Phone,
  WifiOff,
} from "lucide-react";

import api from "../../lib/api";
import SockJS from "sockjs-client";
import { Client } from "@stomp/stompjs";
import { useAuth } from "../context/AuthContext";

if (typeof document !== "undefined" && !document.getElementById("blink-red-style")) {
  const blinkStyle = document.createElement("style");

  blinkStyle.id = "blink-red-style";
  blinkStyle.innerHTML = `
    @keyframes blink-red {
      0%, 49% { opacity: 1; }
      50%, 100% { opacity: 0.3; }
    }

    .blink-red {
      animation: blink-red 0.6s infinite;
    }
  `;

  document.head.appendChild(blinkStyle);
}

const CustomDropdown = ({
  triggerContent,
  children,
  dropdownRef,
  open,
  onToggle,
}) => (
  <div ref={dropdownRef} className="relative">
    <button
      type="button"
      onClick={onToggle}
      className="flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-900 shadow-sm hover:bg-slate-50 focus:outline-none"
    >
      {triggerContent}

      <ChevronDown
        size={15}
        className={`text-slate-400 transition-transform duration-150 ${
          open ? "rotate-180" : ""
        }`}
      />
    </button>

    {open && (
      <div className="absolute left-0 top-[calc(100%+6px)] z-30 min-w-full overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-xl shadow-slate-200/60">
        <div className="max-h-72 overflow-y-auto py-1 scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-transparent">
          {children}
        </div>
      </div>
    )}
  </div>
);

const BRANCH_STATUS = {
  ONLINE: {
    label: "Online",
    dot: "bg-emerald-500",
    text: "text-emerald-600",
  },
  BUSY: {
    label: "Busy",
    dot: "bg-orange-400",
    text: "text-orange-500",
  },
  OFFLINE: {
    label: "Offline",
    dot: "bg-slate-400",
    text: "text-slate-400",
  },
};

const checkIfStoreOpen = (openingStr, closingStr) => {
  const open = openingStr || "08:00:00";
  const close = closingStr || "22:00:00";

  const [oH, oM] = open.split(":").map(Number);
  const [cH, cM] = close.split(":").map(Number);

  const now = new Date();
  const curH = now.getHours();
  const curM = now.getMinutes();

  const openMinutes = oH * 60 + oM;
  const closeMinutes = cH * 60 + cM;
  const curMinutes = curH * 60 + curM;

  if (closeMinutes < openMinutes) {
    return curMinutes >= openMinutes || curMinutes <= closeMinutes;
  }

  return curMinutes >= openMinutes && curMinutes <= closeMinutes;
};

const getBranchStatus = (franchise, selectedId, isConnected) => {
  const isCurrentlyOpen = checkIfStoreOpen(
    franchise.openingTime || franchise.opening_time,
    franchise.closingTime || franchise.closing_time
  );

  if (!isCurrentlyOpen) {
    return "OFFLINE";
  }

  if (String(franchise.id) === String(selectedId)) {
    return isConnected ? "ONLINE" : "OFFLINE";
  }

  return franchise.status?.toUpperCase() || "ONLINE";
};

const TransactionsPage = () => {
  const { user } = useAuth();

  const [franchises, setFranchises] = useState([]);
  const [selectedFranchiseId, setSelectedFranchiseId] = useState("");
  const [orders, setOrders] = useState([]);
  const [activeTab, setActiveTab] = useState("All");
  const [now, setNow] = useState(Date.now());
  const [isConnected, setIsConnected] = useState(false);
  const [pushEnabled, setPushEnabled] = useState(true);
  const [sortMode, setSortMode] = useState("Newest First");
  const [franchiseDropdownOpen, setFranchiseDropdownOpen] = useState(false);
  const [sortDropdownOpen, setSortDropdownOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [declineOrderTarget, setDeclineOrderTarget] = useState(null);
  const [declineReason, setDeclineReason] = useState("");
  const [pageError, setPageError] = useState("");

  const stompClientRef = useRef(null);
  const franchiseDropdownRef = useRef(null);
  const sortDropdownRef = useRef(null);

  const selectedFranchise = franchises.find(
    (f) => String(f.id) === String(selectedFranchiseId)
  );

  const playChime = () => {
    const audio = new Audio(
      "https://assets.mixkit.co/active_storage/sfx/2869/2869-84.wav"
    );

    audio.play().catch(() => {
      console.log("Audio play blocked by browser gesture rules.");
    });
  };

  const triggerPushNotification = (order) => {
    if (
      typeof Notification !== "undefined" &&
      Notification.permission === "granted" &&
      pushEnabled
    ) {
      new Notification(`New Order at ${selectedFranchise?.name || "Store"}`, {
        body: `ORD-${order.id}-ZA • Total: R ${Number(
          order.orderTotal || 0
        ).toFixed(2)}`,
        icon: "/favicon.ico",
      });
    }
  };

  useEffect(() => {
    if (
      typeof Notification !== "undefined" &&
      Notification.permission === "default"
    ) {
      Notification.requestPermission();
    }
  }, []);

  useEffect(() => {
    const handler = (e) => {
      if (
        franchiseDropdownRef.current &&
        !franchiseDropdownRef.current.contains(e.target)
      ) {
        setFranchiseDropdownOpen(false);
      }

      if (
        sortDropdownRef.current &&
        !sortDropdownRef.current.contains(e.target)
      ) {
        setSortDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handler);

    return () => {
      document.removeEventListener("mousedown", handler);
    };
  }, []);

  useEffect(() => {
    const loadFranchises = async () => {
      try {
        setPageError("");

        const res = await api.get("/api/franchises");

        const list = Array.isArray(res.data) ? res.data : res.data?.content || [];

        setFranchises(list);

        if (list.length > 0) {
          setSelectedFranchiseId(list[0].id);
        }
      } catch (error) {
        console.error("Failed to load franchises:", error);
        setPageError("Failed to load branches/franchises.");
      }
    };

    loadFranchises();
  }, []);

  useEffect(() => {
    if (!selectedFranchiseId) return;

    const loadOrders = async () => {
      try {
        setPageError("");

        const res = await api.get(
          `/api/transactions/store/${selectedFranchiseId}/orders`
        );

        setOrders(Array.isArray(res.data) ? res.data : []);
      } catch (error) {
        console.error("Failed to load transaction orders:", error);
        setOrders([]);
        setPageError("Failed to load transaction orders.");
      }
    };

    loadOrders();

    const wsBaseUrl = import.meta.env.VITE_API_BASE_URL
      || (window.location.protocol === "https:"
        ? `${window.location.protocol}//${window.location.hostname}`
        : `${window.location.protocol}//${window.location.hostname}:8080`);
    const socket = new SockJS(`${wsBaseUrl}/ws/transactions`);

    const client = new Client({
      webSocketFactory: () => socket,
      reconnectDelay: 5000,

      onConnect: () => {
        setIsConnected(true);

        client.subscribe(
          `/topic/franchise/${selectedFranchiseId}/orders`,
          (msg) => {
            const updatedOrder = JSON.parse(msg.body);

            setOrders((prev) => {
              const exists = prev.find((o) => o.id === updatedOrder.id);

              if (exists) {
                return prev.map((o) =>
                  o.id === updatedOrder.id ? updatedOrder : o
                );
              }

              if (updatedOrder.status === "INCOMING") {
                playChime();

                if (document.hidden || !document.hasFocus()) {
                  triggerPushNotification(updatedOrder);
                }
              }

              return [updatedOrder, ...prev];
            });
          }
        );

        // Reload orders on connect to catch any missed during setup
        loadOrders();
      },

      onDisconnect: () => setIsConnected(false),
      onStompError: () => setIsConnected(false),
      onWebSocketClose: () => setIsConnected(false),
    });

    client.activate();
    stompClientRef.current = client;

    return () => {
      client.deactivate();
    };
  }, [selectedFranchiseId, pushEnabled]);

  useEffect(() => {
    const ticker = setInterval(() => setNow(Date.now()), 1000);

    return () => {
      clearInterval(ticker);
    };
  }, []);

  const handleAction = async (id, action, body = {}) => {
    try {
      const res = await api.post(`/api/transactions/orders/${id}/${action}`, body);

      setOrders((prev) =>
        prev.map((o) => (o.id === res.data.id ? res.data : o))
      );

      if (action === "decline") {
        setDeclineOrderTarget(null);
        setDeclineReason("");
      }
    } catch (err) {
      alert(err.response?.data?.message || "Action failed");
    }
  };

  const retryConnection = () => {
    stompClientRef.current?.activate();
  };

  const calculateTimer = (order) => {
    const timeValue = order.paidAtIso || order.paidAt;

    if (!timeValue) return "00:00";

    const remaining =
      120 - Math.floor((now - new Date(timeValue).getTime()) / 1000);

    if (remaining <= 0) return "00:00";

    return `${Math.floor(remaining / 60)
      .toString()
      .padStart(2, "0")}:${(remaining % 60).toString().padStart(2, "0")}`;
  };

  const timerPercent = (order) => {
    const timeValue = order.paidAtIso || order.paidAt;

    if (!timeValue) return 0;

    const elapsed = Math.floor((now - new Date(timeValue).getTime()) / 1000);

    return Math.max(0, Math.min(100, ((120 - elapsed) / 120) * 100));
  };

  const maskPhone = (phone) => {
    if (!phone) return "000***0000";

    return phone.replace(/(\d{3})\d+(\d{4})/, "$1***$2");
  };

  const getTimerDialColor = (order) => {
    const timeValue = order.paidAtIso || order.paidAt;

    if (!timeValue) return "#f59e0b";

    const remaining =
      120 - Math.floor((now - new Date(timeValue).getTime()) / 1000);

    if (remaining >= 90) return "#10b981";
    if (remaining >= 30) return "#f59e0b";

    return "#ef4444";
  };

  const tabs = ["All", "Incoming", "Accepted", "Ready", "Completed", "Declined"];

  const statusConfig = {
    INCOMING: {
      label: "INCOMING",
      border: "border-l-orange-400",
      pill: "bg-orange-50 text-orange-600",
      dot: "bg-orange-400",
    },
    ACCEPTED: {
      label: "ACCEPTED",
      border: "border-l-emerald-500",
      pill: "bg-emerald-50 text-emerald-600",
      dot: "bg-emerald-500",
    },
    READY: {
      label: "READY",
      border: "border-l-blue-500",
      pill: "bg-blue-50 text-blue-600",
      dot: "bg-blue-500",
    },
    COMPLETED: {
      label: "COMPLETED",
      border: "border-l-slate-300",
      pill: "bg-slate-100 text-slate-500",
      dot: "bg-slate-400",
    },
    DECLINED: {
      label: "DECLINED",
      border: "border-l-red-500",
      pill: "bg-red-50 text-red-600",
      dot: "bg-red-500",
    },
  };

  const getCount = (tab) =>
    tab === "All"
      ? orders.length
      : orders.filter((o) => o.status === tab.toUpperCase()).length;

  const sortOptions = ["Newest First", "Oldest First", "Highest Value"];

  const filteredOrders = useMemo(() => {
    let result =
      activeTab === "All"
        ? [...orders]
        : orders.filter((o) => o.status === activeTab.toUpperCase());

    result.sort((a, b) => {
      if (sortMode === "Highest Value") {
        return Number(b.orderTotal || 0) - Number(a.orderTotal || 0);
      }

      const aTime = new Date(a.paidAtIso || a.paidAt || 0).getTime();
      const bTime = new Date(b.paidAtIso || b.paidAt || 0).getTime();

      return sortMode === "Oldest First" ? aTime - bTime : bTime - aTime;
    });

    return result;
  }, [orders, activeTab, sortMode]);

  return (
    <div className="min-h-screen bg-slate-100 px-8 py-6 text-slate-900">
      <div className="max-w-[1500px]">
        {pageError && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-5 py-3 text-sm font-semibold text-red-700">
            {pageError}
          </div>
        )}

        {!isConnected && (
          <div className="mb-5 flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-5 py-3">
            <span className="flex items-center gap-2 text-sm font-semibold text-amber-700">
              <WifiOff size={15} />
              Connection lost. Reconnecting…
            </span>

            <button
              type="button"
              onClick={retryConnection}
              className="text-sm font-bold text-amber-700 underline underline-offset-2 hover:text-amber-900"
            >
              Retry Now
            </button>
          </div>
        )}

        <div className="mb-8 flex items-center gap-3">
          <CustomDropdown
            dropdownRef={franchiseDropdownRef}
            open={franchiseDropdownOpen}
            onToggle={() => setFranchiseDropdownOpen((v) => !v)}
            triggerContent={
              <>
                <Store size={15} className="shrink-0 text-slate-500" />
                <span className="max-w-[160px] truncate">
                  {selectedFranchise?.name || "Select Branch"}
                </span>
              </>
            }
          >
            {franchises.map((f) => {
              const key = getBranchStatus(f, selectedFranchiseId, isConnected);
              const style = BRANCH_STATUS[key] || BRANCH_STATUS.ONLINE;
              const isSelected = String(f.id) === String(selectedFranchiseId);

              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    setSelectedFranchiseId(f.id);
                    setFranchiseDropdownOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-6 px-4 py-2.5 text-sm transition hover:bg-slate-50 ${
                    isSelected
                      ? "bg-slate-50 font-bold text-slate-900"
                      : "font-medium text-slate-700"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${style.dot}`}
                    />
                    <span className="max-w-[190px] truncate">{f.name}</span>
                  </span>

                  <span className={`text-xs font-semibold ${style.text}`}>
                    {style.label}
                  </span>
                </button>
              );
            })}
          </CustomDropdown>

          <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                isConnected ? "bg-emerald-500" : "bg-red-400"
              }`}
            />

            {isConnected ? "Online" : "Offline"}
          </div>
        </div>

        <div className="mb-7 flex items-center justify-between">
          <h1 className="text-2xl font-black tracking-tight text-slate-950">
            Orders{" "}
            <span className="font-black text-slate-500">
              — {selectedFranchise?.name || "Store"}
            </span>
          </h1>

          <div className="flex items-center gap-3">
            <CustomDropdown
              dropdownRef={sortDropdownRef}
              open={sortDropdownOpen}
              onToggle={() => setSortDropdownOpen((v) => !v)}
              triggerContent={
                <>
                  <SlidersHorizontal
                    size={15}
                    className="shrink-0 text-slate-500"
                  />
                  <span>{sortMode}</span>
                </>
              }
            >
              {sortOptions.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    setSortMode(opt);
                    setSortDropdownOpen(false);
                  }}
                  className={`flex w-full items-center gap-2 px-4 py-2.5 text-sm transition hover:bg-slate-50 ${
                    sortMode === opt
                      ? "font-bold text-orange-500"
                      : "font-medium text-slate-700"
                  }`}
                >
                  {sortMode === opt ? (
                    <span className="h-1.5 w-1.5 rounded-full bg-orange-400" />
                  ) : (
                    <span className="h-1.5 w-1.5" />
                  )}

                  {opt}
                </button>
              ))}
            </CustomDropdown>

            <button
              type="button"
              onClick={() => setPushEnabled((v) => !v)}
              className="flex h-11 items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
            >
              <Bell size={15} className="text-orange-500" />
              Push

              <span
                className={`relative h-6 w-11 rounded-full transition-colors duration-200 ${
                  pushEnabled ? "bg-orange-400" : "bg-slate-300"
                }`}
              >
                <span
                  className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition-all duration-200 ${
                    pushEnabled ? "left-6" : "left-1"
                  }`}
                />
              </span>
            </button>
          </div>
        </div>

        <div className="mb-8 border-b border-slate-200">
          <div className="flex items-center gap-8 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`relative flex items-center gap-2 whitespace-nowrap pb-4 text-sm font-medium transition ${
                  activeTab === tab
                    ? "text-orange-500"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {tab === "Incoming" && (
                  <span className="h-2 w-2 rounded-full bg-red-400" />
                )}

                {tab}

                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                    activeTab === tab
                      ? "bg-orange-100 text-orange-500"
                      : "text-slate-500"
                  }`}
                >
                  {getCount(tab)}
                </span>

                {activeTab === tab && (
                  <span className="absolute bottom-[-1px] left-0 h-[2px] w-full rounded-full bg-orange-400" />
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          {filteredOrders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-20 text-center text-sm font-medium text-slate-400">
              No {activeTab.toLowerCase()} orders found.
            </div>
          ) : (
            filteredOrders.map((order) => {
              const conf = statusConfig[order.status] || statusConfig.COMPLETED;
              const percent = timerPercent(order);
              const timerText = calculateTimer(order);

              return (
                <div
                  key={order.id}
                  className={`relative rounded-2xl border border-slate-200 border-l-4 ${conf.border} bg-white p-6 shadow-sm`}
                >
                  <div className="mb-6 flex items-start justify-between gap-6">
                 <div className="min-w-0 flex-1">
  <div className="mb-4 flex items-center gap-3">
    <span
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-black ${conf.pill}`}
    >
      <span className={`h-2 w-2 rounded-full ${conf.dot}`} />
      {conf.label}
    </span>

    <span className="text-sm font-black text-slate-800">
      ORD-{order.id}-ZA
    </span>
  </div>

  <div className="mb-3 flex flex-wrap items-center gap-4 text-sm font-medium text-slate-600">
    <span className="flex items-center gap-1">
      <Clock size={14} className="text-slate-400" />
      {new Date(order.paidAtIso || order.paidAt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })}
    </span>

    <span className="font-black text-slate-950">
      R {Number(order.orderTotal || 0).toFixed(2)}
    </span>

    <span className="flex items-center gap-1 text-emerald-600">
      <Package size={14} className="text-slate-400" />
      Due: R {Number(order.dueToFranchise || 0).toFixed(2)}
    </span>

    <span className="flex items-center gap-1">
      <Phone size={14} className="text-slate-400" />
      {maskPhone(order.customerPhone)}
    </span>
  </div>

  <p className="text-sm font-medium text-slate-600">
    {order.items
      ?.map((i) => `${i.quantity}x ${i.itemName}`)
      .join(", ") || "No items recorded"}
  </p>

  {order.callAttempts > 0 && (
    <div className="mt-2 text-[10px] font-bold text-red-600 animate-pulse">
      ⚠️ MANAGER BEING CALLED (Attempt {order.callAttempts}/3)
    </div>
  )}
</div>

                    {order.status === "INCOMING" && (
                      <div
                        className={`relative flex h-[58px] w-[58px] shrink-0 items-center justify-center ${
                          timerText === "00:00" ? "blink-red" : ""
                        }`}
                      >
                        <div
                          className="absolute inset-0 rounded-full"
                          style={{
                            background: `conic-gradient(${getTimerDialColor(
                              order
                            )} ${percent}%, #e5e7eb ${percent}%)`,
                          }}
                        />

                        <div className="absolute inset-[3px] rounded-full bg-white" />

                        <span
                          className={`relative z-10 font-mono text-xs font-black ${
                            timerText === "00:00"
                              ? "text-red-500 blink-red"
                              : getTimerDialColor(order) === "#10b981"
                              ? "text-emerald-600"
                              : getTimerDialColor(order) === "#f59e0b"
                              ? "text-orange-500"
                              : "text-red-500"
                          }`}
                        >
                          {timerText}
                        </span>
                      </div>
                    )}
                  </div>

                  {order.status === "INCOMING" && (
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => handleAction(order.id, "accept")}
                        className="flex h-12 items-center justify-center gap-2 rounded-xl bg-emerald-500 text-sm font-black text-white transition hover:bg-emerald-600 active:scale-[0.98]"
                      >
                        <Check size={17} />
                        ACCEPT
                      </button>

                      <button
                        type="button"
                        onClick={() => setDeclineOrderTarget(order)}
                        className="flex h-12 items-center justify-center gap-2 rounded-xl border border-red-200 bg-white text-sm font-black text-red-500 transition hover:bg-red-50 active:scale-[0.98]"
                      >
                        <X size={17} />
                        DECLINE
                      </button>
                    </div>
                  )}

                  {order.status === "ACCEPTED" && (
                    <button
                      type="button"
                      onClick={() => handleAction(order.id, "ready")}
                      className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-black text-white transition hover:bg-blue-700 active:scale-[0.99]"
                    >
                      <Bell size={17} />
                      MARK READY
                    </button>
                  )}

                {order.status === "READY" && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleAction(order.id, "complete")}
                            className="mb-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-slate-500 text-sm font-black text-white transition hover:bg-slate-600 active:scale-[0.99]"
                          >
                            <Check size={17} />
                            MARK COMPLETED
                          </button>

                          <button
                            type="button"
                            onClick={() => setSelectedTicket(order)}
                            className="h-10 w-full rounded-xl text-center text-xs font-bold uppercase tracking-widest text-slate-400 transition hover:bg-slate-50 hover:text-slate-700"
                          >
                            Tap to view details
                          </button>
                        </>
                      )}

                      {["COMPLETED", "DECLINED"].includes(order.status) && (
                        <button
                          type="button"
                          onClick={() => setSelectedTicket(order)}
                          className="h-10 w-full rounded-xl text-center text-xs font-bold uppercase tracking-widest text-slate-400 transition hover:bg-slate-50 hover:text-slate-700"
                        >
                          Tap to view details
                        </button>
                      )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {declineOrderTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl bg-white p-8 shadow-2xl">
            <h3 className="mb-6 text-center text-xl font-bold text-slate-800">
              Reason for Decline
            </h3>

            <div className="mb-8 space-y-3">
              {["Item out of stock", "Currently can't take orders"].map(
                (reason) => (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => setDeclineReason(reason)}
                    className={`w-full rounded-2xl border-2 p-4 text-left text-sm font-bold transition ${
                      declineReason === reason
                        ? "border-red-500 bg-red-50 text-red-700"
                        : "border-slate-100 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {reason}
                  </button>
                )
              )}
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setDeclineOrderTarget(null);
                  setDeclineReason("");
                }}
                className="flex-1 py-3 font-bold text-slate-400 hover:text-slate-600"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() =>
                  handleAction(declineOrderTarget.id, "decline", {
                    reason: declineReason,
                  })
                }
                disabled={!declineReason}
                className="flex-1 rounded-2xl bg-red-500 py-3 font-bold text-white shadow-lg shadow-red-100 transition hover:bg-red-600 disabled:opacity-50"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedTicket &&
        (() => {
          const conf =
            statusConfig[selectedTicket.status] || statusConfig.COMPLETED;

          const paidTime = new Date(
            selectedTicket.paidAtIso || selectedTicket.paidAt
          );

          const timeStr = paidTime.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          });

          const commission =
            Number(selectedTicket.orderTotal || 0) -
            Number(selectedTicket.dueToFranchise || 0);

          const subtotal = Number(selectedTicket.orderTotal || 0) / 1.15;
          const vat = Number(selectedTicket.orderTotal || 0) - subtotal;

          const parseInstructions = (raw) => {
            if (!raw) return [];
            if (Array.isArray(raw)) return raw.filter(Boolean);

            return raw
              .split(/\n|,/)
              .map((s) => s.trim())
              .filter(Boolean);
          };

          return (
            <div className="fixed inset-0 z-50 flex justify-end">
              <div
                className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
                onClick={() => setSelectedTicket(null)}
              />

              <div className="relative flex h-full w-full max-w-[420px] flex-col bg-white shadow-2xl">
                <div className="flex items-start justify-between px-6 pb-5 pt-6">
                  <div>
                    <h2 className="text-[1.35rem] font-black leading-tight text-slate-900">
                      Order ORD-{selectedTicket.id}-ZA
                    </h2>

                    <div className="mt-1.5 flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-black ${conf.pill}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${conf.dot}`} />
                        {selectedTicket.status}
                      </span>

                      <span className="text-sm font-semibold text-slate-500">
                        {timeStr}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedTicket(null)}
                    className="mt-1 rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto">
                  <div className="space-y-3 border-t border-slate-100 px-6 py-4">
                    <div className="flex items-center gap-3 text-sm text-slate-700">
                      <Phone size={15} className="shrink-0 text-slate-400" />

                      <span className="font-medium text-slate-500">
                        Customer:
                      </span>

                      <span className="font-bold text-slate-900">
                        {selectedTicket.customerPhone || "N/A"}
                      </span>
                    </div>

                    {selectedTicket.customerNotes && (
                      <div className="flex items-start gap-3 text-sm text-slate-700">
                        <div>
                          <span className="font-medium text-slate-500">
                            Notes:
                          </span>{" "}
                          <span className="italic text-slate-700">
                            "{selectedTicket.customerNotes}"
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="border-t border-slate-100 px-6 pb-2 pt-5">
                    <p className="mb-4 text-xs font-black uppercase tracking-widest text-slate-400">
                      Order Items
                    </p>

                    <div className="space-y-4">
                      {selectedTicket.items?.map((item, idx) => {
                        const instructions = parseInstructions(
                          item.specialInstructions
                        );

                        return (
                          <div
                            key={idx}
                            className="border-b border-slate-50 pb-4 last:border-0"
                          >
                            <div className="flex items-baseline justify-between gap-3">
                              <span className="text-sm font-black text-slate-900">
                                {item.quantity}x {item.itemName}
                              </span>

                              <span className="shrink-0 text-sm font-bold text-slate-900">
                                R{" "}
                                {Number(
                                  (item.unitPrice || 0) * (item.quantity || 1)
                                ).toFixed(2)}
                              </span>
                            </div>

                            {instructions.length > 0 && (
                              <ul className="mt-1.5 space-y-0.5">
                                {instructions.map((instr, i) => (
                                  <li
                                    key={i}
                                    className="flex items-baseline gap-1.5 text-xs text-slate-400"
                                  >
                                    <span className="text-slate-300">·</span>
                                    {instr}
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="border-t border-slate-100 px-6 pb-8 pt-5">
                    <p className="mb-4 text-xs font-black uppercase tracking-widest text-slate-400">
                      Financial Breakdown
                    </p>

                    <div className="space-y-2.5">
                      <div className="flex justify-between text-sm text-slate-500">
                        <span>Subtotal</span>
                        <span className="font-medium">
                          R {subtotal.toFixed(2)}
                        </span>
                      </div>

                      <div className="flex justify-between text-sm text-slate-500">
                        <span>VAT (15%)</span>
                        <span className="font-medium">R {vat.toFixed(2)}</span>
                      </div>

                      <div className="flex justify-between border-t border-slate-100 pt-2.5 text-sm font-black text-slate-900">
                        <span>Order Total</span>

                        <span>
                          R {Number(selectedTicket.orderTotal || 0).toFixed(2)}
                        </span>
                      </div>

                      <div className="flex justify-between text-sm font-semibold text-red-500">
                        <span>Commission</span>
                        <span>-R {commission.toFixed(2)}</span>
                      </div>

                      <div className="flex items-baseline justify-between border-t border-slate-100 pt-3">
                        <span className="text-sm font-bold text-slate-800">
                          Due to You
                        </span>

                        <span className="text-xl font-black text-emerald-500">
                          R{" "}
                          {Number(selectedTicket.dueToFranchise || 0).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
    </div>
  );
};

export default TransactionsPage;