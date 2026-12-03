// Unit tests — AuthContext.login Remember Me behavior.
//
// Spec: .kiro/specs/remember-me-persistent-session-fix (task 4, unit coverage)
// Design: "Unit Tests — AuthContext.login: sets persistence before writing keys and includes
// rememberMe in the body."
//
// Focus (example-based, deterministic):
//   - login(..., rememberMe=true) includes rememberMe:true in the /api/auth/login POST body AND
//     lands the session keys in localStorage — which only happens if setPersistent(true) ran
//     BEFORE the authStorage.set(...) writes (ordering guarantee, design step 6).
//   - login(..., rememberMe=false) includes rememberMe:false in the body AND lands the session
//     in sessionStorage (clause 3.1).
//   - login() with no flag defaults to rememberMe:false (sessionStorage).
//
// We mock ../../lib/api to capture the POST body and return a successful auth response, mirroring
// the mocking pattern used by the existing remember-me property tests in this folder.
//
// Validates: Requirements 2.1, 2.2, 3.1

import React from "react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, waitFor, act } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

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
        userId: 42,
        name: "Test User",
        email: "test@easyeats.test",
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
import { AUTH_KEYS } from "../../lib/authStorage";

// Harness exposing the live login() from a real AuthProvider.
function renderWithLogin() {
  let ctx = null;
  const Harness = () => {
    ctx = useAuth();
    return null;
  };
  render(
    <MemoryRouter>
      <AuthProvider>
        <Harness />
      </AuthProvider>
    </MemoryRouter>
  );
  return { getCtx: () => ctx };
}

beforeEach(() => {
  loginRequestBodies.length = 0;
  window.localStorage.clear();
  window.sessionStorage.clear();
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("AuthContext.login — Remember Me", () => {
  // Validates: Requirements 2.1, 2.2
  it("remembered login includes rememberMe:true in the body and writes keys to localStorage", async () => {
    const { getCtx } = renderWithLogin();
    await waitFor(() => expect(getCtx()).toBeTruthy());

    let res;
    await act(async () => {
      res = await getCtx().login("test@easyeats.test", "Sup3r$ecretPass!", true);
    });
    expect(res.success).toBe(true);

    // rememberMe forwarded in the POST body.
    const body = loginRequestBodies.at(-1);
    expect(body).toEqual({
      identifier: "test@easyeats.test",
      password: "Sup3r$ecretPass!",
      rememberMe: true,
    });

    // Persistence was applied BEFORE the writes: the session keys landed in localStorage,
    // not sessionStorage. (If setPersistent ran after the writes, token would be in sessionStorage.)
    expect(window.localStorage.getItem("token")).toBe("fake.jwt.token");
    expect(window.localStorage.getItem("role")).toBe("STOREOWNER");
    expect(window.sessionStorage.getItem("token")).toBeNull();

    // Cleanup module-level persistence state.
    const { authStorage } = await import("../../lib/authStorage");
    authStorage.setPersistent(false);
  });

  // Validates: Requirements 3.1
  it("non-remembered login includes rememberMe:false in the body and writes keys to sessionStorage", async () => {
    const { getCtx } = renderWithLogin();
    await waitFor(() => expect(getCtx()).toBeTruthy());

    await act(async () => {
      await getCtx().login("test@easyeats.test", "Sup3r$ecretPass!", false);
    });

    const body = loginRequestBodies.at(-1);
    expect(body).toEqual({
      identifier: "test@easyeats.test",
      password: "Sup3r$ecretPass!",
      rememberMe: false,
    });

    // Non-remembered session uses the per-tab sessionStorage; localStorage untouched.
    expect(window.sessionStorage.getItem("token")).toBe("fake.jwt.token");
    expect(window.localStorage.getItem("token")).toBeNull();
    for (const key of AUTH_KEYS) {
      expect(window.localStorage.getItem(key)).toBeNull();
    }
  });

  // The default parameter (login called with two args) must be rememberMe:false.
  // Validates: Requirements 3.1
  it("defaults rememberMe to false when the flag is omitted", async () => {
    const { getCtx } = renderWithLogin();
    await waitFor(() => expect(getCtx()).toBeTruthy());

    await act(async () => {
      await getCtx().login("test@easyeats.test", "Sup3r$ecretPass!");
    });

    const body = loginRequestBodies.at(-1);
    expect(body.rememberMe).toBe(false);
    expect(window.sessionStorage.getItem("token")).toBe("fake.jwt.token");
    expect(window.localStorage.getItem("token")).toBeNull();
  });
});
