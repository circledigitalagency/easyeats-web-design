// Bug condition exploration property test for the manager-activation-expiry
// notification bugfix.
//
// Feature (bugfix): manager-activation-expiry-notification
//
// Property 1: Bug Condition - Proactive Expiry Alert And Resend Call-To-Action
//
// This test encodes the EXPECTED (post-fix) behavior and is intended to FAIL on
// the UNFIXED code. A Franchise Owner viewing the User Management page with one
// or more Store Managers whose derived `activationState === "ACTIVATION_EXPIRED"`
// (isBugCondition holds) SHALL see a prominent, page-level proactive alert on
// load — independent of inspecting each per-row entry — that tells them an
// activation link has expired and SHALL present a resend / "generate new
// activation link" call-to-action.
//
// On the unfixed code there is no such aggregate/page-level alert (the expired
// state is only surfaced per-row), so the assertions below are expected to fail.
// This confirms the root-cause hypothesis: expired data reaches the page but no
// proactive alert is rendered.
//
// Validates: Requirements 2.1, 2.2, 2.3, 2.4
import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from "vitest";
import {
  render,
  screen,
  within,
  waitFor,
  cleanup,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import "@testing-library/jest-dom";
import fc from "fast-check";

/* ----------------------------- Mocks ----------------------------- */

// Mock the shared axios client so UsersPage loads a generated users fixture.
vi.mock("../../../lib/api", () => {
  const api = {
    get: vi.fn(),
    put: vi.fn(),
    post: vi.fn(),
  };
  return { default: api };
});

import api from "../../../lib/api";
import { authStorage } from "../../../lib/authStorage";
import UsersPage from "../UsersPage";

const API_USERS = "/api/users";
const API_FRANCHISES = "/api/franchises";

/* --------------------------- Fixture helpers --------------------------- */

// Render UsersPage as a Franchise Owner (STOREOWNER). The component reads the
// current role from authStorage ("role" in sessionStorage).
const asFranchiseOwner = () => {
  authStorage.set("role", "STOREOWNER");
  authStorage.set("token", "owner-token");
  authStorage.set("userId", "1");
};

// Route api.get by URL: owners load both users and franchises on mount.
const mockApiGet = (users) => {
  api.get.mockImplementation((url) => {
    if (url === API_USERS) return Promise.resolve({ data: users });
    if (url === API_FRANCHISES) return Promise.resolve({ data: [] });
    return Promise.resolve({ data: [] });
  });
};

const renderOwnerPortal = (users) => {
  asFranchiseOwner();
  mockApiGet(users);
  return render(
    <MemoryRouter>
      <UsersPage />
    </MemoryRouter>
  );
};

let managerIdSeq = 0;
const nextId = () => {
  managerIdSeq += 1;
  return managerIdSeq;
};

// A STOREMANAGER whose derived activationState === "ACTIVATION_EXPIRED".
// This is exactly the bug condition from the design:
//   role=STOREMANAGER, active=false, status=PENDING, latest activation token
//   unused and past expiry -> backend returns activationState ACTIVATION_EXPIRED.
const expiredManager = (overrides = {}) => ({
  id: nextId(),
  name: "Expired",
  surname: "Manager",
  email: `expired${managerIdSeq}@example.com`,
  role: "STOREMANAGER",
  active: false,
  status: "PENDING",
  activationState: "ACTIVATION_EXPIRED",
  ...overrides,
});

const activeManager = (overrides = {}) => ({
  id: nextId(),
  name: "Active",
  surname: "Manager",
  email: `active${managerIdSeq}@example.com`,
  role: "STOREMANAGER",
  active: true,
  status: "ACTIVE",
  activationState: "ACTIVE",
  ...overrides,
});

const validPendingManager = (overrides = {}) => ({
  id: nextId(),
  name: "Pending",
  surname: "Manager",
  email: `pending${managerIdSeq}@example.com`,
  role: "STOREMANAGER",
  active: false,
  status: "PENDING",
  activationState: "PENDING",
  ...overrides,
});

/* --------------------------- Query helpers --------------------------- */

// Locate the proactive, page-level expiry alert. The fix is expected to render
// a dedicated banner (ideally with data-testid="manager-activation-expiry-alert").
// We fall back to role=alert / text matching so the test is robust to the exact
// implementation, while still failing on unfixed code where none of these exist.
const findProactiveExpiryAlert = (container) => {
  const scope = container ? within(container) : screen;

  const byTestId = scope.queryByTestId("manager-activation-expiry-alert");
  if (byTestId) return byTestId;

  // Any role="alert" region that mentions an expired activation link.
  const alerts = scope.queryAllByRole("alert");
  const match = alerts.find((el) =>
    /activation link.*expired|expired.*activation/i.test(el.textContent || "")
  );
  return match || null;
};

/* ------------------------------- Tests ------------------------------- */

describe("UsersPage — proactive manager activation expiry alert (bug condition)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    managerIdSeq = 0;
    authStorage.clear();
  });

  afterEach(() => {
    cleanup();
    authStorage.clear();
  });

  // Property 1 (scoped PBT): for ANY owner fixture containing >= 1 expired
  // manager (optionally mixed with non-expired managers), a proactive
  // page-level alert must be rendered on load.
  // Validates: Requirements 2.1, 2.2
  it("Property 1: renders a proactive page-level expiry alert whenever >=1 manager is ACTIVATION_EXPIRED", async () => {
    await fc.assert(
      fc.asyncProperty(
        // 1..3 expired managers (bug condition holds for each)
        fc.integer({ min: 1, max: 3 }),
        // optional non-expired managers mixed in
        fc.array(
          fc.constantFrom("ACTIVE", "PENDING"),
          { minLength: 0, maxLength: 3 }
        ),
        async (expiredCount, extras) => {
          managerIdSeq = 0;
          const users = [];
          for (let i = 0; i < expiredCount; i += 1) users.push(expiredManager());
          for (const kind of extras) {
            users.push(kind === "ACTIVE" ? activeManager() : validPendingManager());
          }

          const { container } = renderOwnerPortal(users);

          // Users have loaded (table shows the expired manager's email).
          await waitFor(() =>
            expect(api.get).toHaveBeenCalledWith(API_USERS)
          );
          const firstExpiredEmail = users[0].email;
          await waitFor(() =>
            expect(
              within(container).getAllByText(firstExpiredEmail).length
            ).toBeGreaterThan(0)
          );

          // The proactive, page-level alert must be present on load.
          const alert = findProactiveExpiryAlert(container);
          expect(alert).not.toBeNull();

          cleanup();
        }
      ),
      { numRuns: 25 }
    );
  });

  // Single expired manager — a top-level expiry alert is rendered.
  // Validates: Requirements 2.1, 2.2
  it("single expired manager: renders a top-of-page proactive expiry alert", async () => {
    const mgr = expiredManager();
    const { container } = renderOwnerPortal([mgr]);

    await waitFor(() =>
      expect(within(container).getAllByText(mgr.email).length).toBeGreaterThan(0)
    );

    const alert = findProactiveExpiryAlert(container);
    expect(alert).not.toBeNull();
  });

  // Multiple expired managers — the alert reflects the count.
  // Validates: Requirements 2.1, 2.2
  it("multiple expired managers: alert reflects the count of expired managers", async () => {
    const m1 = expiredManager();
    const m2 = expiredManager();
    const { container } = renderOwnerPortal([m1, m2]);

    await waitFor(() =>
      expect(within(container).getAllByText(m1.email).length).toBeGreaterThan(0)
    );

    const alert = findProactiveExpiryAlert(container);
    expect(alert).not.toBeNull();
    // The alert should communicate that TWO managers are affected.
    expect(alert.textContent).toMatch(/\b2\b/);
  });

  // The alert must expose a resend / "generate new activation link" action.
  // Validates: Requirements 2.3, 2.4
  it("alert exposes a resend / generate-new-activation-link call-to-action", async () => {
    const mgr = expiredManager();
    const { container } = renderOwnerPortal([mgr]);

    await waitFor(() =>
      expect(within(container).getAllByText(mgr.email).length).toBeGreaterThan(0)
    );

    const alert = findProactiveExpiryAlert(container);
    expect(alert).not.toBeNull();

    const cta = within(alert).queryByRole("button", {
      name: /resend|generate new activation link|activation email/i,
    });
    expect(cta).not.toBeNull();
  });

  // Mixed list: expired + ACTIVE + still-valid PENDING. The alert is shown and
  // references only the one expired manager.
  // Validates: Requirements 2.1, 2.2
  it("mixed list: alert is shown and references only the expired manager", async () => {
    const expired = expiredManager({ name: "Zola", surname: "Expired" });
    const { container } = renderOwnerPortal([expired, activeManager(), validPendingManager()]);

    await waitFor(() =>
      expect(within(container).getAllByText(expired.email).length).toBeGreaterThan(0)
    );

    const alert = findProactiveExpiryAlert(container);
    expect(alert).not.toBeNull();
    // Exactly one manager is expired — the alert should reflect a single affected manager.
    expect(alert.textContent).toMatch(/\b1\b/);
  });
});
