// Preservation property tests for the manager-activation-expiry notification
// bugfix.
//
// Feature (bugfix): manager-activation-expiry-notification
//
// Property 2: Preservation - Non-Expired And Non-Manager Behavior Unchanged
//
// For any input where the bug condition does NOT hold (ACTIVE,
// VERIFICATION_IN_PROGRESS, still-valid PENDING managers, or any non-manager
// user), the system SHALL produce the same result as before the fix:
//   - NO page-level expiry alert is rendered (incl. the empty case).
//   - The per-row "Activation Expired" badge and per-row "Resend Activation
//     Link" button for PENDING / ACTIVATION_EXPIRED managers render as before.
//   - getUserStatus mapping / status filtering unchanged; activationState stays
//     null for non-managers.
//   - The per-row resend action still routes through handleResendActivation ->
//     POST /api/users/{id}/resend-activation (owner-only auth + 3-per-24h limit
//     are backend-enforced; the frontend still calls the same endpoint).
//
// Core property: the page-level alert appears IFF at least one manager is
// ACTIVATION_EXPIRED; for all-non-bug inputs the rendered output (minus the
// never-shown alert) equals the pre-fix output.
//
// OBSERVATION-FIRST: these assertions encode the behavior observed on the
// UNFIXED portal for non-bug-condition inputs, so they PASS on unfixed code and
// continue to pass after the (presentation-only) fix.
//
// Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7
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
  fireEvent,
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

// Render UsersPage as a Franchise Owner (STOREOWNER). Owner view shows only
// STOREMANAGER rows (visibleUsers === managers).
const asFranchiseOwner = () => {
  authStorage.set("role", "STOREOWNER");
  authStorage.set("token", "owner-token");
  authStorage.set("userId", "1");
};

// Render UsersPage as an Administrator. Admin view shows ALL users
// (visibleUsers === users), so non-manager rows are visible and we can observe
// their preserved (null activationState) behavior.
const asAdministrator = () => {
  authStorage.set("role", "ADMINISTRATOR");
  authStorage.set("token", "admin-token");
  authStorage.set("userId", "1");
};

// Route api.get by URL: owners/admins load both users and franchises on mount.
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

const renderAdminPortal = (users) => {
  asAdministrator();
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

/* --- Fixture factories (shared with the Task 1 exploration test) --- */

// A STOREMANAGER whose derived activationState === "ACTIVATION_EXPIRED".
// Bug condition: role STOREMANAGER, active=false, status PENDING, latest token
// unused and past expiry. Used here ONLY to verify the per-row badge/resend
// button are preserved (clause 3.7) and the IFF edge where >=1 expired present.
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

const verificationManager = (overrides = {}) => ({
  id: nextId(),
  name: "Verifying",
  surname: "Manager",
  email: `verifying${managerIdSeq}@example.com`,
  role: "STOREMANAGER",
  active: false,
  status: "PENDING",
  activationState: "VERIFICATION_IN_PROGRESS",
  ...overrides,
});

// Still-valid PENDING manager: unused token, expiry in the future -> backend
// derives "PENDING" (not expired).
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

// Non-manager users: activationState stays null (clauses 3.4, 3.7).
const adminUser = (overrides = {}) => ({
  id: nextId(),
  name: "Admin",
  surname: "User",
  email: `admin${managerIdSeq}@example.com`,
  role: "ADMINISTRATOR",
  active: true,
  status: "ACTIVE",
  activationState: null,
  ...overrides,
});

const ownerUser = (overrides = {}) => ({
  id: nextId(),
  name: "Owner",
  surname: "User",
  email: `owner${managerIdSeq}@example.com`,
  role: "STOREOWNER",
  active: true,
  status: "ACTIVE",
  activationState: null,
  ...overrides,
});

/* --------------------------- Query helpers --------------------------- */

// Locate the proactive, page-level expiry alert (same locator strategy as the
// Task 1 exploration test). On unfixed code this always returns null.
const findProactiveExpiryAlert = (container) => {
  const scope = container ? within(container) : screen;

  const byTestId = scope.queryByTestId("manager-activation-expiry-alert");
  if (byTestId) return byTestId;

  const alerts = scope.queryAllByRole("alert");
  const match = alerts.find((el) =>
    /activation link.*expired|expired.*activation/i.test(el.textContent || "")
  );
  return match || null;
};

// Count PER-ROW status badges with the given label. The page's status-filter
// <select> also contains an <option>Activation Expired</option> that is always
// present (part of the preserved filter UI, not a row badge), so we must
// exclude <option> elements and only count the rounded-full badge <span>s.
const countRowBadges = (container, label) =>
  within(container)
    .queryAllByText(label)
    .filter((el) => el.tagName !== "OPTION").length;

// Expected per-row badge label for a given non-expired kind, mirroring the
// observed STATUS_BADGE mapping in UsersPage.
const BADGE_LABEL = {
  ACTIVE: "Active",
  VERIFICATION_IN_PROGRESS: "Verification In Progress",
  PENDING: "Pending",
};

const kindFactory = {
  ACTIVE: activeManager,
  VERIFICATION_IN_PROGRESS: verificationManager,
  PENDING: validPendingManager,
};

/* ------------------------------- Tests ------------------------------- */

describe("UsersPage — preservation of non-expired / non-manager behavior", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    managerIdSeq = 0;
    authStorage.clear();
  });

  afterEach(() => {
    cleanup();
    authStorage.clear();
  });

  // Property 2 (preservation core): for ANY owner fixture containing ONLY
  // non-expired managers (ACTIVE / VERIFICATION_IN_PROGRESS / valid PENDING),
  // NO page-level expiry alert is rendered. (clauses 3.1, 3.2, 3.3)
  // Validates: Requirements 3.1, 3.2, 3.3
  it("Property 2: renders NO page-level expiry alert for any all-non-expired owner fixture", async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(
          fc.constantFrom("ACTIVE", "VERIFICATION_IN_PROGRESS", "PENDING"),
          { minLength: 1, maxLength: 5 }
        ),
        async (kinds) => {
          managerIdSeq = 0;
          const users = kinds.map((kind) => kindFactory[kind]());

          const { container } = renderOwnerPortal(users);

          await waitFor(() =>
            expect(api.get).toHaveBeenCalledWith(API_USERS)
          );
          await waitFor(() =>
            expect(
              within(container).getAllByText(users[0].email).length
            ).toBeGreaterThan(0)
          );

          // No proactive expiry alert for non-bug inputs.
          expect(findProactiveExpiryAlert(container)).toBeNull();

          cleanup();
        }
      ),
      { numRuns: 25 }
    );
  });

  // Preservation IFF: the page-level alert appears IFF >=1 manager is
  // ACTIVATION_EXPIRED. For all-non-bug inputs the alert is absent; adding an
  // expired manager is the ONLY thing that would surface it.
  // Validates: Requirements 3.1, 3.2, 3.3, 3.7
  it("page-level alert is absent IFF zero managers are ACTIVATION_EXPIRED (all-non-bug inputs)", async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(
          fc.constantFrom("ACTIVE", "VERIFICATION_IN_PROGRESS", "PENDING"),
          { minLength: 0, maxLength: 5 }
        ),
        async (kinds) => {
          managerIdSeq = 0;
          const users = kinds.map((kind) => kindFactory[kind]());

          const { container } = renderOwnerPortal(users);

          await waitFor(() =>
            expect(api.get).toHaveBeenCalledWith(API_USERS)
          );

          // Zero expired managers in the fixture => no alert (empty-case
          // included: zero managers at all also yields no banner).
          expect(findProactiveExpiryAlert(container)).toBeNull();

          cleanup();
        }
      ),
      { numRuns: 25 }
    );
  });

  // Empty case: zero managers -> no banner at all (not an empty banner).
  // Validates: Requirements 3.1, 3.2, 3.3
  it("empty case: zero managers renders no banner at all", async () => {
    const { container } = renderOwnerPortal([]);

    await waitFor(() => expect(api.get).toHaveBeenCalledWith(API_USERS));

    expect(findProactiveExpiryAlert(container)).toBeNull();
  });

  // Per-row badge preserved for every non-expired kind (clause 3.7), and the
  // per-row resend button is present ONLY for PENDING among the non-expired
  // kinds (ACTIVE / VERIFICATION_IN_PROGRESS have no resend button).
  // Validates: Requirements 3.7
  it("per-row badge is preserved for ACTIVE / VERIFICATION_IN_PROGRESS / valid PENDING", async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.constantFrom("ACTIVE", "VERIFICATION_IN_PROGRESS", "PENDING"),
        async (kind) => {
          managerIdSeq = 0;
          const mgr = kindFactory[kind]();

          const { container } = renderOwnerPortal([mgr]);

          await waitFor(() =>
            expect(
              within(container).getAllByText(mgr.email).length
            ).toBeGreaterThan(0)
          );

          // Observed badge label matches the STATUS_BADGE mapping.
          expect(countRowBadges(container, BADGE_LABEL[kind])).toBeGreaterThan(
            0
          );

          // Resend button present only for PENDING among non-expired kinds.
          const resendButtons = within(container).queryAllByRole("button", {
            name: /resend activation link/i,
          });
          if (kind === "PENDING") {
            expect(resendButtons.length).toBeGreaterThan(0);
          } else {
            expect(resendButtons.length).toBe(0);
          }

          cleanup();
        }
      ),
      { numRuns: 20 }
    );
  });

  // The per-row "Activation Expired" badge and "Resend Activation Link" button
  // for an ACTIVATION_EXPIRED manager render exactly as before (clause 3.7).
  // (The expired manager itself is the bug condition, but its PER-ROW rendering
  // is preserved behavior that the fix must not alter.)
  // Validates: Requirements 3.7
  it("per-row 'Activation Expired' badge and resend button are preserved for an expired manager", async () => {
    const mgr = expiredManager();
    const { container } = renderOwnerPortal([mgr]);

    await waitFor(() =>
      expect(within(container).getAllByText(mgr.email).length).toBeGreaterThan(0)
    );

    // Badge label preserved (row badge, not the filter <option>).
    expect(countRowBadges(container, "Activation Expired")).toBeGreaterThan(0);

    // Per-row resend button preserved.
    expect(
      within(container).getAllByRole("button", {
        name: /resend activation link/i,
      }).length
    ).toBeGreaterThan(0);
  });

  // The per-row resend action still routes through handleResendActivation ->
  // POST /api/users/{id}/resend-activation. Owner-only auth and the 3-per-24h
  // limit are backend-enforced; the frontend preserves the same endpoint call.
  // Validates: Requirements 3.5, 3.6, 2.4
  it("per-row resend button posts to /api/users/{id}/resend-activation (unchanged endpoint)", async () => {
    api.post.mockResolvedValue({ data: {} });

    const mgr = validPendingManager();
    const { container } = renderOwnerPortal([mgr]);

    await waitFor(() =>
      expect(within(container).getAllByText(mgr.email).length).toBeGreaterThan(0)
    );

    const resendButtons = within(container).getAllByRole("button", {
      name: /resend activation link/i,
    });
    fireEvent.click(resendButtons[0]);

    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith(
        `${API_USERS}/${mgr.id}/resend-activation`
      )
    );
  });

  // Non-manager users (Admin / Owner) are preserved: activationState stays null,
  // getUserStatus maps them from status/active (no expired state), no resend
  // button, and NO page-level expiry alert. Observed in the Admin view where
  // all users are visible. (clauses 3.4, 3.7)
  // Validates: Requirements 3.4, 3.7
  it("non-manager users (Admin/Owner) preserved: no expired state, no resend button, no alert", async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(fc.constantFrom("ADMIN", "OWNER"), {
          minLength: 1,
          maxLength: 4,
        }),
        async (kinds) => {
          managerIdSeq = 0;
          const users = kinds.map((kind) =>
            kind === "ADMIN" ? adminUser() : ownerUser()
          );

          const { container } = renderAdminPortal(users);

          await waitFor(() =>
            expect(api.get).toHaveBeenCalledWith(API_USERS)
          );
          await waitFor(() =>
            expect(
              within(container).getAllByText(users[0].email).length
            ).toBeGreaterThan(0)
          );

          // Non-managers never show the expired ROW badge nor a resend button.
          // (The filter <option>Activation Expired</option> is excluded.)
          expect(countRowBadges(container, "Activation Expired")).toBe(0);
          expect(
            within(container).queryAllByRole("button", {
              name: /resend activation link/i,
            }).length
          ).toBe(0);

          // No page-level expiry alert for a non-manager-only list.
          expect(findProactiveExpiryAlert(container)).toBeNull();

          cleanup();
        }
      ),
      { numRuns: 20 }
    );
  });

  // Admin view mixing non-manager users with non-expired managers: still no
  // page-level alert (no manager is ACTIVATION_EXPIRED). Confirms getUserStatus
  // mapping / status filtering is unchanged across roles. (clauses 3.1-3.4, 3.7)
  // Validates: Requirements 3.1, 3.2, 3.3, 3.4
  it("mixed admin view (non-managers + non-expired managers): no page-level alert", async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(
          fc.constantFrom(
            "ADMIN",
            "OWNER",
            "ACTIVE",
            "VERIFICATION_IN_PROGRESS",
            "PENDING"
          ),
          { minLength: 1, maxLength: 6 }
        ),
        async (kinds) => {
          managerIdSeq = 0;
          const factories = {
            ADMIN: adminUser,
            OWNER: ownerUser,
            ...kindFactory,
          };
          const users = kinds.map((kind) => factories[kind]());

          const { container } = renderAdminPortal(users);

          await waitFor(() =>
            expect(api.get).toHaveBeenCalledWith(API_USERS)
          );
          await waitFor(() =>
            expect(
              within(container).getAllByText(users[0].email).length
            ).toBeGreaterThan(0)
          );

          // No manager is expired -> no proactive alert.
          expect(findProactiveExpiryAlert(container)).toBeNull();

          cleanup();
        }
      ),
      { numRuns: 25 }
    );
  });
});
