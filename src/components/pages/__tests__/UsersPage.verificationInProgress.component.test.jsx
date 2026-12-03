// Regression component tests for the owner User Management list, Task 5 of the
// store-manager-verification-in-progress-status bugfix spec.
//
// These tests pin the UNCHANGED frontend behaviour that the backend fix relies
// on (the frontend already supports VERIFICATION_IN_PROGRESS; no production
// change was required for this task):
//
//   - A manager in VERIFICATION_IN_PROGRESS renders the "Verification In
//     Progress" badge (Req 2.2) and the "Resend Activation Link" action is
//     HIDDEN for that row, because an activation session is already underway
//     (Req 2.5).
//   - A PENDING manager and an ACTIVATION_EXPIRED manager CONTINUE to show the
//     "Resend Activation Link" action (Req 3.5).
//
// The list is driven through the real <UsersPage/> rendered as a Store Owner.
// `api` and `authStorage` are mocked so the component mounts without a backend:
// api.get("/api/users") returns the seeded managers, api.get("/api/franchises")
// returns an empty list, and authStorage reports a STOREOWNER role.

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, within, waitFor } from "@testing-library/react";

// Mock the axios-like default export used by UsersPage. Only `get` is exercised
// on mount; the other verbs are stubbed so nothing touches a real network.
vi.mock("../../../lib/api", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

// Mock auth storage so the component treats the viewer as a Franchise Owner.
vi.mock("../../../lib/authStorage", () => ({
  authStorage: {
    get: vi.fn((key) => {
      if (key === "role") return "STOREOWNER";
      if (key === "userId") return "1";
      return null;
    }),
    set: vi.fn(),
    remove: vi.fn(),
    clear: vi.fn(),
  },
}));

import api from "../../../lib/api";
import UsersPage from "../UsersPage";

// Each manager uses the backend-derived `activationState` indicator that drives
// getUserStatus() for store managers (PENDING / VERIFICATION_IN_PROGRESS /
// ACTIVATION_EXPIRED / ACTIVE).
const MANAGERS = [
  {
    id: 101,
    name: "Penny",
    surname: "Pending",
    email: "penny.pending@example.com",
    role: "STOREMANAGER",
    status: "PENDING",
    activationState: "PENDING",
  },
  {
    id: 102,
    name: "Vera",
    surname: "Verifying",
    email: "vera.verifying@example.com",
    role: "STOREMANAGER",
    status: "VERIFICATION_IN_PROGRESS",
    activationState: "VERIFICATION_IN_PROGRESS",
  },
  {
    id: 103,
    name: "Ella",
    surname: "Expired",
    email: "ella.expired@example.com",
    role: "STOREMANAGER",
    status: "PENDING",
    activationState: "ACTIVATION_EXPIRED",
  },
  {
    id: 104,
    name: "Alan",
    surname: "Active",
    email: "alan.active@example.com",
    role: "STOREMANAGER",
    status: "ACTIVE",
    activationState: "ACTIVE",
  },
];

// Resolve the correct dataset per endpoint so the component mounts cleanly.
const mockApiGet = (managers = MANAGERS) => {
  api.get.mockImplementation((url) => {
    if (url === "/api/users") return Promise.resolve({ data: managers });
    if (url === "/api/franchises") return Promise.resolve({ data: [] });
    return Promise.resolve({ data: [] });
  });
};

// Finds the desktop table row for a manager by their email cell, then returns
// that <tr> so badge/action assertions are scoped to a single manager.
const rowFor = (email) => {
  const emailCell = screen.getAllByText(email)[0];
  // table row (<tr>) is the nearest ancestor row.
  return emailCell.closest("tr");
};

describe("UsersPage — VERIFICATION_IN_PROGRESS badge + Resend visibility (regression)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockApiGet();
  });

  it("renders the 'Verification In Progress' badge for a VERIFICATION_IN_PROGRESS manager (Req 2.2)", async () => {
    render(<UsersPage />);

    await waitFor(() =>
      expect(screen.getAllByText("vera.verifying@example.com").length).toBeGreaterThan(0)
    );

    const row = within(rowFor("vera.verifying@example.com"));
    expect(row.getByText("Verification In Progress")).toBeInTheDocument();
  });

  it("HIDES 'Resend Activation Link' for a VERIFICATION_IN_PROGRESS manager (Req 2.5)", async () => {
    render(<UsersPage />);

    await waitFor(() =>
      expect(screen.getAllByText("vera.verifying@example.com").length).toBeGreaterThan(0)
    );

    const row = within(rowFor("vera.verifying@example.com"));
    expect(row.queryByText("Resend Activation Link")).not.toBeInTheDocument();
  });

  it("SHOWS 'Resend Activation Link' for a PENDING manager (Req 3.5)", async () => {
    render(<UsersPage />);

    await waitFor(() =>
      expect(screen.getAllByText("penny.pending@example.com").length).toBeGreaterThan(0)
    );

    const row = within(rowFor("penny.pending@example.com"));
    expect(row.getByText("Pending")).toBeInTheDocument();
    expect(row.getByText("Resend Activation Link")).toBeInTheDocument();
  });

  it("SHOWS 'Resend Activation Link' for an ACTIVATION_EXPIRED manager (Req 3.5)", async () => {
    render(<UsersPage />);

    await waitFor(() =>
      expect(screen.getAllByText("ella.expired@example.com").length).toBeGreaterThan(0)
    );

    const row = within(rowFor("ella.expired@example.com"));
    expect(row.getByText("Activation Expired")).toBeInTheDocument();
    expect(row.getByText("Resend Activation Link")).toBeInTheDocument();
  });

  it("does NOT offer 'Resend Activation Link' for an ACTIVE manager (baseline)", async () => {
    render(<UsersPage />);

    await waitFor(() =>
      expect(screen.getAllByText("alan.active@example.com").length).toBeGreaterThan(0)
    );

    const row = within(rowFor("alan.active@example.com"));
    expect(row.getByText("Active")).toBeInTheDocument();
    expect(row.queryByText("Resend Activation Link")).not.toBeInTheDocument();
  });
});
