// Bug-condition exploration property test — Portal Session Inactivity Timeout
//
// Spec: .kiro/specs/portal-session-inactivity-timeout-fix
// Property 1: Bug Condition — Inactivity timeout is enforced on protected routes.
//
// **Validates: Requirements 2.1, 2.2, 2.3, 2.4, 2.5, 2.6**
// (encodes the Bug Condition from requirements 1.1-1.6)
//
// IMPORTANT (bugfix workflow):
// This is a BUG-CONDITION EXPLORATION test. It is EXPECTED TO FAIL on the
// current (unfixed) code. The failure confirms the bug: the session-timeout
// feature (useSessionTimeout + SessionTimeoutModal) is only wired into the
// orphaned `src/components/Dashboard.jsx`, while the live protected route
// `/dashboard/*` in `src/App.jsx` renders `DashboardLayout` -> `MainContent`,
// which never mounts the hook or the modal. So the idle timer, warning modal,
// termination, server-side invalidation, redirect and session-expired message
// never fire on live protected pages.
//
// The SAME test will validate the fix once the wiring is moved into
// `DashboardLayout` (task 3). Do NOT change production code to make this pass.
//
// isBugCondition(X) = X.isAuthenticated AND X.onProtectedRoute
//                     AND X.idleMs >= applicableInactivityLimit(X.tabVisible)
// applicableInactivityLimit(visible) = 900000ms (15 min)
// applicableInactivityLimit(hidden)  = 300000ms (5 min)
// warning threshold (visible)        = 600000ms (10 min)

import React from "react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, act, cleanup } from "@testing-library/react";
import fc from "fast-check";

/* --------------------------------------------------------------------------
 * Module mocks
 *
 * - The pages rendered by MainContent are heavy (charts, maps, websockets).
 *   Stub them so the test focuses purely on the session-timeout wiring on the
 *   live protected layout.
 * - Mock the api module so we can observe any server-side invalidation /
 *   refresh request (Requirement 2.5) and spy on clearSession.
 * ------------------------------------------------------------------------ */

// Hoisted so the vi.mock factory (which is itself hoisted) can reference them.
const { apiPostMock, apiGetMock, clearSessionMock } = vi.hoisted(() => ({
  apiPostMock: vi.fn(() => Promise.resolve({ data: {} })),
  apiGetMock: vi.fn(() => Promise.resolve({ data: [] })),
  clearSessionMock: vi.fn(() => {
    // Mirror the real clearSession: wipe the authenticated session.
    window.sessionStorage.clear();
  }),
}));

vi.mock("../../lib/api", () => {
  const api = { post: apiPostMock, get: apiGetMock, put: vi.fn(), delete: vi.fn() };
  return { default: api, clearSession: clearSessionMock, getBaseURL: () => "https://m-dev-1-galactic.easyfindtech.co.za" };
});

// Lightweight stubs for every page the live MainContent can route to, so the
// protected route renders deterministically. The vi.mock *call* is hoisted, so
// the factory must be an inline function expression that does NOT call any
// outer helper during registration. The factory body itself runs lazily on
// import, where React is available.
vi.mock("../pages/payments/PayoutsByOrderPage", () => ({ default: () => React.createElement("div", { "data-testid": "page-payouts" }, "payouts") }));
vi.mock("../pages/payments/InvoicesPage", () => ({ default: () => React.createElement("div", { "data-testid": "page-invoices" }, "invoices") }));
vi.mock("../pages/payments/BankingPage", () => ({ default: () => React.createElement("div", { "data-testid": "page-banking" }, "banking") }));
vi.mock("../pages/AnalyticsDashboardPage", () => ({ default: () => React.createElement("div", { "data-testid": "page-analytics" }, "analytics") }));
vi.mock("../pages/FranchisePage", () => ({ default: () => React.createElement("div", { "data-testid": "page-franchise-legacy" }, "franchise-legacy") }));
vi.mock("../franchise/redesign/FranchiseRedesign", () => ({ default: () => React.createElement("div", { "data-testid": "page-franchise" }, "franchise") }));
vi.mock("../pages/MenuPage", () => ({ default: () => React.createElement("div", { "data-testid": "page-menu" }, "menu") }));
vi.mock("../pages/PromotionsPage", () => ({ default: () => React.createElement("div", { "data-testid": "page-promotions" }, "promotions") }));
vi.mock("../pages/TransactionsPage", () => ({ default: () => React.createElement("div", { "data-testid": "page-transactions" }, "transactions") }));
vi.mock("../pages/UsersPage", () => ({ default: () => React.createElement("div", { "data-testid": "page-users" }, "users") }));
vi.mock("../pages/AuditsPage", () => ({ default: () => React.createElement("div", { "data-testid": "page-audits" }, "audits") }));
vi.mock("../pages/ReportsPage", () => ({ default: () => React.createElement("div", { "data-testid": "page-reports" }, "reports") }));
vi.mock("../pages/CohortAnalysisPage", () => ({ default: () => React.createElement("div", { "data-testid": "page-cohort" }, "cohort") }));
vi.mock("../pages/SettingsPage", () => ({ default: () => React.createElement("div", { "data-testid": "page-settings" }, "settings") }));
vi.mock("../pages/ReviewsPage", () => ({ default: () => React.createElement("div", { "data-testid": "page-reviews" }, "reviews") }));
vi.mock("../pages/SupportCasesPage", () => ({ default: () => React.createElement("div", { "data-testid": "page-support" }, "support") }));
vi.mock("../pages/EnquiryQueuePage", () => ({ default: () => React.createElement("div", { "data-testid": "page-enquiries" }, "enquiries") }));
// Sidebar pulls in auth/navigation chrome; stub to keep the layout minimal.
vi.mock("../Sidebar", () => ({ default: () => <aside data-testid="sidebar" /> }));
// Route guards used inside MainContent — pass through so pages render.
vi.mock("../routes/OwnerRoute", () => ({ default: ({ children }) => <>{children}</> }));
vi.mock("../routes/RoleRoute", () => ({ default: ({ children }) => <>{children}</> }));

// Import after mocks are registered.
import App from "../../App";
import { authStorage } from "../../lib/authStorage";
import { SESSION_CONFIG } from "../../lib/sessionConfig";

const { VISIBLE_TIMEOUT_MS, HIDDEN_TIMEOUT_MS } = SESSION_CONFIG;
const WARNING_VISIBLE_MS = 600000; // 10 minutes (5 min before 15-min expiry)

/* ------------------------------ Helpers ---------------------------------- */

// Seed an authenticated, non-first-login portal session (so PrivateRoute lets
// us onto the live /dashboard/* route rendering DashboardLayout/MainContent).
function seedAuthenticatedSession() {
  authStorage.set("token", "valid-test-token");
  authStorage.set("role", "ADMINISTRATOR");
  authStorage.set("userId", "42");
  authStorage.set("name", "Test Admin");
  authStorage.set("username", "admin");
  authStorage.set("email", "admin@example.com");
  authStorage.set("firstLogin", "false");
}

function applicableInactivityLimit(tabVisible) {
  return tabVisible ? VISIBLE_TIMEOUT_MS : HIDDEN_TIMEOUT_MS;
}

// Set the current protected route path before App renders.
function setProtectedRoute(path) {
  window.history.pushState({}, "", path);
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

// Capture redirects. jsdom's window.location is not writable by default, so we
// replace it with a plain object that records href assignments.
let locationHrefSpy;
let originalLocation;
function installLocationSpy() {
  originalLocation = window.location;
  let currentHref = "https://m-dev-1-galactic.easyfindtech.co.za/dashboard/transactions";
  locationHrefSpy = {
    get: () => currentHref,
    set: (v) => {
      currentHref = v;
    },
  };
  delete window.location;
  Object.defineProperty(window, "location", {
    configurable: true,
    value: {
      get href() {
        return locationHrefSpy.get();
      },
      set href(v) {
        locationHrefSpy.set(v);
      },
      assign: (v) => locationHrefSpy.set(v),
      replace: (v) => locationHrefSpy.set(v),
      pathname: "/dashboard/transactions",
      search: "",
      origin: "https://m-dev-1-galactic.easyfindtech.co.za",
    },
  });
}
function restoreLocation() {
  if (originalLocation) {
    delete window.location;
    Object.defineProperty(window, "location", {
      configurable: true,
      value: originalLocation,
    });
  }
}

beforeEach(() => {
  vi.clearAllMocks();
  window.sessionStorage.clear();
  window.localStorage.clear();
  vi.useFakeTimers();
  setTabVisible(true);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  restoreLocation();
});

/* ------------------------------- The test -------------------------------- */

describe("Property 1 (Bug Condition): inactivity timeout is enforced on protected routes", () => {
  // Generator for buggy states: authenticated, on a protected route, idle at or
  // beyond the applicable inactivity limit, across both visibility states.
  const protectedRouteArb = fc.constantFrom(
    "/dashboard",
    "/dashboard/transactions",
    "/dashboard/menu",
    "/dashboard/users",
    "/dashboard/reports"
  );

  const buggyStateArb = fc
    .record({
      onProtectedRoute: protectedRouteArb,
      tabVisible: fc.boolean(),
      // extraIdleMs: how far PAST the applicable limit we idle (>= 0 keeps us in C).
      extraIdleMs: fc.constantFrom(0, 1000, 60000, 300000),
    })
    .map((s) => ({
      ...s,
      isAuthenticated: true,
      idleMs: applicableInactivityLimit(s.tabVisible) + s.extraIdleMs,
    }));

  it("for every bug-condition state: warns at 10 min, terminates, invalidates server-side, redirects to /?reason=timeout, shows expired message, and blocks protected access", async () => {
    await fc.assert(
      fc.asyncProperty(buggyStateArb, async (X) => {
        // Precondition: the generated state satisfies isBugCondition(X).
        expect(X.isAuthenticated).toBe(true);
        expect(X.idleMs).toBeGreaterThanOrEqual(
          applicableInactivityLimit(X.tabVisible)
        );

        // ---- Arrange: reset the world for this generated case. ----
        cleanup();
        vi.clearAllMocks();
        window.sessionStorage.clear();
        window.localStorage.clear();
        setTabVisible(X.tabVisible);
        installLocationSpy();
        seedAuthenticatedSession();
        setProtectedRoute(X.onProtectedRoute);

        // ---- Act: render the LIVE protected route and advance past thresholds. ----
        render(<App />);

        const warningThreshold = X.tabVisible
          ? WARNING_VISIBLE_MS
          : Math.max(0, HIDDEN_TIMEOUT_MS - 300000, HIDDEN_TIMEOUT_MS / 2);

        // Advance to the warning threshold and flush timers/effects.
        await act(async () => {
          vi.advanceTimersByTime(warningThreshold);
        });

        // Property 1 — warningShownAtTenMinutes: the countdown modal is visible.
        const warningShownAtTenMinutes = screen.queryByText("Still busy?") !== null;

        // Advance the rest of the way to (and a touch past) the expiry limit.
        await act(async () => {
          vi.advanceTimersByTime(X.idleMs - warningThreshold + 1000);
        });
        // Let any microtasks (e.g. the invalidation request) settle.
        await act(async () => {
          await Promise.resolve();
        });

        // Property 1 — serverSideInvalidated: a server-side invalidation /
        // refresh request was issued (Requirement 2.5).
        const invalidationCalls = apiPostMock.mock.calls.filter(([url]) =>
          /session|invalidate|logout|refresh/i.test(String(url))
        );
        const serverSideInvalidated = invalidationCalls.length > 0;

        // Property 1 — sessionTerminated + protectedAccessBlockedUntilReauth:
        // the authenticated session has been cleared (token gone).
        const sessionTerminated = authStorage.get("token") === null;
        const protectedAccessBlockedUntilReauth = sessionTerminated;

        // Property 1 — redirectedToLogin to /?reason=timeout.
        const redirectedToLogin =
          typeof window.location.href === "string" &&
          window.location.href.includes("/?reason=timeout");

        // Property 1 — sessionExpiredMessageShown: render the login landing
        // page with ?reason=timeout and expect a session-expired message.
        //
        // Observation-correctness fix: `installLocationSpy()` (used above to
        // capture the onTimeout redirect into window.location.href) replaces
        // window.location with a stub whose pathname/search are hard-coded to
        // the protected route. BrowserRouter reads window.location to resolve
        // the current URL, so while the stub is installed it would never see
        // `/?reason=timeout` from pushState and HomePage's reason effect would
        // never run. We've already observed `redirectedToLogin` from the stub's
        // href above, so restore the real window.location now and let the
        // router navigate to the real pushState'd URL. This only corrects how
        // the already-produced behavior is OBSERVED; no Property 1 assertion is
        // weakened (all six outcomes are still asserted true below).
        restoreLocation();
        cleanup();
        setProtectedRoute("/?reason=timeout");
        render(<App />);
        await act(async () => {
          await Promise.resolve();
        });
        const sessionExpiredMessageShown =
          screen.queryByText(/session (has )?expired|expired due to inactivity|timed out|logged out due to inactivity/i) !==
          null;

        // ---- Assert Property 1 for this buggy state. ----
        const observed = {
          warningShownAtTenMinutes,
          sessionTerminated,
          serverSideInvalidated,
          redirectedToLogin,
          sessionExpiredMessageShown,
          protectedAccessBlockedUntilReauth,
        };
        // Surface the exact per-outcome observations for documentation of the
        // bug (every outcome is false on the unfixed code).
        // eslint-disable-next-line no-console
        console.log("[bug-condition observed]", JSON.stringify({ X, observed }));
        expect(observed).toEqual({
          warningShownAtTenMinutes: true,
          sessionTerminated: true,
          serverSideInvalidated: true,
          redirectedToLogin: true,
          sessionExpiredMessageShown: true,
          protectedAccessBlockedUntilReauth: true,
        });
      }),
      { numRuns: 20 }
    );
  });
});
