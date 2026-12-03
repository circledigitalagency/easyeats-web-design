// Centralised auth/session storage.
//
// SECURITY (EES session isolation): by DEFAULT auth state is kept in
// `sessionStorage` instead of `localStorage`. `localStorage` is shared across
// every tab of the same browser/origin, so signing in as a second user (e.g. a
// Franchise Owner) in another tab would overwrite the token used by the first
// user's tab (e.g. a Store Manager). The first tab would then unknowingly ride
// on the second user's still-valid token, so the backend's "deactivated user"
// check could never fire for the first user. `sessionStorage` is scoped per
// browser tab, so each session keeps its own token and a deactivated user's tab
// keeps sending its own (now-rejected) token — causing the expected 401 +
// logout. This per-tab isolation is a deliberate guarantee (clause 3.5).
//
// REMEMBER-ME EXCEPTION: when the user explicitly selects "Remember Me" at
// sign-in, they are asking the browser to persist and share that identity
// across the whole browser instance (including after a full close/reopen).
// `sessionStorage` is cleared on browser close and cannot survive a restart, so
// for remembered sessions the backend is switched to `localStorage` via
// `setPersistent(true)`. The per-tab isolation trade-off is intentional and
// scoped to this opt-in case only; non-remembered sessions keep using
// `sessionStorage` and its isolation guarantee. The chosen mode is persisted in
// `localStorage` (under `auth_persistent`) ONLY when Remember Me is selected, so
// that after a browser restart this helper knows to read from the correct store
// before any login call runs — this is why the mode key is NOT routed through
// the selectable backend below. A non-Remember-Me login removes this key, so
// `localStorage` is left completely untouched/clean (an absent key is read as
// the non-persistent default on module load).
//
// All auth-related reads/writes MUST go through this helper so the storage
// backend stays consistent across the app.

// Dedicated key that records which backend holds the session. It MUST live in
// `localStorage` directly (not via the selectable backend) so it survives a
// browser restart and can be read on module load before any login.
const PERSIST_MODE_KEY = "auth_persistent";

// Keys that make up a user's authenticated session.
export const AUTH_KEYS = [
  "token",
  "role",
  "userId",
  "name",
  "username",
  "email",
  "firstLogin",
  "platform_trace_id",
  "session_last_activity",
  "session_expiry_at",
  PERSIST_MODE_KEY,
];

// Safe accessors for the raw browser stores. Both are wrapped defensively so
// the app degrades to a no-op (rather than crashing) if a store is unavailable.
const localStore = () => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

const sessionStore = () => {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
};

// Whether the current session should persist across a browser restart. Defaults
// to false (per-tab `sessionStorage`); initialized from the persisted mode key
// on module load so restoration reads the correct store after a restart.
let persistent = (() => {
  const store = localStore();
  return store ? store.getItem(PERSIST_MODE_KEY) === "true" : false;
})();

// Selectable backend: `localStorage` for remembered sessions, otherwise the
// default per-tab `sessionStorage`. Keeps the defensive fallback to null.
const backend = () => (persistent ? localStore() : sessionStore());

export const authStorage = {
  // Switch the storage backend. `true` routes reads/writes to `localStorage`
  // (remembered session), `false` back to `sessionStorage` (default, per-tab
  // isolation). When persistent, the chosen mode is persisted directly in
  // `localStorage` so it survives a browser restart. When NOT persistent, the
  // mode key is REMOVED rather than written as "false" — a non-Remember-Me
  // login must leave `localStorage` completely untouched/clean, matching the
  // original baseline where a non-remembered login wrote nothing to
  // `localStorage`. An absent key is correctly read as false (non-persistent
  // default) on module load.
  setPersistent(value) {
    persistent = Boolean(value);
    const store = localStore();
    if (!store) return;
    if (persistent) {
      store.setItem(PERSIST_MODE_KEY, "true");
    } else {
      store.removeItem(PERSIST_MODE_KEY);
    }
  },
  get(key) {
    const store = backend();
    return store ? store.getItem(key) : null;
  },
  set(key, value) {
    const store = backend();
    if (store) store.setItem(key, value);
  },
  remove(key) {
    const store = backend();
    if (store) store.removeItem(key);
  },
  clear() {
    // Wipe auth keys from BOTH stores so logout fully clears state regardless of
    // which mode was active (clause 3.2), then reset to the default mode.
    const stores = [localStore(), sessionStore()];
    stores.forEach((store) => {
      if (!store) return;
      AUTH_KEYS.forEach((key) => store.removeItem(key));
    });
    persistent = false;
  },
};

export default authStorage;
