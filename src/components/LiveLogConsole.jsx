import React, { useEffect, useMemo, useRef, useState } from "react";
import SockJS from "sockjs-client";
import { Client } from "@stomp/stompjs";
import api from "../lib/api";
import { authStorage } from "../lib/authStorage";

/**
 * Admin-only live server-log console.
 *
 * Renders as a self-contained box (intended to sit beneath the System Audit
 * Logs table). It:
 *   - checks GET /api/admin/logs/status to see if the feature is enabled for
 *     this environment (hides itself entirely if disabled or not admin),
 *   - loads the recent buffer from GET /api/admin/logs/recent,
 *   - subscribes to the STOMP topic /topic/admin/logs for a live tail,
 *     passing the JWT so the server-side admin gate authorises it.
 *
 * All access is enforced server-side; this component just presents the stream.
 */

const LEVEL_STYLES = {
  ERROR: "text-red-400",
  WARN: "text-amber-300",
  INFO: "text-emerald-300",
  DEBUG: "text-sky-300",
  TRACE: "text-gray-400",
};

const MAX_LINES = 2000;

export default function LiveLogConsole() {
  const [enabled, setEnabled] = useState(false);
  const [environment, setEnvironment] = useState("");
  const [checked, setChecked] = useState(false);
  const [connected, setConnected] = useState(false);

  const [lines, setLines] = useState([]);
  const [paused, setPaused] = useState(false);
  const [autoScroll, setAutoScroll] = useState(true);
  const [levelFilter, setLevelFilter] = useState("ALL");
  const [search, setSearch] = useState("");

  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  const clientRef = useRef(null);
  const scrollRef = useRef(null);

  // 1. Check feature status (also acts as the admin gate — 403 => hide).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.get("/api/admin/logs/status");
        if (cancelled) return;
        setEnabled(Boolean(res.data?.enabled));
        setEnvironment(res.data?.environment || "");
      } catch {
        if (!cancelled) setEnabled(false);
      } finally {
        if (!cancelled) setChecked(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // 2. Load recent buffer + open the live stream once we know it's enabled.
  useEffect(() => {
    if (!enabled) return;

    let disposed = false;

    // Seed with the recent buffer so the box isn't empty on open.
    api
      .get("/api/admin/logs/recent")
      .then((res) => {
        if (disposed) return;
        const buf = Array.isArray(res.data) ? res.data : [];
        setLines(buf.slice(-MAX_LINES));
      })
      .catch(() => {});

    const token = authStorage.get("token");
    const wsBaseUrl =
      import.meta.env.VITE_API_BASE_URL ||
      (window.location.protocol === "https:"
        ? `${window.location.protocol}//${window.location.hostname}`
        : `${window.location.protocol}//${window.location.hostname}:8080`);

    const client = new Client({
      webSocketFactory: () => new SockJS(`${wsBaseUrl}/ws/transactions`),
      reconnectDelay: 5000,
      connectHeaders: token ? { Authorization: `Bearer ${token}` } : {},
      onConnect: () => {
        setConnected(true);
        client.subscribe("/topic/admin/logs", (msg) => {
          if (pausedRef.current) return;
          try {
            const line = JSON.parse(msg.body);
            setLines((prev) => {
              const next = prev.length >= MAX_LINES ? prev.slice(1) : prev.slice();
              next.push(line);
              return next;
            });
          } catch {
            /* ignore malformed frame */
          }
        });
      },
      onDisconnect: () => setConnected(false),
      onStompError: () => setConnected(false),
      onWebSocketClose: () => setConnected(false),
    });

    client.activate();
    clientRef.current = client;

    return () => {
      disposed = true;
      try {
        client.deactivate();
      } catch {
        /* noop */
      }
    };
  }, [enabled]);

  // Auto-scroll to bottom on new lines when enabled.
  useEffect(() => {
    if (autoScroll && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [lines, autoScroll]);

  const visibleLines = useMemo(() => {
    const q = search.trim().toLowerCase();
    return lines.filter((l) => {
      if (levelFilter !== "ALL" && l.level !== levelFilter) return false;
      if (q && !`${l.logger} ${l.message}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [lines, levelFilter, search]);

  // Hidden entirely until we know the feature is on for this admin/environment.
  if (!checked || !enabled) return null;

  return (
    <div className="mt-8">
      <div className="mb-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-bold">Live Server Logs</h2>
          <span className="px-2 py-0.5 rounded text-xs bg-gray-800 text-gray-100 uppercase">
            {environment || "env"}
          </span>
          <span
            className={`px-2 py-0.5 rounded text-xs ${
              connected ? "bg-emerald-100 text-emerald-800" : "bg-gray-200 text-gray-600"
            }`}
          >
            {connected ? "● live" : "○ connecting"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            className="border rounded px-2 py-1 text-sm"
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
          >
            <option value="ALL">All levels</option>
            <option value="ERROR">Error</option>
            <option value="WARN">Warn</option>
            <option value="INFO">Info</option>
            <option value="DEBUG">Debug</option>
            <option value="TRACE">Trace</option>
          </select>

          <input
            className="border rounded px-2 py-1 text-sm"
            placeholder="Filter…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <button
            className={`px-3 py-1 rounded text-sm border ${
              paused ? "bg-amber-100 text-amber-800" : "hover:bg-gray-100"
            }`}
            onClick={() => setPaused((p) => !p)}
          >
            {paused ? "Resume" : "Pause"}
          </button>

          <label className="flex items-center gap-1 text-sm">
            <input
              type="checkbox"
              checked={autoScroll}
              onChange={(e) => setAutoScroll(e.target.checked)}
            />
            Auto-scroll
          </label>

          <button
            className="px-3 py-1 rounded text-sm border hover:bg-gray-100"
            onClick={() => setLines([])}
          >
            Clear
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="h-80 overflow-auto rounded-lg border bg-gray-950 p-3 font-mono text-xs leading-relaxed"
      >
        {visibleLines.length === 0 ? (
          <div className="text-gray-500">No log lines yet…</div>
        ) : (
          visibleLines.map((l, i) => (
            <div key={i} className="whitespace-pre-wrap break-words">
              <span className="text-gray-500">{l.time}</span>{" "}
              <span className={`font-bold ${LEVEL_STYLES[l.level] || "text-gray-300"}`}>
                {String(l.level).padEnd(5)}
              </span>{" "}
              <span className="text-gray-400">[{l.logger}]</span>{" "}
              <span className="text-gray-100">{l.message}</span>
            </div>
          ))
        )}
      </div>

      <div className="mt-1 text-xs text-gray-500">
        Showing {visibleLines.length} of {lines.length} buffered lines. Secrets are
        redacted server-side. Admin-only.
      </div>
    </div>
  );
}
