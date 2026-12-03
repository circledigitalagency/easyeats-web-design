// Integration tests — Portal Session Inactivity Timeout (end-to-end flows)
//
// Spec: .kiro/specs/portal-session-inactivity-timeout-fix (task 4.2)
//
// These exercise the FULL protected-route session-timeout flow by rendering the
// live <App /> (BrowserRouter -> AuthProvider -> /dashboard/* -> PrivateRoute ->
// DashboardLayout -> MainContent). They reuse the harness and mocking patterns
// from the existing session test files in this folder:
//   - page/Sidebar/route-guard stubs so MainContent renders deterministically
//   - the ../../lib/api mock to observe the refresh + invalidation POSTs
//   - the window.location spy to capture the onTimeout redirect
//   - the authenticated-session seeding helper
//
// Flows covered:
//   1. Full flow: authenticate -> idle to warning -> "Stay Logged In" (refresh
//      succeeds, timer resets, modal dismissed) -> idle to expiry -> terminate,
//      server-side invalidation requested, redirect to /?reason=timeout, and the
//      login page then shows the session-expired message.
//   2. Context switching: navigate across multiple protected pages while active
//      (dispatching activity) with a single timer instance and no spurious
//      modals, then let it expire once idle.
//   3. Hidden-tab flow: document.hidden = true, advance 5 minutes, confirm
//      termination; returning to a protected route (now unauthenticated)
//      redirects to login.
//
// Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 3.6
//
// NOTE: These assert the behavior of the (already fixed) production wiring in
// DashboardLayout. No production code is modified.

import React from "react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, act, cleanup } from "@testing-library/react";
import {
  MemoryRouter,
  Routes,
  Route,
  useNavigate,
} from "react-router-dom";

/* --------------------------------------------------------------------------
 * Module mocks (hoisted) — mirror the bug-condition integration test.
 *
 * - api.post resolves by default; the refresh endpoint returns a fresh token so
 *   "Stay Logged In" can update storage. We observe refresh + invalidation POSTs.
 * - clearSession wipes the authenticated session (like the real helper).
 * ------------------------------------------------------------------------ */
const { apiPostMock, apiGetMock, clearSessionMock } = vi.hoisted(() => ({
  apiPostMock: vi.fn((url) => {
    if (String(url).includes("/api/auth/refresh")) {
      return Promise.resolve({ data: { token: "refreshed-test-token" } });
    }
    return Promise.resolve({ data: {} });
  }),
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

// Lightweight stubs for every page the live MainContent can route to.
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
// The redesigned screens (src/design) replace these routes. Stub them with the same test ids so this
// file keeps testing the session timeout, not the screens.
vi.mock("../../design/integration/DesignShell", () => ({ default: ({ children }) => <>{children}</> }));
vi.mock("../../design/integration/DesignPages", () => {
  const stub = (id) => () => React.createElement("div", { "data-testid": id }, id);
  return {
    DesignDashboard: stub("page-analytics"), DesignOrders: stub("page-transactions"), DesignMenu: stub("page-menu"),
    DesignPromotions: stub("page-promotions"), DesignPromotionForm: stub("page-promotions"), DesignReviews: stub("page-reviews"),
    DesignReports: stub("page-reports"), DesignFranchise: stub("page-franchise"), DesignFranchiseEdit: stub("page-franchise"),
    DesignFranchiseHours: stub("page-franchise"), DesignPayments: stub("page-payments"), DesignCases: stub("page-support"),
    DesignCase: stub("page-support"), DesignUsers: stub("page-users"), DesignSettings: stub("page-settings"), DesignEnquiries: stub("page-enquiries"), DesignAudits: stub("page-audits"),
  };
});
// Sidebar pulls in auth/navigation chrome; stub to keep the layout minimal.
vi.mock("../Sidebar", () => ({ default: () => <aside data-testid="sidebar" /> }));
// Route guards used inside MainContent — pass through so pages render.
vi.mock("../routes/OwnerRoute", () => ({ default: ({ children }) => <>{children}</> }));
vi.mock("../routes/RoleRoute", () => ({ default: ({ children }) => <>{children}</> }));

// Import after mocks are registered.
import App from "../../App";
import { authStorage } from "../../lib/authStorage";
import { SESSION_CONFIG } from "../../lib/sessionConfig";
// Live protected-layout pieces, assembled into a MemoryRouter harness for the
// context-switching flow where deterministic in-router navigation is required.
import { AuthProvider } from "../context/AuthContext";
import PrivateRoute from "../routes/PrivateRoute";
import DashboardLayout from "../DashboardLayout";

const { VISIBLE_TIMEOUT_MS, HIDDEN_TIMEOUT_MS, WARNING_BEFORE_EXPIRY_MS } = SESSION_CONFIG;
const WARNING_VISIBLE_MS = VISIBLE_TIMEOUT_MS - WARNING_BEFORE_EXPIRY_MS; // 10 min

const TIMEOUT_MESSAGE =
  /Your session has expired due to inactivity\. Please log in again\./i;

/* ------------------------------ Helpers ---------------------------------- */

function seedAuthenticatedSession() {
  authStorage.set("token", "valid-test-token");
  authStorage.set("role", "ADMINISTRATOR");
  authStorage.set("userId", "42");
  authStorage.set("name", "Test Admin");
  authStorage.set("username", "admin");
  authStorage.set("email", "admin@example.com");
  authStorage.set("firstLogin", "false");
}

function setProtectedRoute(path) {
  window.history.pushState({}, "", path);
}

// Controllable document.hidden / visibilityState, with a dispatched event so the
// hook's visibilitychange listener fires exactly like the browser.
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

async function fireVisibilityChange() {
  await act(async () => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
}

// Replace window.location with a recording stub so the onTimeout redirect
// (window.location.href = "/?reason=timeout") is captured instead of navigating.
let originalLocation;
function installLocationSpy() {
  originalLocation = window.location;
  let currentHref = "https://m-dev-1-galactic.easyfindtech.co.za/dashboard/transactions";
  delete window.location;
  Object.defineProperty(window, "location", {
    configurable: true,
    value: {
      get href() {
        return currentHref;
      },
      set href(v) {
        currentHref = v;
      },
      assign: (v) => {
        currentHref = v;
      },
      replace: (v) => {
        currentHref = v;
      },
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
  originalLocation = undefined;
}

async function flushMicrotasks() {
  await act(async () => {
    await Promise.resolve();
  });
}

// Live-layout harness for the context-switching flow. It mounts the SAME live
// components the real /dashboard/* route renders (AuthProvider -> PrivateRoute
// -> DashboardLayout -> MainContent) inside a MemoryRouter, and exposes a
// hidden "nav" control that drives deterministic in-router navigation via
// react-router's useNavigate (reliable under fake timers, unlike raw popstate
// against BrowserRouter). This keeps a SINGLE DashboardLayout mounted across
// navigations, so the session timer is a single instance throughout.
let navigateFn = null;
function NavController() {
  navigateFn = useNavigate();
  return null;
}
function renderLiveLayout(initialPath) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <AuthProvider>
        <NavController />
        <Routes>
          <Route
            path="/dashboard/*"
            element={
              <PrivateRoute>
                <DashboardLayout />
              </PrivateRoute>
            }
          />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );
}
async function navigateLive(path) {
  await act(async () => {
    navigateFn(path);
    await Promise.resolve();
  });
}

function invalidationCalls() {
  return apiPostMock.mock.calls.filter(([url]) =>
    /\/api\/auth\/session\/invalidate/.test(String(url))
  );
}
function refreshCalls() {
  return apiPostMock.mock.calls.filter(([url]) =>
    /\/api\/auth\/refresh/.test(String(url))
  );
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

/* ======================================================================== */
/* Flow 1 — Full protected-route flow with "Stay Logged In" then expiry      */
/* ======================================================================== */

describe("Integration: full protected-route session-timeout flow", () => {
  it("warns at 10 min, extends via 'Stay Logged In' (refresh + reset), then expires -> invalidate + redirect + expired message", async () => {
    installLocationSpy();
    seedAuthenticatedSession();
    setProtectedRoute("/dashboard/transactions");

    render(<App />);

    // Protected page renders on the live route.
    expect(screen.getByTestId("page-transactions")).toBeInTheDocument();
    expect(screen.queryByText("Still busy?")).toBeNull();

    // --- Idle to the warning threshold: the countdown modal appears. ---
    await act(async () => {
      vi.advanceTimersByTime(WARNING_VISIBLE_MS);
    });
    expect(screen.getByText("Still busy?")).toBeInTheDocument();

    // --- Click "Stay Logged In": refresh succeeds, timer resets, modal gone. ---
    const stayBtn = screen.getByRole("button", { name: /stay logged in/i });
    await act(async () => {
      stayBtn.click();
      await Promise.resolve();
    });

    // Refresh endpoint was hit and the fresh token was stored.
    expect(refreshCalls().length).toBe(1);
    expect(authStorage.get("token")).toBe("refreshed-test-token");
    // Modal dismissed and session NOT terminated by the extend path.
    expect(screen.queryByText("Still busy?")).toBeNull();
    expect(clearSessionMock).not.toHaveBeenCalled();
    expect(invalidationCalls().length).toBe(0);

    // --- Confirm the timer actually reset: idle just below warning, still OK. ---
    await act(async () => {
      vi.advanceTimersByTime(WARNING_VISIBLE_MS - 1000);
    });
    expect(screen.queryByText("Still busy?")).toBeNull();
    expect(authStorage.get("token")).toBe("refreshed-test-token");

    // --- Now idle all the way to expiry from the reset point. ---
    await act(async () => {
      // We already advanced WARNING_VISIBLE_MS - 1000 since the reset; go the
      // remaining distance past the full visible timeout.
      vi.advanceTimersByTime(VISIBLE_TIMEOUT_MS - (WARNING_VISIBLE_MS - 1000) + 1000);
    });
    await flushMicrotasks();

    // Termination outcomes (req 2.1, 2.3, 2.5, 2.6):
    expect(clearSessionMock).toHaveBeenCalledTimes(1);
    expect(invalidationCalls().length).toBe(1); // server-side invalidation requested
    expect(authStorage.get("token")).toBeNull(); // session terminated / access blocked
    expect(window.location.href).toBe("/?reason=timeout"); // redirect to login

    // --- The login landing page then shows the session-expired message. ---
    // Restore the real location so BrowserRouter resolves the pushState'd URL,
    // then render the login route with the timeout reason.
    restoreLocation();
    cleanup();
    setProtectedRoute("/?reason=timeout");
    render(<App />);
    await flushMicrotasks();

    expect(screen.getByText(TIMEOUT_MESSAGE)).toBeInTheDocument();
    // The login modal is presented alongside the message (req 2.6).
    expect(screen.getByRole("heading", { name: /sign in/i })).toBeInTheDocument();
  });
});

/* ======================================================================== */
/* Flow 2 — Context switching across protected pages (single timer, no modal) */
/* ======================================================================== */

describe("Integration: active navigation across protected pages (req 3.6)", () => {
  it("navigating between pages while active keeps one timer alive with no spurious modal, then expires once idle", async () => {
    installLocationSpy();
    seedAuthenticatedSession();

    renderLiveLayout("/dashboard/transactions");
    expect(screen.getByTestId("page-transactions")).toBeInTheDocument();

    // Visit a sequence of protected pages, dispatching activity + navigating
    // between each, always staying below the warning threshold between bursts.
    const visits = [
      ["/dashboard/menu", "page-menu"],
      ["/dashboard/users", "page-users"],
      ["/dashboard/reports", "page-reports"],
      ["/dashboard/promotions", "page-promotions"],
    ];

    for (const [path, testId] of visits) {
      // Idle a little (well under the 10-min warning), then act + navigate.
      await act(async () => {
        vi.advanceTimersByTime(WARNING_VISIBLE_MS - 60000); // 9 minutes
      });
      // No warning should have appeared yet.
      expect(screen.queryByText("Still busy?")).toBeNull();

      // Real user activity resets the idle timer (let the debounce window pass).
      await act(async () => {
        vi.advanceTimersByTime(SESSION_CONFIG.ACTIVITY_DEBOUNCE_MS + 1);
        window.dispatchEvent(new Event("mousemove"));
      });
      // Navigate to the next protected page via the live router (single mounted
      // DashboardLayout — the session timer instance is preserved across this).
      await navigateLive(path);

      expect(screen.getByTestId(testId)).toBeInTheDocument();
      // Still authenticated, still no warning, and never terminated mid-activity.
      expect(authStorage.get("token")).toBe("valid-test-token");
      expect(screen.queryByText("Still busy?")).toBeNull();
      expect(clearSessionMock).not.toHaveBeenCalled();
    }

    // A single timer instance: exactly one invalidation fires at the single
    // expiry, never multiple. Now stop interacting and idle to expiry.
    await act(async () => {
      vi.advanceTimersByTime(WARNING_VISIBLE_MS);
    });
    expect(screen.getByText("Still busy?")).toBeInTheDocument();

    await act(async () => {
      vi.advanceTimersByTime(WARNING_BEFORE_EXPIRY_MS + 1000);
    });
    await flushMicrotasks();

    // Exactly one termination + one server-side invalidation (one timer).
    expect(clearSessionMock).toHaveBeenCalledTimes(1);
    expect(invalidationCalls().length).toBe(1);
    expect(authStorage.get("token")).toBeNull();
    expect(window.location.href).toBe("/?reason=timeout");
  });
});

/* ======================================================================== */
/* Flow 3 — Hidden-tab expiry (5 min) + return-to-protected redirects to login */
/* ======================================================================== */

describe("Integration: hidden-tab inactivity flow (req 2.4)", () => {
  it("backgrounded tab idle for 5 minutes terminates the session", async () => {
    installLocationSpy();
    seedAuthenticatedSession();
    setProtectedRoute("/dashboard/transactions");

    render(<App />);
    expect(screen.getByTestId("page-transactions")).toBeInTheDocument();

    // Background the tab: the hook switches to the 5-minute hidden timeout.
    setTabVisible(false);
    await fireVisibilityChange();

    // Advance the hidden timeout (5 min) plus a touch to cross expiry.
    await act(async () => {
      vi.advanceTimersByTime(HIDDEN_TIMEOUT_MS + 1000);
    });
    await flushMicrotasks();

    // Termination outcomes for the hidden tab.
    expect(clearSessionMock).toHaveBeenCalledTimes(1);
    expect(invalidationCalls().length).toBe(1);
    expect(authStorage.get("token")).toBeNull();
    expect(window.location.href).toBe("/?reason=timeout");
  });

  it("after hidden-tab termination, returning to a protected route redirects to login", async () => {
    // Simulate the post-termination state: session is already cleared (as the
    // hidden-tab flow above leaves it) and the user navigates back to a
    // protected route. PrivateRoute must send them to the login landing page.
    restoreLocation();
    window.sessionStorage.clear(); // unauthenticated now
    setProtectedRoute("/dashboard/transactions");

    render(<App />);
    await flushMicrotasks();

    // Protected content must NOT render; the login landing page is shown.
    expect(screen.queryByTestId("page-transactions")).toBeNull();
    // HomePage (login landing) renders its "Sign in" affordance (the landing
    // page shows the Sign in button; no auto-opened modal without a reason/action).
    // The redesigned landing page shows "Sign in" as a link in its header.
    expect(
      screen.getAllByText(/sign in/i).length
    ).toBeGreaterThan(0);
  });
});
