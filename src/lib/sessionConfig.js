/**
 * Session timeout configuration — EES-614
 * All durations in milliseconds.
 * Configurable via environment variables or this single file.
 */
export const SESSION_CONFIG = {
  // Idle timeout when tab is visible (15 minutes)
  VISIBLE_TIMEOUT_MS: parseInt(import.meta.env.VITE_SESSION_TIMEOUT_MS || "900000", 10),

  // Idle timeout when tab is hidden/backgrounded (5 minutes)
  HIDDEN_TIMEOUT_MS: parseInt(import.meta.env.VITE_SESSION_HIDDEN_TIMEOUT_MS || "300000", 10),

  // Warning appears this many ms before expiry (5 minutes before)
  WARNING_BEFORE_EXPIRY_MS: parseInt(import.meta.env.VITE_SESSION_WARNING_MS || "300000", 10),

  // WebSocket heartbeat interval (30 seconds)
  WS_HEARTBEAT_INTERVAL_MS: 30000,

  // WebSocket disconnect grace period (5 minutes)
  WS_GRACE_PERIOD_MS: 300000,

  // Debounce interval for activity events (2 seconds)
  ACTIVITY_DEBOUNCE_MS: 2000,

  // Draft autosave retention period (24 hours)
  DRAFT_RETENTION_MS: 24 * 60 * 60 * 1000,

  // BroadcastChannel name for cross-tab sync
  BROADCAST_CHANNEL: "session_timeout_sync",

  // localStorage keys
  KEYS: {
    LAST_ACTIVITY: "session_last_activity",
    EXPIRY: "session_expiry_at",
    TAB_VISIBLE: "session_tab_visible",
  },
};
