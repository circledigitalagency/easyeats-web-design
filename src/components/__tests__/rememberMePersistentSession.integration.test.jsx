// Integration tests — Remember Me persistent session (end-to-end frontend flows).
//
// Spec: .kiro/specs/remember-me-persistent-session-fix (task 4, integration coverage)
// Design "Integration Tests":
//   - Remember-Me login -> simulate browser restart -> land on Dashboard authenticated (no re-login).
//   - no-Remember-Me login -> restart -> redirected to sign-in.
//
// These drive the REAL AuthProvider, REAL authStorage, and REAL PrivateRoute through a
// MemoryRouter harness. The protected "/dashboard" route and the public "/" (sign-in) route are
// rendered as lightweight stubs so the flow is deterministic and does not pull in the heavy
// DashboardLayout/session-timeout machinery — the behavior under test is the session-restoration
// path (getStoredUser reading the correct backend after a restart), which is the core of the fix.
//
// A "browser restart" is simulated the way the bug-condition property test does it: clear
// sessionStorage (wiped by the browser on full close) while leaving localStorage intact (survives),
// then mount a FRESH AuthProvider so restoration runs from scratch. The api module is mocked to
// capture the /api/auth/login body and return a successful auth response.
//
// Validates: Requirements 2.1, 2.2, 2.4, 3.1

import React from "react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, waitFor, cleanup, act } from "@testing-library/react";
import { MemoryRouter, Routes, Route, Navigate } from "react-router-dom";

const loginRequestBodies = [];

vi.mock("../../lib/api", () => {
  const post = vi.fn(async (url, body) => {
    if (url === "/api/auth/login") {
      loginRequestBodies.push(body);
    }
    return {
      data: {
        success: true,
        token: "fake.jwt.token",
        userId: 99,
        name: "Dash User",
        email: "dash@easyeats.test",
        role: "STOREOWNER",
        firstLogin: false,
        message: "Login successful",
      },
    };
  });
  const api = { post, interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } } };
  return {
    default: api,
    clearSession: vi.fn(() => {
      // Real clearSession wipes BOTH stores (authStorage.clear).
      try {
        window.localStorage.clear();
        window.sessionStorage.clear();
      } catch {
        /* ignore */
      }
    }),
  };
});

import { AuthProvider, useAuth } from "../context/AuthContext";
import PrivateRoute from "../routes/PrivateRoute";
import { authStorage } from "../../lib/authStorage";

// Lightweight route stubs.
const DashboardStub = () => <div data-testid="dashboard">Dashboard — authenticated</div>;
const SignInStub = () => <div data-testid="signin">Sign In</div>;

// A control exposing login() so a test can perform a real login through AuthContext.
let loginFn = null;
const LoginControl = () => {
  const { login } = useAuth();
  loginFn = login;
  return null;
};

// Render the app harness at the given initial route with a FRESH AuthProvider instance.
function renderApp(initialPath) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <AuthProvider>
        <LoginControl />
        <Routes>
          <Route path="/" element={<SignInStub />} />
          <Route
            path="/dashboard/*"
            element={
              <PrivateRoute>
                <DashboardStub />
              </PrivateRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );
}

// Simulate a full browser close/reopen: sessionStorage is wiped; localStorage persists.
function simulateBrowserRestart(mountedUtils) {
  mountedUtils.unmount();
  window.sessionStorage.clear();
}

beforeEach(() => {
  loginRequestBodies.length = 0;
  window.localStorage.clear();
  window.sessionStorage.clear();
  loginFn = null;
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  // Reset module-level persistence so one test's remembered mode cannot leak into the next.
  authStorage.setPersistent(false);
});

describe("Integration: Remember Me persistent session", () => {
  // Validates: Requirements 2.1, 2.2, 2.4
  it("Remember-Me login survives a browser restart and lands on the Dashboard without re-login", async () => {
    // --- Session 1: sign in WITH Remember Me on the sign-in route. ---
    const session1 = renderApp("/");
    await waitFor(() => expect(loginFn).toBeTruthy());

    await act(async () => {
      await loginFn("dash@easyeats.test", "Sup3r$ecretPass!", true);
    });

    // The flag reached the auth service, and the session persisted to localStorage.
    expect(loginRequestBodies.at(-1)).toMatchObject({ rememberMe: true });
    expect(window.localStorage.getItem("token")).toBe("fake.jwt.token");

    // --- Simulate a full browser restart. ---
    simulateBrowserRestart(session1);

    // --- Session 2: fresh app load, navigate directly to a protected route. ---
    renderApp("/dashboard/transactions");

    // The session is restored from localStorage; PrivateRoute grants access to the Dashboard.
    await waitFor(() => expect(screen.getByTestId("dashboard")).toBeInTheDocument());
    expect(screen.queryByTestId("signin")).toBeNull();
  });

  // Validates: Requirements 3.1
  it("no-Remember-Me login does NOT survive a restart and is redirected to sign-in", async () => {
    // --- Session 1: sign in WITHOUT Remember Me. ---
    const session1 = renderApp("/");
    await waitFor(() => expect(loginFn).toBeTruthy());

    await act(async () => {
      await loginFn("dash@easyeats.test", "Sup3r$ecretPass!", false);
    });

    // The non-remembered session lives only in sessionStorage.
    expect(loginRequestBodies.at(-1)).toMatchObject({ rememberMe: false });
    expect(window.sessionStorage.getItem("token")).toBe("fake.jwt.token");
    expect(window.localStorage.getItem("token")).toBeNull();

    // --- Simulate a full browser restart (sessionStorage wiped). ---
    simulateBrowserRestart(session1);

    // --- Session 2: fresh app load at a protected route. ---
    renderApp("/dashboard/transactions");

    // No session survived; PrivateRoute redirects to the sign-in route.
    await waitFor(() => expect(screen.getByTestId("signin")).toBeInTheDocument());
    expect(screen.queryByTestId("dashboard")).toBeNull();
  });
});
