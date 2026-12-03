/**
 * useSessionTimeout — EES-614 Session Timeout Hook
 *
 * Core idle detection, cross-tab synchronisation, Page Visibility API,
 * warning state management, and session refresh/terminate logic.
 *
 * Business Rules:
 * - 15 min idle timeout (visible tab)
 * - 5 min idle timeout (hidden tab)
 * - Warning modal at 10 min idle (5 min before expiry)
 * - Cross-tab sync via BroadcastChannel
 * - WebSocket heartbeat resets idle timer
 * - Server-side token invalidation on timeout
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { SESSION_CONFIG } from "../lib/sessionConfig";
import api from "../lib/api";
import { authStorage } from "../lib/authStorage";

const {
  VISIBLE_TIMEOUT_MS,
  HIDDEN_TIMEOUT_MS,
  WARNING_BEFORE_EXPIRY_MS,
  ACTIVITY_DEBOUNCE_MS,
  BROADCAST_CHANNEL,
  KEYS,
} = SESSION_CONFIG;

// Derive a stable per-session suffix so cross-tab coordination (the
// BroadcastChannel name + the shared localStorage baseline/expiry keys) is
// scoped to ONE authenticated identity rather than the whole origin.
//
// Why this matters: auth state lives in `sessionStorage` (see authStorage.js),
// so two tabs of the same browser can hold two DIFFERENT users (e.g. a Store
// Owner in one tab and a Store Manager in another). The idle-sync primitives,
// however, are origin-global by nature — a single fixed channel name and fixed
// localStorage keys. Without scoping, activity in the Owner tab broadcasts
// "activity" to the Manager tab and rewrites the shared baseline, so each
// user's idle timer is reset by the other user's activity and neither session
// ever expires. Keying the sync on the identity keeps each session isolated:
// only tabs belonging to the SAME user coordinate.
//
// The suffix combines userId with a short token fingerprint so re-authenticating
// as the same user (new token) also gets a fresh, non-colliding scope.
function getSessionScope() {
  const userId = authStorage.get("userId") || "anon";
  const token = authStorage.get("token") || "";
  // Cheap, non-cryptographic fingerprint of the token (DJB2). Keeps the scope
  // short and avoids placing the raw token into a channel name / storage key.
  let hash = 5381;
  for (let i = 0; i < token.length; i++) {
    hash = ((hash << 5) + hash + token.charCodeAt(i)) | 0;
  }
  return `${userId}_${(hash >>> 0).toString(36)}`;
}

export function useSessionTimeout({ enabled = true, onTimeout, onWarning }) {
  // Per-session scope captured once on mount. Scopes the BroadcastChannel and
  // the localStorage baseline/expiry keys to this authenticated identity so
  // independent sessions in sibling tabs do not cross-contaminate idle timers.
  const scopeRef = useRef(getSessionScope());
  const scopedKeys = useRef({
    LAST_ACTIVITY: `${KEYS.LAST_ACTIVITY}:${scopeRef.current}`,
    EXPIRY: `${KEYS.EXPIRY}:${scopeRef.current}`,
  }).current;
  const scopedChannel = `${BROADCAST_CHANNEL}:${scopeRef.current}`;
  const [showWarning, setShowWarning] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(0);

  const warningTimerRef = useRef(null);
  const expiryTimerRef = useRef(null);
  const countdownRef = useRef(null);
  const lastActivityRef = useRef(Date.now());
  const isHiddenRef = useRef(document.hidden);
  const channelRef = useRef(null);
  const debounceRef = useRef(null);
  // Guards against double-termination (e.g. an expiry timer firing and a
  // visibility change that also detects the deadline has passed). handleExpiry
  // triggers server-side invalidation + redirect, so it must run at most once.
  const expiredRef = useRef(false);

  // Get current timeout based on tab visibility
  const getCurrentTimeout = useCallback(() => {
    return isHiddenRef.current ? HIDDEN_TIMEOUT_MS : VISIBLE_TIMEOUT_MS;
  }, []);

  // Clear all timers
  const clearTimers = useCallback(() => {
    if (warningTimerRef.current) clearTimeout(warningTimerRef.current);
    if (expiryTimerRef.current) clearTimeout(expiryTimerRef.current);
    if (countdownRef.current) clearInterval(countdownRef.current);
    warningTimerRef.current = null;
    expiryTimerRef.current = null;
    countdownRef.current = null;
  }, []);

  // Handle session expiry
  const handleExpiry = useCallback(() => {
    if (expiredRef.current) return; // idempotent — terminate exactly once
    expiredRef.current = true;
    clearTimers();
    setShowWarning(false);
    // Server-side invalidation (req 2.5): fire the invalidation request with the
    // current token BEFORE client cleanup / onTimeout (which clears the session).
    // A rejected promise must not break the termination flow, so swallow errors.
    try {
      Promise.resolve(api.post("/api/auth/session/invalidate")).catch((e) => {
        console.warn("[SessionTimeout] Server-side invalidation failed:", e?.message);
      });
    } catch (e) {
      console.warn("[SessionTimeout] Server-side invalidation failed:", e?.message);
    }
    localStorage.removeItem(scopedKeys.LAST_ACTIVITY);
    localStorage.removeItem(scopedKeys.EXPIRY);
    onTimeout?.();
  }, [clearTimers, onTimeout, scopedKeys]);

  // Start countdown display
  const startCountdown = useCallback((expiryTime) => {
    if (countdownRef.current) clearInterval(countdownRef.current);
    const updateRemaining = () => {
      const left = Math.max(0, Math.floor((expiryTime - Date.now()) / 1000));
      setRemainingSeconds(left);
      if (left <= 0) {
        clearInterval(countdownRef.current);
        countdownRef.current = null;
      }
    };
    updateRemaining();
    countdownRef.current = setInterval(updateRemaining, 1000);
  }, []);

  // (Re)arm the warning + expiry timers relative to a given last-activity
  // baseline, using the limit applicable to the CURRENT visibility state.
  //
  // This is the single source of truth for scheduling. It intentionally does
  // NOT update `lastActivityRef` or broadcast to other tabs: those only happen
  // on genuine user activity (see `resetTimer`). Visibility changes re-arm from
  // the EXISTING baseline so switching/backgrounding a tab shortens or extends
  // the applicable window without discarding already-accumulated idle time.
  const armTimersFrom = useCallback(
    (baseline) => {
      if (!enabled) return;

      const timeout = getCurrentTimeout();
      const expiryAt = baseline + timeout;
      const now = Date.now();

      // Keep the shared expiry in sync so other tabs / visibility transitions
      // compute the same deadline. Scoped per session so sibling tabs with a
      // different user do not read/overwrite this deadline.
      localStorage.setItem(scopedKeys.EXPIRY, expiryAt.toString());

      clearTimers();
      setShowWarning(false);

      // Already past the applicable deadline — expire immediately.
      if (now >= expiryAt) {
        handleExpiry();
        return;
      }

      const remaining = expiryAt - now;
      const warningDelay = Math.max(0, remaining - WARNING_BEFORE_EXPIRY_MS);

      warningTimerRef.current = setTimeout(() => {
        setShowWarning(true);
        startCountdown(expiryAt);
        onWarning?.();
      }, warningDelay);

      expiryTimerRef.current = setTimeout(() => {
        handleExpiry();
      }, remaining);
    },
    [enabled, getCurrentTimeout, clearTimers, startCountdown, handleExpiry, onWarning, scopedKeys]
  );

  // Reset idle timer (called ONLY on genuine user activity / explicit extend).
  // Records a fresh activity baseline, persists it, broadcasts to other tabs,
  // then arms the timers from "now".
  const resetTimer = useCallback(() => {
    if (!enabled) return;

    const now = Date.now();
    lastActivityRef.current = now;
    // Genuine activity re-opens a (possibly just-terminated) session window.
    expiredRef.current = false;

    // Persist the activity baseline for cross-tab sync and visibility re-arming.
    // Scoped per session so a sibling tab signed in as a different user neither
    // reads nor overwrites this baseline.
    localStorage.setItem(scopedKeys.LAST_ACTIVITY, now.toString());

    armTimersFrom(now);

    // Broadcast genuine activity to other tabs so they re-arm from the same
    // baseline. Visibility changes do NOT reach here, so merely switching tabs
    // can no longer keep a session alive indefinitely.
    if (channelRef.current) {
      const expiryAt = now + getCurrentTimeout();
      channelRef.current.postMessage({ type: "activity", timestamp: now, expiryAt });
    }
  }, [enabled, getCurrentTimeout, armTimersFrom, scopedKeys]);

  // Debounced activity handler
  const handleActivity = useCallback(() => {
    if (!enabled) return;
    if (debounceRef.current) return; // Already debounced

    debounceRef.current = setTimeout(() => {
      debounceRef.current = null;
    }, ACTIVITY_DEBOUNCE_MS);

    resetTimer();
  }, [enabled, resetTimer]);

  // Extend session (called from "Stay Logged In" button)
  const extendSession = useCallback(async () => {
    try {
      // Refresh the token server-side
      const res = await api.post("/api/auth/refresh");
      // Update stored token with the fresh one
      if (res?.data?.token) {
        authStorage.set("token", res.data.token);
      }
    } catch (e) {
      // If refresh fails, still reset the client timer
      console.warn("[SessionTimeout] Token refresh failed:", e.message);
    }
    resetTimer();
  }, [resetTimer]);

  // WebSocket heartbeat signal (called by TransactionsPage)
  const onWebSocketHeartbeat = useCallback(() => {
    if (!enabled) return;
    resetTimer();
  }, [enabled, resetTimer]);

  // Handle visibility change
  useEffect(() => {
    if (!enabled) return;

    const handleVisibilityChange = () => {
      isHiddenRef.current = document.hidden;

      // A visibility change is NOT user activity: do not reset the idle
      // baseline and do not broadcast to other tabs. Simply re-arm the timers
      // from the existing last-activity baseline using the limit that now
      // applies (hidden shortens the window to 5 min, visible restores 15 min).
      // armTimersFrom() expires immediately if the applicable deadline has
      // already passed (e.g. a tab that was hidden long enough to cross the
      // 5-minute hidden limit).
      armTimersFrom(lastActivityRef.current);
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [enabled, armTimersFrom]);

  // Set up activity event listeners
  useEffect(() => {
    if (!enabled) return;

    const events = ["mousemove", "keydown", "click", "scroll", "touchstart"];
    events.forEach((e) => window.addEventListener(e, handleActivity, { passive: true }));

    // Initial timer start
    resetTimer();

    return () => {
      events.forEach((e) => window.removeEventListener(e, handleActivity));
      clearTimers();
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [enabled, handleActivity, resetTimer, clearTimers]);

  // Cross-tab sync via BroadcastChannel
  useEffect(() => {
    if (!enabled) return;

    try {
      // Session-scoped channel: only tabs authenticated as the SAME user share
      // this channel, so a different user's tab can neither see nor reset this
      // session's idle timer.
      channelRef.current = new BroadcastChannel(scopedChannel);
      channelRef.current.onmessage = (event) => {
        const { type, timestamp } = event.data || {};
        if (type === "activity" && timestamp > lastActivityRef.current) {
          // Another tab reported GENUINE user activity — adopt its baseline and
          // re-arm from it using our own applicable (visibility-based) limit.
          // Only real activity is broadcast now, so a background/foreground tab
          // swap can no longer masquerade as activity and keep the session alive.
          lastActivityRef.current = timestamp;
          armTimersFrom(timestamp);
        } else if (type === "logout") {
          handleExpiry();
        }
      };
    } catch {
      // BroadcastChannel not supported — fall back to storage events. Adopt the
      // other tab's activity baseline (don't call resetTimer, which would stamp
      // "now" and re-broadcast) and re-arm from that shared baseline. The key is
      // session-scoped, so only same-user tabs trigger a re-arm.
      const handleStorage = (e) => {
        if (e.key === scopedKeys.LAST_ACTIVITY && e.newValue) {
          const ts = parseInt(e.newValue, 10);
          if (ts > lastActivityRef.current) {
            lastActivityRef.current = ts;
            armTimersFrom(ts);
          }
        }
      };
      window.addEventListener("storage", handleStorage);
      return () => window.removeEventListener("storage", handleStorage);
    }

    return () => {
      channelRef.current?.close();
      channelRef.current = null;
    };
  }, [enabled, handleExpiry, armTimersFrom, scopedChannel, scopedKeys]);

  return {
    showWarning,
    remainingSeconds,
    extendSession,
    onWebSocketHeartbeat,
    resetTimer,
  };
}
