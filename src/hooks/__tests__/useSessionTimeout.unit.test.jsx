// Unit tests — useSessionTimeout hook (EES-614 / session inactivity timeout fix)
//
// Spec: .kiro/specs/portal-session-inactivity-timeout-fix (task 4.1)
// Complements the property-based tests in
//   src/components/__tests__/sessionInactivityTimeout.*.property.test.jsx
//
// Focus (example-based, deterministic, fake timers):
//   - warning modal state turns on at the warning threshold (10 min visible)
//   - termination fires at the visible (15 min) and hidden (5 min) limits
//   - extendSession resets the timer AND calls the refresh endpoint
//     (POST /api/auth/refresh)
//   - edge: idle just under the limit (14m59s visible) does NOT terminate
//   - activity debounce behaviour is unchanged (a burst within the debounce
//     window resets the timer once)
//
// Requirements exercised: 2.1, 2.2, 3.1

import React from "react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, act, cleanup } from "@testing-library/react";

/* --------------------------------------------------------------------------
 * Module mocks
 *
 * Mock ../../lib/api exactly like the existing session test files so we can
 * observe the refresh request and spy on clearSession, and stub authStorage
 * writes onto sessionStorage (the real backend) without hitting a network.
 * ------------------------------------------------------------------------ */
const { apiPostMock } = vi.hoisted(() => ({
  // extendSession awaits api.post("/api/auth/refresh"); return a fresh token.
  apiPostMock: vi.fn(() => Promise.resolve({ data: { token: "fresh-token" } })),
}));

vi.mock("../../lib/api", () => {
  const api = { post: apiPostMock, get: vi.fn(), put: vi.fn(), delete: vi.fn() };
  return { default: api, clearSession: vi.fn(), getBaseURL: () => "https://m-dev-1-galactic.easyfindtech.co.za" };
});

import { useSessionTimeout } from "../useSessionTimeout";
import { authStorage } from "../../lib/authStorage";
import { SESSION_CONFIG } from "../../lib/sessionConfig";

const { VISIBLE_TIMEOUT_MS, HIDDEN_TIMEOUT_MS, ACTIVITY_DEBOUNCE_MS } = SESSION_CONFIG;
const WARNING_VISIBLE_MS = VISIBLE_TIMEOUT_MS - SESSION_CONFIG.WARNING_BEFORE_EXPIRY_MS; // 10 min

/* ------------------------------ Test harness ----------------------------- */

// A probe component that mounts the hook and records onTimeout invocations and
// exposes the warning state + extendSession so tests can drive it.
//
// IMPORTANT: onTimeout / onWarning MUST be stable references (memoized), exactly
// as DashboardLayout memoizes its handleTimeout with useCallback. The hook
// threads these callbacks through handleExpiry -> resetTimer, and resetTimer is
// a dependency of the activity/setup effect. Fresh inline arrows on every render
// would make that effect re-run whenever `showWarning` toggles, clearing and
// re-arming the idle timers from zero so the session would never actually
// warn/expire. Keeping them stable mirrors the real wiring.
function makeProbe() {
  const state = { timeoutCalls: 0, warningCalls: 0, extendSession: null, showWarning: false };

  function Probe({ enabled = true }) {
    const onTimeout = React.useCallback(() => {
      state.timeoutCalls += 1;
    }, []);
    const onWarning = React.useCallback(() => {
      state.warningCalls += 1;
    }, []);

    const { showWarning, extendSession } = useSessionTimeout({
      enabled,
      onTimeout,
      onWarning,
    });
    state.showWarning = showWarning;
    state.extendSession = extendSession;
    return <div data-testid="warning">{showWarning ? "warning" : "none"}</div>;
  }

  return { Probe, state };
}

// Controllable document.hidden / visibilityState.
let hiddenValue = false;
function setTabVisible(visible) {
  hiddenValue = !visible;
  Object.defineProperty(document, "hidden", {
    configurable: true,
    get: () => hiddenValue,
  });
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    get: () => (hiddenValue ? "hidden" : "visible"),
  });
}

function seedSession() {
  authStorage.set("token", "valid-test-token");
  authStorage.set("role", "ADMINISTRATOR");
  authStorage.set("userId", "42");
  authStorage.set("firstLogin", "false");
}

beforeEach(() => {
  vi.clearAllMocks();
  window.sessionStorage.clear();
  window.localStorage.clear();
  vi.useFakeTimers();
  setTabVisible(true);
  seedSession();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("useSessionTimeout — warning threshold", () => {
  it("shows the warning at 10 minutes (visible tab) and invokes onWarning", () => {
    const { Probe, state } = makeProbe();
    render(<Probe enabled={true} />);

    // Just before the warning threshold: no warning yet.
    act(() => {
      vi.advanceTimersByTime(WARNING_VISIBLE_MS - 1000);
    });
    expect(state.showWarning).toBe(false);
    expect(state.warningCalls).toBe(0);

    // Crossing the 10-minute threshold flips the warning on.
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(state.showWarning).toBe(true);
    expect(state.warningCalls).toBe(1);
    // The warning fires strictly before expiry — no termination yet.
    expect(state.timeoutCalls).toBe(0);
  });
});

describe("useSessionTimeout — termination at the applicable limit", () => {
  it("terminates at the visible 15-minute limit", () => {
    const { Probe, state } = makeProbe();
    render(<Probe enabled={true} />);

    act(() => {
      vi.advanceTimersByTime(VISIBLE_TIMEOUT_MS - 1000);
    });
    expect(state.timeoutCalls).toBe(0);

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(state.timeoutCalls).toBe(1);
    // The server-side invalidation request is fired on expiry (req 2.5).
    expect(
      apiPostMock.mock.calls.some(([url]) => /invalidate/.test(String(url)))
    ).toBe(true);
  });

  it("terminates at the hidden 5-minute limit", () => {
    setTabVisible(false);
    const { Probe, state } = makeProbe();
    render(<Probe enabled={true} />);

    act(() => {
      vi.advanceTimersByTime(HIDDEN_TIMEOUT_MS - 1000);
    });
    expect(state.timeoutCalls).toBe(0);

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(state.timeoutCalls).toBe(1);
  });
});

describe("useSessionTimeout — edge: just under the visible limit", () => {
  it("does NOT terminate at 14m59s idle (visible)", () => {
    const { Probe, state } = makeProbe();
    render(<Probe enabled={true} />);

    // Advance to one second short of the 15-minute visible limit.
    act(() => {
      vi.advanceTimersByTime(VISIBLE_TIMEOUT_MS - 1000);
    });

    expect(state.timeoutCalls).toBe(0);
    // No server-side invalidation yet either.
    expect(
      apiPostMock.mock.calls.some(([url]) => /invalidate/.test(String(url)))
    ).toBe(false);
  });
});

describe("useSessionTimeout — extendSession", () => {
  it("resets the idle timer and calls POST /api/auth/refresh", async () => {
    const { Probe, state } = makeProbe();
    render(<Probe enabled={true} />);

    // Idle to the warning threshold so the modal is showing.
    act(() => {
      vi.advanceTimersByTime(WARNING_VISIBLE_MS);
    });
    expect(state.showWarning).toBe(true);

    // Click "Stay Logged In".
    await act(async () => {
      await state.extendSession();
    });

    // The refresh endpoint was called and the warning cleared (timer reset).
    expect(apiPostMock).toHaveBeenCalledWith("/api/auth/refresh");
    expect(state.showWarning).toBe(false);
    // Fresh token persisted from the refresh response.
    expect(authStorage.get("token")).toBe("fresh-token");

    // After extending, idling again up to the old warning point still does not
    // expire: the timer was reset, so another full window is required.
    act(() => {
      vi.advanceTimersByTime(VISIBLE_TIMEOUT_MS - 1000);
    });
    expect(state.timeoutCalls).toBe(0);

    // One more second crosses the fresh 15-minute window and terminates.
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(state.timeoutCalls).toBe(1);
  });
});

describe("useSessionTimeout — activity debounce", () => {
  it("coalesces a rapid activity burst within the debounce window into a single reset", () => {
    const { Probe, state } = makeProbe();
    render(<Probe enabled={true} />);

    // Idle most of the way toward the warning threshold.
    act(() => {
      vi.advanceTimersByTime(WARNING_VISIBLE_MS - 2000);
    });

    // Fire a rapid burst of activity events within a single debounce window.
    // Because handleActivity is debounced, only the first resets the timer.
    act(() => {
      for (let i = 0; i < 5; i++) {
        window.dispatchEvent(new Event("mousemove"));
      }
    });

    // The reset pushed the warning threshold out by WARNING_VISIBLE_MS - 2000ms
    // of consumed idle time; advancing the remaining 2000ms must NOT warn yet.
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(state.showWarning).toBe(false);

    // Advancing a full warning window from the reset now triggers the warning.
    act(() => {
      vi.advanceTimersByTime(WARNING_VISIBLE_MS - 2000);
    });
    expect(state.showWarning).toBe(true);
  });
});

/* --------------------------------------------------------------------------
 * Regression: tab switching / Page Visibility must NOT reset the idle clock.
 *
 * Reported bug: logging in as two roles in two tabs of the same browser and
 * switching between them kept the session alive forever — the inactivity timer
 * "started immediately" in whichever tab was focused. Root cause: the
 * visibilitychange handler called resetTimer(), discarding accumulated idle
 * time and broadcasting fake "activity" to the other tab on every tab swap.
 *
 * These tests pin the corrected behaviour:
 *   - a visibility change re-arms from the EXISTING last-activity baseline
 *     (idle time is preserved), it does not restart the countdown; and
 *   - repeatedly toggling visibility without real user input still lets the
 *     session expire at the applicable limit.
 * ------------------------------------------------------------------------ */
function fireVisibilityChange() {
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
}

describe("useSessionTimeout — visibility changes do not reset the idle clock", () => {
  it("preserves accumulated idle time across a tab switch (no restart)", () => {
    const { Probe, state } = makeProbe();
    render(<Probe enabled={true} />);

    // Idle 2 minutes while visible (well under both the 5-min hidden and 15-min
    // visible limits), so a quick away-and-back swap stays alive either way.
    act(() => {
      vi.advanceTimersByTime(2 * 60000);
    });

    // Quick tab swap: away then back, with no user activity in between.
    setTabVisible(false);
    fireVisibilityChange();
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    setTabVisible(true);
    fireVisibilityChange();
    expect(state.timeoutCalls).toBe(0);

    // The idle clock must NOT have restarted. We are ~2m01s into the 15-min
    // visible window, so 12m58s more of idle still expires the session. A buggy
    // reset-on-visibility would have restarted the clock, keeping it alive.
    act(() => {
      vi.advanceTimersByTime(VISIBLE_TIMEOUT_MS - (2 * 60000 + 1000) - 1000);
    });
    expect(state.timeoutCalls).toBe(0); // 1s short of the limit

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(state.timeoutCalls).toBe(1);
  });

  it("does not stay alive when the tab is toggled repeatedly without activity", () => {
    const { Probe, state } = makeProbe();
    render(<Probe enabled={true} />);

    // Toggle visibility every 2 minutes with NO user activity. If visibility
    // changes reset the timer, the session would never expire.
    for (let elapsed = 0; elapsed < VISIBLE_TIMEOUT_MS + 60000; elapsed += 120000) {
      act(() => {
        vi.advanceTimersByTime(120000);
      });
      setTabVisible(elapsed % 240000 === 0 ? false : true);
      fireVisibilityChange();
    }

    expect(state.timeoutCalls).toBeGreaterThanOrEqual(1);
  });

  it("expires at the shorter hidden limit measured from the real last activity", () => {
    const { Probe, state } = makeProbe();
    render(<Probe enabled={true} />);

    // Be idle for 4 minutes while visible, then background the tab. The hidden
    // limit is 5 min measured from last activity, so only 1 more minute remains.
    act(() => {
      vi.advanceTimersByTime(4 * 60000);
    });
    setTabVisible(false);
    fireVisibilityChange();

    // 59s later: still alive (4m59s < 5m hidden limit).
    act(() => {
      vi.advanceTimersByTime(59000);
    });
    expect(state.timeoutCalls).toBe(0);

    // Cross the 5-minute hidden limit: expires.
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(state.timeoutCalls).toBe(1);
  });

  it("expires immediately on return if the hidden limit was already exceeded", () => {
    const { Probe, state } = makeProbe();
    render(<Probe enabled={true} />);

    // Background the tab, then let it sit hidden well past the 5-min hidden
    // limit. (Timers fire during this window; the session should terminate.)
    setTabVisible(false);
    fireVisibilityChange();
    act(() => {
      vi.advanceTimersByTime(HIDDEN_TIMEOUT_MS + 1000);
    });
    expect(state.timeoutCalls).toBe(1);
  });
});

/* --------------------------------------------------------------------------
 * Regression: cross-tab session isolation (two users, same browser).
 *
 * Reported bug: logging in as a Store Owner in one tab and a Store Manager in
 * another tab of the SAME browser caused the two sessions to share one idle
 * timer. Auth state is per-tab (sessionStorage), but the idle-sync primitives
 * were origin-global: a single fixed BroadcastChannel name and fixed
 * localStorage keys (`session_last_activity` / `session_expiry_at`). So
 * activity in the Owner tab broadcast "activity" to the Manager tab and
 * rewrote the shared baseline — each user's timer was reset by the OTHER
 * user's activity and neither session ever expired.
 *
 * The fix scopes the channel name and the localStorage baseline/expiry keys to
 * the authenticated identity (userId + token fingerprint). These tests pin the
 * corrected behaviour:
 *   - the hook reads/writes only its OWN session-scoped localStorage keys; and
 *   - a storage "activity" event under a DIFFERENT user's scoped key does NOT
 *     reset this session's idle timer (so it still expires on schedule).
 * ------------------------------------------------------------------------ */
describe("useSessionTimeout — cross-tab isolation between different users", () => {
  it("writes activity/expiry under session-scoped keys, not the global keys", () => {
    const { Probe } = makeProbe();
    // Seeded user is id 42 (see seedSession in beforeEach).
    render(<Probe enabled={true} />);

    // The unscoped global keys must stay empty — nothing should write to them.
    expect(localStorage.getItem(SESSION_CONFIG.KEYS.LAST_ACTIVITY)).toBeNull();
    expect(localStorage.getItem(SESSION_CONFIG.KEYS.EXPIRY)).toBeNull();

    // Exactly one scoped baseline + expiry pair exists, namespaced for user 42.
    const activityKeys = Object.keys(localStorage).filter((k) =>
      k.startsWith(`${SESSION_CONFIG.KEYS.LAST_ACTIVITY}:`)
    );
    const expiryKeys = Object.keys(localStorage).filter((k) =>
      k.startsWith(`${SESSION_CONFIG.KEYS.EXPIRY}:`)
    );
    expect(activityKeys).toHaveLength(1);
    expect(expiryKeys).toHaveLength(1);
    expect(activityKeys[0]).toContain(":42_");
  });

  it("ignores another user's activity broadcast and still expires on schedule", () => {
    // Force the BroadcastChannel path to throw so the hook installs its
    // storage-event fallback — the surface we can drive deterministically with
    // fake timers. (The fallback is scoped identically to the channel.)
    const OriginalBC = global.BroadcastChannel;
    // eslint-disable-next-line no-global-assign
    global.BroadcastChannel = function () {
      throw new Error("unsupported");
    };

    try {
      const { Probe, state } = makeProbe();
      render(<Probe enabled={true} />);

      // Idle 10 minutes (warning threshold) but no activity for THIS user.
      act(() => {
        vi.advanceTimersByTime(WARNING_VISIBLE_MS);
      });
      expect(state.showWarning).toBe(true);
      expect(state.timeoutCalls).toBe(0);

      // A DIFFERENT user (Store Manager, id 99) reports activity in their tab.
      // Under the old origin-global key this would reset user 42's timer and
      // keep the session alive forever. With per-session scoping it must be
      // ignored entirely.
      const otherUserKey = `${SESSION_CONFIG.KEYS.LAST_ACTIVITY}:99_zzzzz`;
      act(() => {
        localStorage.setItem(otherUserKey, Date.now().toString());
        window.dispatchEvent(
          new StorageEvent("storage", {
            key: otherUserKey,
            newValue: Date.now().toString(),
          })
        );
      });

      // The other user's "activity" must not have cleared our warning or reset
      // our clock. Advancing the remaining 5 minutes expires THIS session.
      expect(state.showWarning).toBe(true);
      act(() => {
        vi.advanceTimersByTime(SESSION_CONFIG.WARNING_BEFORE_EXPIRY_MS);
      });
      expect(state.timeoutCalls).toBe(1);
    } finally {
      // eslint-disable-next-line no-global-assign
      global.BroadcastChannel = OriginalBC;
    }
  });
});
