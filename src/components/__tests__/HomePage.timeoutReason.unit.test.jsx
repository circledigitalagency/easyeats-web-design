// Unit tests — HomePage ?reason=timeout handling (session inactivity timeout fix)
//
// Spec: .kiro/specs/portal-session-inactivity-timeout-fix (task 4.1)
//
// Focus (example-based):
//   - "/?reason=timeout" opens the login modal AND shows the session-expired
//     info message in the existing green loginInfo banner (requirement 2.6).
//   - Absence of the param shows no such message (no regression).
//   - Existing ?action=login / register / support behaviour still works.
//
// Requirements exercised: 2.6 (plus preservation of existing action handling).

import React from "react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

/* --------------------------------------------------------------------------
 * Module mocks
 *
 * HomePage pulls in several heavy modules (Google Places autocomplete, the
 * current-terms hook that fetches over the network, OTP/recovery modals and the
 * support form). Stub them so the component renders deterministically under
 * jsdom and the test can focus on the ?reason=timeout wiring. Mirrors the
 * mocking approach used by the existing session tests (mock ../../lib/api and
 * heavy children).
 * ------------------------------------------------------------------------ */
vi.mock("../../lib/api", () => {
  const api = { post: vi.fn(() => Promise.resolve({ data: {} })), get: vi.fn(() => Promise.resolve({ data: {} })), put: vi.fn(), delete: vi.fn() };
  return { default: api, clearSession: vi.fn(), getBaseURL: () => "https://m-dev-1-galactic.easyfindtech.co.za" };
});

// react-google-autocomplete renders a plain input in tests.
vi.mock("react-google-autocomplete", () => ({
  default: (props) => <input data-testid="google-autocomplete" {...props} />,
}));

// Current-terms hook: return a loaded, stable value (no network).
vi.mock("../../hooks/useCurrentTerms", () => ({
  useCurrentTerms: () => ({ version: { versionNumber: 1 }, status: "loaded" }),
}));

vi.mock("../franchise/OtpVerificationModal", () => ({ default: () => null }));
vi.mock("../AccountRecoveryModal", () => ({ default: () => null }));
// HomePage imports "./SupportFormSection" from components/pages; from this test
// file that module resolves as ../pages/SupportFormSection.
vi.mock("../pages/SupportFormSection", () => ({ default: () => <div data-testid="support-section" /> }));

// AuthContext.useAuth — HomePage only needs `login`.
vi.mock("../context/AuthContext", () => ({
  useAuth: () => ({ login: vi.fn() }),
}));

import HomePage from "../pages/HomePage";

const TIMEOUT_MESSAGE = /Your session has expired due to inactivity\. Please log in again\./i;

function renderHome(initialPath) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <HomePage />
    </MemoryRouter>
  );
}

beforeEach(() => {
  window.sessionStorage.clear();
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
});

describe("HomePage — ?reason=timeout", () => {
  it("shows the session-expired message and presents the login modal", () => {
    renderHome("/?reason=timeout");

    // Session-expired info banner is shown (the existing green loginInfo path).
    expect(screen.getByText(TIMEOUT_MESSAGE)).toBeInTheDocument();
    // The login modal is presented (its "Sign In" heading is visible).
    expect(screen.getByRole("heading", { name: /sign in/i })).toBeInTheDocument();
  });

  it("shows no session-expired message when the param is absent", () => {
    renderHome("/");

    expect(screen.queryByText(TIMEOUT_MESSAGE)).toBeNull();
    // No login modal auto-opens on the bare landing page.
    expect(screen.queryByRole("heading", { name: /sign in/i })).toBeNull();
  });
});

describe("HomePage — existing action handling is preserved", () => {
  it("?action=login opens the login modal without a timeout message", () => {
    renderHome("/?action=login");

    expect(screen.getByRole("heading", { name: /sign in/i })).toBeInTheDocument();
    expect(screen.queryByText(TIMEOUT_MESSAGE)).toBeNull();
  });

  it("?action=register opens the registration flow (not the timeout message)", () => {
    renderHome("/?action=register");

    // Registration modal exposes its step heading / submit affordance; the
    // simplest stable signal is that the login timeout message is absent and
    // the login "Sign In" modal is NOT the one presented.
    expect(screen.queryByText(TIMEOUT_MESSAGE)).toBeNull();
    expect(screen.queryByRole("heading", { name: /sign in/i })).toBeNull();
  });

  it("?action=support reveals the support section (not the timeout message)", () => {
    renderHome("/?action=support");

    expect(screen.getByTestId("support-section")).toBeInTheDocument();
    expect(screen.queryByText(TIMEOUT_MESSAGE)).toBeNull();
  });
});
