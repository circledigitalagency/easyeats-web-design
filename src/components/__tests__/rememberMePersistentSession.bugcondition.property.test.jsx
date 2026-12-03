// EXPLORATORY BUG-CONDITION tests for the Remember Me persistent-session defect — frontend axes.
// Spec: .kiro/specs/remember-me-persistent-session-fix (task 1)
// bugfix.md clauses 1.1 / 1.2 / 2.1 / 2.2; design.md Property 1.
//
// Bug condition (isBugCondition): rememberMe = true AND authSucceeded = true AND
// browserRestarted = true AND tokenExpired = false AND tokenRevoked = false. These tests scope the
// property to that deterministic condition and encode the FR-621 expected behavior
// (sessionRestored = true, requiresReLogin = false, tokenMaxLifetimeDays <= 30).
//
// Two frontend facets of the bug are exercised:
//   1. Flag forwarding: render Login.jsx, tick Remember Me, submit, assert the /api/auth/login
//      request body contains rememberMe: true. UNFIXED: Login.jsx calls login(identifier, password)
//      and AuthContext.login posts only { identifier, password } — the key is dropped.
//   2. Persistence across restart: after a remembered login, clear sessionStorage (simulating a
//      full browser close) but NOT localStorage, re-initialize AuthProvider, and assert the session
//      is restored. UNFIXED: authStorage writes to sessionStorage only, so restoration returns null.
//
// EXPECTED OUTCOME ON UNFIXED CODE: these tests FAIL. The failures are the expected, correct
// outcome — they prove the bug exists. DO NOT fix the code or the tests here.
//
// Validates: Requirements 2.1, 2.2

import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import fc from "fast-check";

// Capture every /api/auth/login request body the app sends.
const loginRequestBodies = [];

// Mock the api module so we can observe the POST body and return a successful auth response.
vi.mock("../../lib/api", () => {
  const post = vi.fn(async (url, body) => {
    if (url === "/api/auth/login") {
      loginRequestBodies.push(body);
    }
    return {
      data: {
        success: true,
        token: "fake.jwt.token",
        userId: 42,
        name: "Remembered User",
        email: "remembered@easyeats.test",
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
      // Mirror real clearSession wiping auth keys (current impl clears sessionStorage only).
      try {
        window.sessionStorage.clear();
      } catch {
        /* ignore */
      }
    }),
  };
});

// Import AFTER the mock is registered so the components bind to the mocked api.
import Login from "../pages/Login";
import { AuthProvider, useAuth } from "../context/AuthContext";

const renderLogin = () =>
  render(
    <MemoryRouter>
      <AuthProvider>
        <Login />
      </AuthProvider>
    </MemoryRouter>
  );

beforeEach(() => {
  loginRequestBodies.length = 0;
  window.localStorage.clear();
  window.sessionStorage.clear();
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("Remember Me bug condition (frontend) — FR-621 / Property 1", () => {
  // Facet 1: flag forwarding. Scoped to isBugCondition(X) = true (rememberMe ticked, auth succeeds).
  // Validates: Requirements 2.1
  it("Property 1 (flag forwarding): ticking Remember Me forwards rememberMe:true to /api/auth/login", async () => {
    renderLogin();

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "remembered@easyeats.test" },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: "Sup3r$ecretPass!" },
    });

    // Tick Remember Me.
    fireEvent.click(screen.getByRole("checkbox"));

    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => expect(loginRequestBodies.length).toBeGreaterThan(0));

    const body = loginRequestBodies[loginRequestBodies.length - 1];
    // FR-621 (2.1): the Remember Me selection must reach the auth service.
    // UNFIXED: body is { identifier, password } with no rememberMe key -> FAIL.
    expect(body).toHaveProperty("rememberMe", true);
  });

  // Facet 1 via scoped PBT: the bug is deterministic, so every bug-condition scenario (varying only
  // credential values) must forward rememberMe:true. Validates: Requirements 2.1
  it("Property 1 (flag forwarding, scoped PBT): all remembered logins forward rememberMe:true", async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.emailAddress(),
        fc.string({ minLength: 12, maxLength: 24 }).filter((s) => s.trim().length >= 12),
        async (email, password) => {
          loginRequestBodies.length = 0;
          window.localStorage.clear();
          window.sessionStorage.clear();

          const { unmount } = renderLogin();

          fireEvent.change(screen.getByLabelText(/email address/i), {
            target: { value: email },
          });
          fireEvent.change(screen.getByLabelText(/^password$/i), {
            target: { value: password },
          });
          fireEvent.click(screen.getByRole("checkbox")); // Remember Me = true
          fireEvent.click(screen.getByRole("button", { name: /sign in/i }));

          await waitFor(() => expect(loginRequestBodies.length).toBeGreaterThan(0));

          const body = loginRequestBodies[loginRequestBodies.length - 1];
          unmount();

          // isBugCondition(X) = true for every generated scenario; expected rememberMe forwarded.
          expect(body).toHaveProperty("rememberMe", true);
        }
      ),
      { numRuns: 15 }
    );
  });

  // Facet 2: persistence across a simulated browser restart. Validates: Requirements 2.2, 2.4
  it("Property 1 (persistence across restart): a remembered session survives a browser restart", async () => {
    // Harness that exposes login() and the restored user from a FRESH AuthProvider.
    const restored = { user: undefined };

    const LoginHarness = () => {
      const { login } = useAuth();
      return (
        <button
          onClick={() => login("remembered@easyeats.test", "Sup3r$ecretPass!", true)}
        >
          do-login
        </button>
      );
    };

    const Probe = () => {
      const { user } = useAuth();
      restored.user = user;
      return <div data-testid="probe">{user ? user.email : "no-user"}</div>;
    };

    // --- Session 1: log in with Remember Me ---
    const session1 = render(
      <MemoryRouter>
        <AuthProvider>
          <LoginHarness />
        </AuthProvider>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole("button", { name: /do-login/i }));

    await waitFor(() => expect(loginRequestBodies.length).toBeGreaterThan(0));

    // Simulate a FULL browser close/reopen: sessionStorage is wiped, localStorage persists.
    window.sessionStorage.clear();
    session1.unmount();

    // --- Session 2: fresh app load (new AuthProvider) after the restart ---
    render(
      <MemoryRouter>
        <AuthProvider>
          <Probe />
        </AuthProvider>
      </MemoryRouter>
    );

    // FR-621 (2.2/2.4): the authenticated session must be restored without re-login.
    // UNFIXED: state lived only in sessionStorage (now cleared) -> restored user is null -> FAIL.
    await waitFor(() => {
      expect(restored.user).toBeTruthy();
    });
    expect(restored.user?.email).toBe("remembered@easyeats.test");
  });
});
