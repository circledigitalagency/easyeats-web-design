// Unit tests — DashboardLayout onTimeout wiring (session inactivity timeout fix)
//
// Spec: .kiro/specs/portal-session-inactivity-timeout-fix (task 4.1)
//
// Focus (example-based, deterministic, fake timers):
//   - When the idle timer expires on the LIVE layout, onTimeout calls
//     clearSession() and redirects to "/?reason=timeout" (requirements 2.1,
//     2.3, 2.6 for the frontend wiring).
//   - The warning modal ("Still busy?") appears at the warning threshold and
//     is rendered by the layout itself.
//   - The hook is enabled only when a user is present (enabled: !!user).
//
// The onTimeout handler in DashboardLayout is memoized via useCallback. These
// tests assert the observable result (clearSession + redirect) without
// depending on that implementation detail, but the memoization is what lets the
// timer actually reach expiry — so a regression there would surface here as a
// missing termination.
//
// Requirements exercised: 2.1, 2.3, 2.6

import React from "react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, act, cleanup } from "@testing-library/react";

/* --------------------------------------------------------------------------
 * Module mocks
 * - Mock ../../lib/api to spy on clearSession and observe the invalidation POST.
 * - Mock heavy children (Sidebar, MainContent) so the layout renders minimally.
 * - Mock AuthContext.useAuth so we control the `user` the layout reads.
 * ------------------------------------------------------------------------ */
const { apiPostMock, clearSessionMock } = vi.hoisted(() => ({
  apiPostMock: vi.fn(() => Promise.resolve({ data: {} })),
  clearSessionMock: vi.fn(() => window.sessionStorage.clear()),
}));

vi.mock("../../lib/api", () => {
  const api = { post: apiPostMock, get: vi.fn(), put: vi.fn(), delete: vi.fn() };
  return { default: api, clearSession: clearSessionMock, getBaseURL: () => "https://m-dev-1-galactic.easyfindtech.co.za" };
});

vi.mock("../Sidebar", () => ({ default: () => <aside data-testid="sidebar" /> }));
vi.mock("../MainContent", () => ({ default: () => <main data-testid="main" /> }));

const { useAuthMock } = vi.hoisted(() => ({ useAuthMock: vi.fn() }));
vi.mock("../context/AuthContext", () => ({ useAuth: useAuthMock }));

import DashboardLayout from "../DashboardLayout";
import { SESSION_CONFIG } from "../../lib/sessionConfig";

const { VISIBLE_TIMEOUT_MS } = SESSION_CONFIG;
const WARNING_VISIBLE_MS = VISIBLE_TIMEOUT_MS - SESSION_CONFIG.WARNING_BEFORE_EXPIRY_MS;

/* ----------------------------- location spy ------------------------------ */
let originalLocation;
function installLocationSpy() {
  originalLocation = window.location;
  let href = "https://m-dev-1-galactic.easyfindtech.co.za/dashboard/transactions";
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
}
function restoreLocation() {
  if (originalLocation) {
    delete window.location;
    Object.defineProperty(window, "location", { configurable: true, value: originalLocation });
  }
}

let hiddenValue = false;
function setTabVisible(visible) {
  hiddenValue = !visible;
  Object.defineProperty(document, "hidden", { configurable: true, get: () => hiddenValue });
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    get: () => (hiddenValue ? "hidden" : "visible"),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  window.sessionStorage.clear();
  window.localStorage.clear();
  vi.useFakeTimers();
  setTabVisible(true);
  installLocationSpy();
  useAuthMock.mockReturnValue({ user: { token: "valid-test-token", role: "ADMINISTRATOR" } });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  restoreLocation();
});

describe("DashboardLayout — onTimeout wiring", () => {
  it("renders the warning modal at the warning threshold", () => {
    render(<DashboardLayout />);
    expect(screen.queryByText("Still busy?")).toBeNull();

    act(() => {
      vi.advanceTimersByTime(WARNING_VISIBLE_MS);
    });

    expect(screen.getByText("Still busy?")).toBeInTheDocument();
  });

  it("on expiry calls clearSession() and redirects to /?reason=timeout", async () => {
    render(<DashboardLayout />);

    act(() => {
      vi.advanceTimersByTime(VISIBLE_TIMEOUT_MS);
    });
    await act(async () => {
      await Promise.resolve();
    });

    expect(clearSessionMock).toHaveBeenCalledTimes(1);
    expect(window.location.href).toBe("/?reason=timeout");
  });

  it("does not arm the timer when there is no user (enabled: !!user)", () => {
    useAuthMock.mockReturnValue({ user: null });
    render(<DashboardLayout />);

    act(() => {
      vi.advanceTimersByTime(VISIBLE_TIMEOUT_MS + 5000);
    });

    // No termination side effects when disabled.
    expect(clearSessionMock).not.toHaveBeenCalled();
    expect(window.location.href).toBe("https://m-dev-1-galactic.easyfindtech.co.za/dashboard/transactions");
    expect(screen.queryByText("Still busy?")).toBeNull();
  });
});
