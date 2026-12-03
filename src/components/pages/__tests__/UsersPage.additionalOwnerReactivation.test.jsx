import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import "@testing-library/jest-dom";

vi.mock("../../../lib/api", () => ({
  default: {
    get: vi.fn(),
    put: vi.fn(),
    post: vi.fn(),
  },
}));

import api from "../../../lib/api";
import { authStorage } from "../../../lib/authStorage";
import UsersPage from "../UsersPage";

// Primary Owner (the authorised actor in these tests) has id 200.
const PRIMARY_OWNER_ID = 200;

const makeOwner = (status, overrides = {}) => ({
  id: 304,
  name: "Test",
  surname: "Smith",
  email: "additional.owner@example.com",
  role: "STOREOWNER",
  status,
  active: status === "ACTIVE",
  onboardingStatus: "INVITATION_SENT",
  // EES-75: backend-provided canonical franchise Primary Owner relationship.
  franchisePrimaryOwnerId: PRIMARY_OWNER_ID,
  ...overrides,
});

const renderPage = async (owner) => {
  api.get.mockImplementation((url) => {
    if (url === "/api/users") {
      return Promise.resolve({ data: [owner] });
    }
    return Promise.resolve({ data: [] });
  });

  render(
    <MemoryRouter>
      <UsersPage />
    </MemoryRouter>
  );

  await waitFor(() => {
    expect(screen.getAllByText(owner.email).length).toBeGreaterThan(0);
  });
};

// Sign in as the relevant Primary Owner by default.
const signInAsPrimaryOwner = () => {
  authStorage.set("role", "STOREOWNER");
  authStorage.set("userId", String(PRIMARY_OWNER_ID));
  authStorage.set("token", "test-token");
};

describe("EES-75 Additional Owner reactivation", () => {
  beforeEach(() => {
    api.get.mockReset();
    api.put.mockReset();
    api.post.mockReset();
    signInAsPrimaryOwner();
  });

  afterEach(() => {
    cleanup();
    authStorage.clear();
  });

  it("displays Reactivate for an INACTIVE Additional Owner to the relevant Primary Owner", async () => {
    await renderPage(makeOwner("INACTIVE"));

    expect(screen.getByTitle("Reactivate user")).toBeInTheDocument();
  });

  it("does NOT display Reactivate to an Administrator (cannot bypass Primary Owner authorization)", async () => {
    authStorage.set("role", "ADMINISTRATOR");
    authStorage.set("userId", "1");

    await renderPage(makeOwner("INACTIVE"));

    expect(screen.queryByTitle("Reactivate user")).not.toBeInTheDocument();
  });

  it("does NOT display Reactivate to a different (unrelated) Primary Owner", async () => {
    authStorage.set("role", "STOREOWNER");
    authStorage.set("userId", "999");

    await renderPage(makeOwner("INACTIVE"));

    expect(screen.queryByTitle("Reactivate user")).not.toBeInTheDocument();
  });

  it("does NOT display Reactivate to another Additional Owner", async () => {
    // Another Additional Owner in the franchise (not the Primary Owner).
    authStorage.set("role", "STOREOWNER");
    authStorage.set("userId", "305");

    await renderPage(makeOwner("INACTIVE"));

    expect(screen.queryByTitle("Reactivate user")).not.toBeInTheDocument();
  });

  it("does NOT display Reactivate when the franchise has no canonical Primary Owner", async () => {
    await renderPage(makeOwner("INACTIVE", { franchisePrimaryOwnerId: null }));

    expect(screen.queryByTitle("Reactivate user")).not.toBeInTheDocument();
  });

  it("does NOT display Reactivate for the Primary Owner's own account", async () => {
    // Target is the Primary Owner themselves; they must not reactivate via this workflow.
    await renderPage(
      makeOwner("INACTIVE", { id: PRIMARY_OWNER_ID })
    );

    expect(screen.queryByTitle("Reactivate user")).not.toBeInTheDocument();
  });

  it("does not display Reactivate for PENDING Additional Owners", async () => {
    await renderPage(makeOwner("PENDING"));

    expect(screen.queryByTitle("Reactivate user")).not.toBeInTheDocument();
    expect(screen.queryByText("Reactivate")).not.toBeInTheDocument();
  });

  it("keeps INACTIVE status when old onboarding metadata says EXPIRED", async () => {
    await renderPage(makeOwner("INACTIVE", { onboardingStatus: "EXPIRED" }));

    expect(screen.getByTitle("Reactivate user")).toBeInTheDocument();
    expect(screen.queryByTitle("Resend activation link")).not.toBeInTheDocument();
  });

  it("uses Resend Invitation (not Reactivate) for expired invitations", async () => {
    await renderPage(makeOwner("PENDING", { onboardingStatus: "EXPIRED" }));

    expect(screen.queryByTitle("Reactivate user")).not.toBeInTheDocument();
    expect(screen.getByTitle("Resend activation link")).toBeInTheDocument();
  });
});
