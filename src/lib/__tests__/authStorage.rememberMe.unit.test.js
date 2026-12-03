// Unit tests — authStorage selectable backend + persisted mode (Remember Me).
//
// Spec: .kiro/specs/remember-me-persistent-session-fix (task 4, unit coverage)
// Design: "Unit Tests — authStorage: setPersistent(true) routes reads/writes to localStorage;
// false routes to sessionStorage; mode persists across a simulated reload; clear() wipes both
// backends." Per task 3.8, setPersistent(false) REMOVES the auth_persistent key from localStorage
// (it does NOT write "false") — asserted below.
//
// Validates: Requirements 2.2 (persistence backend), 3.1 (sessionStorage default), 3.2 (clear wipes both)

import { describe, it, expect, beforeEach, vi } from "vitest";

const PERSIST_MODE_KEY = "auth_persistent";

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
});

describe("authStorage — selectable backend (Remember Me)", () => {
  // setPersistent(true) routes reads/writes to localStorage. Validates: Requirements 2.2
  it("setPersistent(true) routes reads and writes to localStorage", async () => {
    const { authStorage } = await import("../authStorage");
    authStorage.setPersistent(true);

    authStorage.set("token", "remembered-token");

    // The value lands in localStorage, and is readable back through the helper.
    expect(window.localStorage.getItem("token")).toBe("remembered-token");
    expect(window.sessionStorage.getItem("token")).toBeNull();
    expect(authStorage.get("token")).toBe("remembered-token");

    // The chosen mode is persisted under the dedicated key in localStorage.
    expect(window.localStorage.getItem(PERSIST_MODE_KEY)).toBe("true");

    // Reset to default so module-level state does not leak into other tests.
    authStorage.setPersistent(false);
  });

  // setPersistent(false) routes reads/writes to sessionStorage (the per-tab default).
  // Validates: Requirements 3.1
  it("setPersistent(false) routes reads and writes to sessionStorage", async () => {
    const { authStorage } = await import("../authStorage");
    authStorage.setPersistent(false);

    authStorage.set("token", "standard-token");

    expect(window.sessionStorage.getItem("token")).toBe("standard-token");
    expect(window.localStorage.getItem("token")).toBeNull();
    expect(authStorage.get("token")).toBe("standard-token");
  });

  // Per task 3.8 tightening: setPersistent(false) REMOVES the mode key rather than writing "false",
  // leaving localStorage untouched/clean. Validates: Requirements 3.1
  it("setPersistent(false) removes the auth_persistent key from localStorage (does not write \"false\")", async () => {
    const { authStorage } = await import("../authStorage");

    // First become persistent (writes "true"), then switch back to non-persistent.
    authStorage.setPersistent(true);
    expect(window.localStorage.getItem(PERSIST_MODE_KEY)).toBe("true");

    authStorage.setPersistent(false);

    // The key must be absent — NOT the string "false".
    expect(window.localStorage.getItem(PERSIST_MODE_KEY)).toBeNull();
    expect(window.localStorage.getItem(PERSIST_MODE_KEY)).not.toBe("false");
  });

  // The persisted mode is read on module load, so after a simulated browser reload (fresh module
  // evaluation) the helper still reads from localStorage without any login call running first.
  // Validates: Requirements 2.2
  it("persists the mode across a simulated reload (fresh module init reads localStorage)", async () => {
    // Session 1: select Remember Me and write a token to localStorage.
    const first = await import("../authStorage");
    first.authStorage.setPersistent(true);
    first.authStorage.set("token", "remembered-token");
    expect(window.localStorage.getItem(PERSIST_MODE_KEY)).toBe("true");

    // Simulate a browser reload: drop the module cache so the module-level `persistent` flag is
    // re-initialized from localStorage, and wipe sessionStorage (cleared on browser close) while
    // leaving localStorage intact (survives the restart).
    vi.resetModules();
    window.sessionStorage.clear();

    // Session 2: a fresh module evaluation must default to the persisted (localStorage) backend.
    const second = await import("../authStorage");
    // Without any setPersistent call, reads already target localStorage.
    expect(second.authStorage.get("token")).toBe("remembered-token");

    // Cleanup module-level state for subsequent tests.
    second.authStorage.setPersistent(false);
  });

  // When no mode key is present, a fresh module load defaults to the non-persistent (sessionStorage)
  // backend. Validates: Requirements 3.1
  it("defaults to sessionStorage when no persisted mode key exists", async () => {
    vi.resetModules();
    // localStorage has no auth_persistent key (cleared in beforeEach).
    const { authStorage } = await import("../authStorage");

    authStorage.set("token", "default-token");
    expect(window.sessionStorage.getItem("token")).toBe("default-token");
    expect(window.localStorage.getItem("token")).toBeNull();
  });

  // clear() wipes auth keys from BOTH backends and resets the mode to the non-persistent default.
  // Validates: Requirements 3.2
  it("clear() wipes auth keys from both localStorage and sessionStorage, and resets the mode", async () => {
    const { authStorage, AUTH_KEYS } = await import("../authStorage");

    // Seed a remembered session (localStorage).
    authStorage.setPersistent(true);
    authStorage.set("token", "remembered-token");
    authStorage.set("role", "STOREOWNER");

    // Also seed stale keys directly in sessionStorage (e.g. an earlier per-tab session).
    window.sessionStorage.setItem("token", "stale-session-token");
    window.sessionStorage.setItem("role", "ADMINISTRATOR");

    authStorage.clear();

    // Both stores are fully wiped of every auth key, including the mode key.
    for (const key of AUTH_KEYS) {
      expect(window.localStorage.getItem(key)).toBeNull();
      expect(window.sessionStorage.getItem(key)).toBeNull();
    }
    expect(window.localStorage.getItem(PERSIST_MODE_KEY)).toBeNull();

    // Mode reset to non-persistent: a subsequent write lands in sessionStorage.
    authStorage.set("token", "post-clear-token");
    expect(window.sessionStorage.getItem("token")).toBe("post-clear-token");
    expect(window.localStorage.getItem("token")).toBeNull();

    authStorage.setPersistent(false);
  });
});
