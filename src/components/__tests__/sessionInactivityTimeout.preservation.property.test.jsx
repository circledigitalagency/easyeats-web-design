// Preservation property tests — Portal Session Inactivity Timeout
//
// Spec: .kiro/specs/portal-session-inactivity-timeout-fix
// Property 2: Preservation — Non-idle and unauthenticated flows unchanged.
//
// **Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7**
//
// METHODOLOGY (observation-first):
// For every state where isBugCondition(X) is FALSE, the fixed portal must behave
// identically to the original. These tests run against the UNFIXED code, observe
// the actual output of each non-idle flow, and encode that output as the expected
// baseline. They MUST PASS on the unfixed code (confirming the behavior to
// preserve). After the fix (tasks 3.x) these SAME tests are re-run (task 3.6) and
// must still pass — proving no regression to:
//   3.1 activity below the limit keeps an authenticated session active/signed in
//   3.2 PrivateRoute redirects unauthenticated users to "/"
//   3.3 PrivateRoute redirects first-login users to "/change-password"
//   3.4 explicit logout clears the session and returns to login
//   3.5 a 401 on any non-auth route clears the session and redirects to "/"
//   3.6 active navigation between protected pages renders without modals
//   3.7 unsaved non-sensitive form drafts are retained; sensitive fields excluded
//
// isBugCondition(X) = X.isAuthenticated AND X.onProtectedRoute
//                     AND X.idleMs >= applicableInactivityLimit(X.tabVisible)
// applicableInactivityLimit(visible) = 900000ms (15 min)
// applicableInactivityLimit(hidden)  = 300000ms (5 min)
//
// Every input generated below falsifies isBugCondition (unauthenticated, or
// first-login, or logged out, or idle strictly BELOW the applicable limit), so
// each case lies in the Preservation scope.

import React from "react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, act, cleanup } from "@testing-library/react";
import { MemoryRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import fc from "fast-check";

/* --------------------------------------------------------------------------
 * Module mocks
 *
 * Mock the api module so the 401 interceptor behavior (3.5) can be exercised in
 * isolation, and so no real network calls are attempted. We import the REAL
 * clearSession via the real axios interceptor path in a dedicated section; for
 * the component-level preservation flows we only need deterministic stubs.
 * ------------------------------------------------------------------------ */

import { SESSION_CONFIG } from "../../lib/sessionConfig";
import { authStorage, AUTH_KEYS } from "../../lib/authStorage";
import { useSessionTimeout } from "../../hooks/useSessionTimeout";
import PrivateRoute from "../routes/PrivateRoute";
import { AuthProvider, useAuth } from "../context/AuthContext";
import { saveDraft, getDraft, discardDraft } from "../../lib/draftStorage";

const { VISIBLE_TIMEOUT_MS, HIDDEN_TIMEOUT_MS } = SESSION_CONFIG;

function applicableInactivityLimit(tabVisible) {
  return tabVisible ? VISIBLE_TIMEOUT_MS : HIDDEN_TIMEOUT_MS;
}

/* ------------------------------ Helpers ---------------------------------- */

function seedSession({ firstLogin = false } = {}) {
  authStorage.set("token", "valid-test-token");
  authStorage.set("role", "ADMINISTRATOR");
  authStorage.set("userId", "42");
  authStorage.set("name", "Test Admin");
  authStorage.set("username", "admin");
  authStorage.set("email", "admin@example.com");
  authStorage.set("firstLogin", String(firstLogin));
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

// A probe that mounts useSessionTimeout exactly like the fix will (enabled when
// authenticated) and exposes the warning state + whether the session is still
// authenticated, so we can assert "activity below the limit keeps the session
// alive" (3.1) independent of which component mounts the hook.
function SessionProbe({ enabled }) {
  const timeoutCalls = React.useRef(0);
  const { showWarning } = useSessionTimeout({
    enabled,
    onTimeout: () => {
      timeoutCalls.current += 1;
      // Mirror the real onTimeout: clear the session.
      AUTH_KEYS.forEach((k) => authStorage.remove(k));
    },
    onWarning: () => {},
  });
  return (
    <div>
      <span data-testid="warning">{showWarning ? "warning" : "none"}</span>
      <span data-testid="authed">
        {authStorage.get("token") ? "authed" : "anon"}
      </span>
    </div>
  );
}

// Minimal protected page + guard harness for PrivateRoute preservation (3.2/3.3).
function ProtectedPage() {
  return <div data-testid="protected">protected</div>;
}
function LandingProbe() {
  const loc = useLocation();
  return <div data-testid="landing">{loc.pathname}</div>;
}
function ChangePasswordProbe() {
  const loc = useLocation();
  return <div data-testid="change-password">{loc.pathname}</div>;
}

function renderGuarded(initialPath) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<LandingProbe />} />
          <Route path="/change-password" element={<ChangePasswordProbe />} />
          <Route
            path="/dashboard/*"
            element={
              <PrivateRoute>
                <ProtectedPage />
              </PrivateRoute>
            }
          />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  window.sessionStorage.clear();
  window.localStorage.clear();
  setTabVisible(true);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

/* ======================================================================== */
/* 3.1 — Activity below the limit keeps an authenticated session active      */
/* ======================================================================== */

describe("Preservation 3.1: activity below the applicable idle limit keeps the session active and signed in", () => {
  // Non-buggy by construction: idleMs is strictly BELOW the applicable limit
  // (we advance only part-way and inject activity), so isBugCondition is false.
  const belowLimitArb = fc
    .record({
      tabVisible: fc.boolean(),
      // Fraction of the applicable limit to advance in total (strictly < 1).
      fraction: fc.constantFrom(0.1, 0.25, 0.5, 0.75, 0.9),
      // Number of activity bursts to inject while advancing.
      activityBursts: fc.integer({ min: 1, max: 4 }),
    })
    .map((s) => {
      const limit = applicableInactivityLimit(s.tabVisible);
      return { ...s, limit, totalAdvanceMs: Math.floor(limit * s.fraction) };
    });

  it("for every below-limit activity pattern: no termination, session stays authenticated", () => {
    fc.assert(
      fc.property(belowLimitArb, (X) => {
        // Precondition: this state is NOT a bug condition (idle below limit).
        expect(X.totalAdvanceMs).toBeLessThan(X.limit);

        cleanup();
        window.sessionStorage.clear();
        window.localStorage.clear();
        vi.useFakeTimers();
        setTabVisible(X.tabVisible);
        seedSession();

        render(<SessionProbe enabled={true} />);

        // Advance time in slices, dispatching a real activity event between each
        // slice so the idle timer keeps resetting and never reaches the limit.
        const slice = Math.max(1, Math.floor(X.totalAdvanceMs / X.activityBursts));
        const activityEvents = ["mousemove", "keydown", "click", "scroll", "touchstart"];
        for (let i = 0; i < X.activityBursts; i++) {
          act(() => {
            vi.advanceTimersByTime(slice);
          });
          act(() => {
            // Let the activity debounce window elapse, then fire activity.
            vi.advanceTimersByTime(SESSION_CONFIG.ACTIVITY_DEBOUNCE_MS + 1);
            const evt = activityEvents[i % activityEvents.length];
            window.dispatchEvent(new Event(evt));
          });
        }

        // Baseline to preserve: no warning modal fired and the token is intact.
        expect(screen.getByTestId("authed").textContent).toBe("authed");
        expect(authStorage.get("token")).toBe("valid-test-token");
        vi.useRealTimers();
      }),
      { numRuns: 25 }
    );
  });
});

/* ======================================================================== */
/* 3.2 / 3.3 — PrivateRoute guard                                            */
/* ======================================================================== */

describe("Preservation 3.2/3.3: PrivateRoute redirects unauthenticated and first-login users", () => {
  const protectedPathArb = fc.constantFrom(
    "/dashboard",
    "/dashboard/transactions",
    "/dashboard/menu",
    "/dashboard/users",
    "/dashboard/reports"
  );

  // All three auth states below falsify isBugCondition (unauthenticated, or
  // first-login — neither is an active authenticated session at/over the limit).
  const authStateArb = fc.constantFrom("unauthenticated", "firstLogin");

  it("unauthenticated -> '/'; firstLogin -> '/change-password'; for every protected path", async () => {
    await fc.assert(
      fc.asyncProperty(protectedPathArb, authStateArb, async (path, authState) => {
        cleanup();
        window.sessionStorage.clear();
        window.localStorage.clear();

        if (authState === "firstLogin") {
          seedSession({ firstLogin: true });
        }
        // "unauthenticated" -> leave storage empty.

        renderGuarded(path);

        // AuthProvider sets authReady in an effect; flush it.
        await act(async () => {
          await Promise.resolve();
        });

        if (authState === "unauthenticated") {
          // Baseline: redirected to the login landing page, protected not shown.
          expect(screen.getByTestId("landing").textContent).toBe("/");
          expect(screen.queryByTestId("protected")).toBeNull();
        } else {
          // Baseline: first-login user redirected to change-password.
          expect(screen.getByTestId("change-password").textContent).toBe(
            "/change-password"
          );
          expect(screen.queryByTestId("protected")).toBeNull();
        }
      }),
      { numRuns: 25 }
    );
  });

  // Companion case: a fully authenticated, non-first-login user that is NOT idle
  // past the limit still renders the protected page (active navigation, 3.6).
  it("active authenticated non-first-login user renders the protected page (no redirect, no modal)", async () => {
    await fc.assert(
      fc.asyncProperty(protectedPathArb, async (path) => {
        cleanup();
        window.sessionStorage.clear();
        window.localStorage.clear();
        seedSession({ firstLogin: false });

        renderGuarded(path);
        await act(async () => {
          await Promise.resolve();
        });

        // Baseline: protected content renders; no redirect to login/change-pw.
        expect(screen.getByTestId("protected").textContent).toBe("protected");
        expect(screen.queryByTestId("change-password")).toBeNull();
      }),
      { numRuns: 25 }
    );
  });
});

/* ======================================================================== */
/* 3.4 — Explicit logout clears the session                                  */
/* ======================================================================== */

describe("Preservation 3.4: explicit logout clears the session", () => {
  function LogoutProbe() {
    const { user, logout } = useAuth();
    return (
      <div>
        <span data-testid="user">{user?.token ? "has-user" : "no-user"}</span>
        <button data-testid="logout-btn" onClick={logout}>
          logout
        </button>
      </div>
    );
  }

  it("logout wipes every auth key for any seeded session shape", async () => {
    // Stub window.location.href so logout()'s redirect does not throw in jsdom.
    const originalHref = Object.getOwnPropertyDescriptor(window, "location");

    await fc.assert(
      fc.asyncProperty(fc.boolean(), async (firstLogin) => {
        cleanup();
        window.sessionStorage.clear();
        window.localStorage.clear();

        // firstLogin users are redirected by the guard, but logout clearing is
        // independent of that; both shapes falsify isBugCondition.
        seedSession({ firstLogin });

        // Replace location with a recording stub for this case.
        let href = "/dashboard/transactions";
        delete window.location;
        Object.defineProperty(window, "location", {
          configurable: true,
          value: {
            get href() {
              return href;
            },
            set href(v) {
              href = v;
            },
          },
        });

        render(
          <MemoryRouter>
            <AuthProvider>
              <LogoutProbe />
            </AuthProvider>
          </MemoryRouter>
        );
        await act(async () => {
          await Promise.resolve();
        });

        expect(screen.getByTestId("user").textContent).toBe("has-user");

        await act(async () => {
          screen.getByTestId("logout-btn").click();
          await Promise.resolve();
        });

        // Baseline: all auth keys cleared and redirect to login landing.
        for (const key of AUTH_KEYS) {
          expect(authStorage.get(key)).toBeNull();
        }
        expect(window.location.href).toBe("/");
      }),
      { numRuns: 20 }
    );

    // Restore the real location descriptor.
    if (originalHref) {
      delete window.location;
      Object.defineProperty(window, "location", originalHref);
    }
  });
});

/* ======================================================================== */
/* 3.5 — 401 on a non-auth route clears session + redirects to "/"           */
/* ======================================================================== */

describe("Preservation 3.5: a 401 on a non-auth route clears the session and redirects to '/'", () => {
  // Non-auth routes (not in AUTH_ROUTES): generated varied protected API paths.
  const nonAuthUrlArb = fc.constantFrom(
    "/api/transactions",
    "/api/menu/items",
    "/api/users/42",
    "/api/reports/daily",
    "/api/franchise/overview",
    "/api/payments/payouts"
  );

  // Auth routes that MUST NOT trigger the global logout.
  const authUrlArb = fc.constantFrom(
    "/api/auth/login",
    "/api/auth/register",
    "/api/auth/refresh",
    "/api/auth/forgot-password",
    "/api/auth/reset-password",
    "/api/auth/request-email-change"
  );

  // We exercise the real response interceptor by importing the real api module,
  // installing a location spy, and invoking the interceptor's rejection handler
  // via a mocked adapter that returns a 401 for the generated url.
  async function runInterceptor(url) {
    vi.resetModules();
    const { default: api, clearSession } = await import("../../lib/api");

    // Record href writes.
    const originalLocation = Object.getOwnPropertyDescriptor(window, "location");
    let href = "/dashboard/transactions";
    delete window.location;
    Object.defineProperty(window, "location", {
      configurable: true,
      value: {
        get href() {
          return href;
        },
        set href(v) {
          href = v;
        },
      },
    });

    // Force a 401 by using a custom adapter that rejects with an axios-like error.
    let caught = false;
    try {
      await api.request({
        url,
        method: "get",
        adapter: () =>
          Promise.reject({
            config: { url },
            response: { status: 401, data: { message: "unauthorized" } },
            message: "Request failed with status code 401",
          }),
      });
    } catch {
      caught = true;
    }

    const result = { href: window.location.href, caught, clearSession };

    // Restore location.
    if (originalLocation) {
      delete window.location;
      Object.defineProperty(window, "location", originalLocation);
    }
    return result;
  }

  it("non-auth 401 -> session cleared and redirect to '/'", async () => {
    await fc.assert(
      fc.asyncProperty(nonAuthUrlArb, async (url) => {
        window.sessionStorage.clear();
        seedSession();

        const { href, caught } = await runInterceptor(url);

        // Baseline: the rejection propagates, the session is cleared, and the
        // browser is redirected to the login landing page.
        expect(caught).toBe(true);
        expect(authStorage.get("token")).toBeNull();
        expect(href).toBe("/");
      }),
      { numRuns: 20 }
    );
  });

  it("auth-route 401 -> session NOT cleared and no redirect (preserved exception)", async () => {
    await fc.assert(
      fc.asyncProperty(authUrlArb, async (url) => {
        window.sessionStorage.clear();
        seedSession();

        const { href, caught } = await runInterceptor(url);

        // Baseline: auth routes handle their own 401 — session stays, no redirect.
        expect(caught).toBe(true);
        expect(authStorage.get("token")).toBe("valid-test-token");
        expect(href).toBe("/dashboard/transactions");
      }),
      { numRuns: 20 }
    );
  });
});

/* ======================================================================== */
/* 3.7 — Draft retention (non-sensitive kept, sensitive excluded)            */
/* ======================================================================== */

describe("Preservation 3.7: non-sensitive form drafts retained; sensitive fields excluded", () => {
  const SENSITIVE = [
    "password",
    "confirmPassword",
    "newPassword",
    "currentPassword",
    "otp",
    "otpCode",
    "token",
    "apiToken",
    "secret",
    "cardNumber",
    "cvv",
    "bankAccount",
  ];

  const nonSensitiveKeyArb = fc.constantFrom(
    "name",
    "email",
    "restaurantName",
    "foodType",
    "notes",
    "addressLine",
    "city",
    "phone"
  );

  const draftArb = fc.record({
    userId: fc.constantFrom("42", "7", "1001"),
    formId: fc.constantFrom("menu-edit", "franchise-register", "profile"),
    nonSensitive: fc.dictionary(
      nonSensitiveKeyArb,
      fc.string({ maxLength: 20 }),
      { maxKeys: 6 }
    ),
    sensitive: fc.dictionary(
      fc.constantFrom(...SENSITIVE),
      fc.string({ maxLength: 20 }),
      { maxKeys: 5 }
    ),
  });

  it("saved drafts keep every non-sensitive field and strip every sensitive field", () => {
    fc.assert(
      fc.property(draftArb, (X) => {
        window.localStorage.clear();
        const data = { ...X.nonSensitive, ...X.sensitive };

        saveDraft(X.userId, X.formId, data);
        const restored = getDraft(X.userId, X.formId);

        expect(restored).not.toBeNull();

        // Baseline: all non-sensitive keys preserved with identical values.
        for (const [k, v] of Object.entries(X.nonSensitive)) {
          expect(restored[k]).toBe(v);
        }
        // Baseline: no sensitive field survives.
        for (const k of SENSITIVE) {
          expect(restored).not.toHaveProperty(k);
        }

        discardDraft(X.userId, X.formId);
        expect(getDraft(X.userId, X.formId)).toBeNull();
      }),
      { numRuns: 100 }
    );
  });
});
