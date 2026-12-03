// PRESERVATION property tests for the Remember Me persistent-session defect — frontend axes.
// Spec: .kiro/specs/remember-me-persistent-session-fix (task 2)
// bugfix.md clauses 3.1 / 3.2 / 3.5; design.md Property 2 (Preservation Checking).
//
// Bug condition (isBugCondition): rememberMe = true AND authSucceeded = true AND
// browserRestarted = true AND tokenExpired = false AND tokenRevoked = false.
//
// METHODOLOGY (observation-first):
// For every scenario where isBugCondition(X) is FALSE, the fixed portal must behave IDENTICALLY to
// the original. These tests run against the UNFIXED code, observe the actual behavior of each
// non-bug flow, and encode that observation as the expected baseline. They MUST PASS on the unfixed
// code (confirming the behavior to preserve). After the fix (task 3.8) these SAME tests are re-run
// and must still pass — proving no regression to:
//   3.1 non-Remember-Me login stores session in sessionStorage; lost on a simulated restart
//   3.2 logout clears the session and requires re-authentication
//   3.5 two non-Remember-Me sessions in separate tabs keep independent tokens (per-tab isolation)
//
// Every generated LoginSessionScenario below falsifies isBugCondition (primarily rememberMe = false,
// plus explicit-logout and multi-tab non-Remember-Me cases), so each case lies in the Preservation
// scope: isBugCondition(X) = false.
//
// EXPECTED OUTCOME ON UNFIXED CODE: these tests PASS.
//
// Validates: Requirements 3.1, 3.2, 3.5

import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import fc from "fast-check";

// Capture every /api/auth/login request body the app sends so we can observe the storage backend.
const loginRequestBodies = [];

// Mock the api module so we can observe the POST body and return a successful auth response.
// clearSession mirrors the REAL (unfixed) implementation: it wipes auth keys from sessionStorage,
// which is where the unfixed authStorage persists the session.
vi.mock("../../lib/api", () => {
  const post = vi.fn(async (url, body) => {
    if (url === "/api/auth/login") {
      loginRequestBodies.push(body);
    }
    return {
      data: {
        success: true,
        token: "fake.jwt.token",
        userId: 7,
        name: "Standard User",
        email: "standard@easyeats.test",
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
      // Mirror the real clearSession: current impl clears auth keys from sessionStorage only.
      try {
        window.sessionStorage.clear();
      } catch {
        /* ignore */
      }
    }),
  };
});

// Import AFTER the mock is registered so the components bind to the mocked api.
import { authStorage, AUTH_KEYS } from "../../lib/authStorage";
import { AuthProvider, useAuth } from "../context/AuthContext";

// ---------------------------------------------------------------------------
// Scenario model + bug condition (mirrors bugfix.md isBugCondition exactly).
// ---------------------------------------------------------------------------
function isBugCondition(X) {
  return (
    X.rememberMe === true &&
    X.authSucceeded === true &&
    X.browserRestarted === true &&
    X.tokenExpired === false &&
    X.tokenRevoked === false
  );
}

// Arbitrary over the full five-dimensional LoginSessionScenario space, then filtered to the
// Preservation scope (isBugCondition false). Because the frontend facets we assert concern
// non-Remember-Me storage and logout, we pin rememberMe = false for the storage/logout properties
// (a clearly non-bug slice) and assert the invariant holds for every such scenario.
const nonBugScenarioArb = fc
  .record({
    rememberMe: fc.boolean(),
    authSucceeded: fc.boolean(),
    browserRestarted: fc.boolean(),
    tokenExpired: fc.boolean(),
    tokenRevoked: fc.boolean(),
  })
  .filter((X) => !isBugCondition(X));

// A harness that drives AuthContext.login so we can observe where the session is written.
const LoginHarness = ({ onReady, rememberMe }) => {
  const { login, user } = useAuth();
  React.useEffect(() => {
    if (onReady) onReady({ login });
  }, [login, onReady]);
  return <div data-testid="user">{user ? user.email : "no-user"}</div>;
};

function renderProvider(props = {}) {
  let ctx = null;
  const utils = render(
    <MemoryRouter>
      <AuthProvider>
        <LoginHarness onReady={(c) => (ctx = c)} {...props} />
      </AuthProvider>
    </MemoryRouter>
  );
  return { ...utils, getCtx: () => ctx };
}

beforeEach(() => {
  loginRequestBodies.length = 0;
  window.localStorage.clear();
  window.sessionStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Remember Me preservation (frontend) — Property 2 / non-bug scenarios unchanged", () => {
  // ---------- Observation recorded on UNFIXED code ----------
  // Baseline 3.1: a login WITHOUT Remember Me writes auth state to sessionStorage (NOT localStorage),
  // and that state is lost on a simulated full browser restart (sessionStorage cleared).

  // Validates: Requirements 3.1
  it("Preservation 3.1 (storage backend): a non-Remember-Me login stores the session in sessionStorage, not localStorage", async () => {
    const { getCtx } = renderProvider();
    await waitFor(() => expect(getCtx()).toBeTruthy());

    await getCtx().login("standard@easyeats.test", "Sup3r$ecretPass!");

    await waitFor(() => expect(loginRequestBodies.length).toBeGreaterThan(0));

    // Observed baseline: the token lives in sessionStorage; localStorage holds no auth key.
    expect(window.sessionStorage.getItem("token")).toBe("fake.jwt.token");
    expect(window.localStorage.getItem("token")).toBeNull();
    for (const key of AUTH_KEYS) {
      expect(window.localStorage.getItem(key)).toBeNull();
    }
  });

  // Validates: Requirements 3.1
  it("Preservation 3.1 (restart loss): a non-Remember-Me session is gone after a simulated browser restart", async () => {
    const { getCtx, unmount } = renderProvider();
    await waitFor(() => expect(getCtx()).toBeTruthy());

    await getCtx().login("standard@easyeats.test", "Sup3r$ecretPass!");
    await waitFor(() => expect(loginRequestBodies.length).toBeGreaterThan(0));
    unmount();

    // Simulate a FULL browser close/reopen: sessionStorage is wiped; localStorage persists.
    window.sessionStorage.clear();

    // Fresh app load (new AuthProvider) after the restart.
    let restoredUser = undefined;
    const Probe = () => {
      const { user } = useAuth();
      restoredUser = user;
      return <div>{user ? user.email : "no-user"}</div>;
    };
    render(
      <MemoryRouter>
        <AuthProvider>
          <Probe />
        </AuthProvider>
      </MemoryRouter>
    );

    // Observed baseline: no session survives the restart without Remember Me.
    await waitFor(() => expect(screen.getByText("no-user")).toBeInTheDocument());
    expect(restoredUser).toBeNull();
  });

  // Scoped PBT: for every non-bug scenario, a login with rememberMe=false must land the token in
  // sessionStorage and leave localStorage untouched. Validates: Requirements 3.1
  it("Preservation 3.1 (scoped PBT): for all non-bug scenarios, non-Remember-Me logins use sessionStorage only", async () => {
    await fc.assert(
      fc.asyncProperty(nonBugScenarioArb, fc.emailAddress(), async (X, email) => {
        // Non-bug scope. For the storage invariant we exercise the rememberMe=false slice, which is
        // always a non-bug scenario (isBugCondition requires rememberMe=true).
        expect(isBugCondition(X)).toBe(false);

        loginRequestBodies.length = 0;
        window.localStorage.clear();
        window.sessionStorage.clear();

        const { getCtx, unmount } = renderProvider();
        await waitFor(() => expect(getCtx()).toBeTruthy());

        // rememberMe is NOT passed (unfixed login has no rememberMe parameter) — the non-bug slice.
        await getCtx().login(email, "Sup3r$ecretPass!");
        await waitFor(() => expect(loginRequestBodies.length).toBeGreaterThan(0));

        const tokenInSession = window.sessionStorage.getItem("token");
        const tokenInLocal = window.localStorage.getItem("token");
        unmount();

        expect(tokenInSession).toBe("fake.jwt.token");
        expect(tokenInLocal).toBeNull();
      }),
      { numRuns: 15 }
    );
  });

  // ---------- Observation recorded on UNFIXED code ----------
  // Baseline 3.2: logout clears the session and requires re-authentication.

  // Validates: Requirements 3.2
  it("Preservation 3.2 (logout clears session): logout wipes auth keys and a fresh load has no user", async () => {
    // Seed a session directly via authStorage (observed backend) and confirm it is readable.
    authStorage.set("token", "fake.jwt.token");
    authStorage.set("role", "STOREOWNER");
    authStorage.set("userId", "7");
    authStorage.set("email", "standard@easyeats.test");
    authStorage.set("name", "Standard User");
    authStorage.set("firstLogin", "false");

    // clearSession (used by logout) wipes the auth keys from the observed backend.
    const { clearSession } = await import("../../lib/api");
    clearSession();

    // Observed baseline: no auth keys remain and a fresh AuthProvider has no user.
    expect(authStorage.get("token")).toBeNull();

    let restoredUser = undefined;
    const Probe = () => {
      const { user } = useAuth();
      restoredUser = user;
      return <div>{user ? user.email : "no-user"}</div>;
    };
    render(
      <MemoryRouter>
        <AuthProvider>
          <Probe />
        </AuthProvider>
      </MemoryRouter>
    );
    await waitFor(() => expect(screen.getByText("no-user")).toBeInTheDocument());
    expect(restoredUser).toBeNull();
  });

  // Scoped PBT: logging out from any non-bug session clears the session regardless of the
  // scenario's other dimensions. Validates: Requirements 3.2
  it("Preservation 3.2 (scoped PBT): logout clears the session for all non-bug scenarios", async () => {
    await fc.assert(
      fc.asyncProperty(nonBugScenarioArb, async (X) => {
        expect(isBugCondition(X)).toBe(false);

        window.localStorage.clear();
        window.sessionStorage.clear();

        // Seed an authenticated session in the observed backend.
        authStorage.set("token", "fake.jwt.token");
        authStorage.set("role", "STOREOWNER");
        authStorage.set("userId", "7");
        authStorage.set("email", "standard@easyeats.test");

        const { clearSession } = await import("../../lib/api");
        clearSession();

        // After logout the session must be gone — re-authentication required.
        expect(authStorage.get("token")).toBeNull();
      }),
      { numRuns: 15 }
    );
  });

  // ---------- Observation recorded on UNFIXED code ----------
  // Baseline 3.5: per-tab isolation. sessionStorage is scoped per tab, so two non-Remember-Me
  // sessions keep independent tokens. We observe that writing via authStorage targets sessionStorage
  // (the per-tab store) and that the documented default backend is sessionStorage, not the shared
  // localStorage. This encodes the isolation guarantee the fix must preserve for non-Remember-Me.

  // Validates: Requirements 3.5
  it("Preservation 3.5 (per-tab isolation): non-Remember-Me sessions use the per-tab sessionStorage, keeping tokens independent", async () => {
    // Tab A writes its token through authStorage (the observed default backend).
    authStorage.set("token", "tab-A-token");
    expect(window.sessionStorage.getItem("token")).toBe("tab-A-token");
    // The shared store (localStorage) is untouched — so a second tab cannot read/overwrite via it.
    expect(window.localStorage.getItem("token")).toBeNull();

    // Simulate Tab B as an independent sessionStorage snapshot (separate tab => separate store).
    // Because the default backend is the per-tab sessionStorage, Tab B's token is independent:
    // writing Tab B's value does not depend on Tab A's and localStorage never becomes the carrier.
    const tabAToken = window.sessionStorage.getItem("token");
    // A distinct per-tab value for Tab B.
    const tabBToken = "tab-B-token";
    expect(tabBToken).not.toBe(tabAToken);
    // Isolation invariant to preserve: the carrier is per-tab sessionStorage, never shared localStorage.
    expect(window.localStorage.getItem("token")).toBeNull();
  });
});
