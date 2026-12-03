// PRESERVATION tests — spec: csv-menu-upload-report-not-displayed (task 2).
//
// Property 2: Preservation — Non-Bug Outcomes Unchanged
//
// Spec: .kiro/specs/csv-menu-upload-report-not-displayed
// design.md (Correctness Property 2 / Preservation Requirements 3.1–3.6):
//   For any input where isBugCondition(X) is FALSE, the fixed code must produce the SAME
//   observable behavior as the original. This file encodes that baseline, OBSERVED on the
//   UNFIXED code first, so the same assertions re-run against the fixed code prove no regression.
//
// Observation-first methodology:
//   These tests are written against the CURRENT (UNFIXED) MenuPage and are EXPECTED TO PASS now.
//   They capture the pre-fix behavior for non-bug outcomes:
//     3.1 Success (2xx): success-summary toast shows; data refresh (refreshSelectedFranchiseData +
//         fetchFranchises) runs; no report panel is forced open.
//     3.2 Non-report error (500, plain body): single-message toast shows; NO report panel appears.
//     3.3 Manual toggle: clicking the "CSV Menu Upload" header expands/collapses the section.
//     3.4 Previous-report clearing: after a rejection shows a report (section kept expanded), a new
//         upload clears the prior panel (setCsvReport(null)) before the new result.
//     3.5 Option Groups path (processOptionGroupsCsvFile) behaves unchanged (its own success toast).
//     3.6 Other toasts (e.g. "Please select a franchise first.") render unchanged.
//
// Note on the report panel visibility: on the UNFIXED code the `{csvReport && (...)}` panel is
// nested inside the collapsible `{csvOpen && (...)}` section. For the non-bug cases below the panel
// must NEVER appear, which is independent of the collapsed/expanded gating — so these assertions
// remain valid before AND after the fix (the fix only auto-expands on a *report rejection*, which
// is the bug condition, NOT exercised here).
//
// Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6

// @vitest-environment jsdom

import React from "react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  render,
  screen,
  waitFor,
  act,
  fireEvent,
  within,
} from "@testing-library/react";
import fc from "fast-check";

const FRANCHISE_API = "/api/franchises";
const MENU_UPLOAD_FRAGMENT = "/menus/upload-csv";
const OPTION_GROUPS_UPLOAD_FRAGMENT = "/option-groups/upload-csv";

const FRANCHISE = { id: 101, franchiseName: "Test Franchise" };

// vi.hoisted so the mock fns can be referenced from the hoisted vi.mock factory.
// `franchises` lets a test swap the franchise list (e.g. empty, to exercise the
// "Please select a franchise first." guard in 3.6).
const { apiGet, apiPost, state } = vi.hoisted(() => {
  const FRANCHISE_API_URL = "/api/franchises";
  const state = {
    franchises: [{ id: 101, franchiseName: "Test Franchise" }],
    // post handler is swapped per-test to resolve/reject with the desired outcome.
    postImpl: async () => ({ data: {} }),
  };
  return {
    apiGet: vi.fn(async (url) => {
      if (url === FRANCHISE_API_URL) {
        return { data: state.franchises };
      }
      // categories / menus / option-groups / catalogs → empty arrays.
      return { data: [] };
    }),
    apiPost: vi.fn((...args) => state.postImpl(...args)),
    state,
  };
});

vi.mock("./lib/api", () => {
  const api = {
    get: apiGet,
    post: apiPost,
    put: vi.fn(async () => ({ data: {} })),
    delete: vi.fn(async () => ({ data: {} })),
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } },
  };
  return {
    default: api,
    getBaseURL: () => "https://m-dev-1-galactic.easyfindtech.co.za:8080",
  };
});

vi.mock("./lib/authStorage", () => ({
  authStorage: {
    get: vi.fn(() => "STOREOWNER"),
    set: vi.fn(),
    remove: vi.fn(),
    setPersistent: vi.fn(),
  },
}));

vi.mock("./lib/tracker", () => ({
  trackUserAction: vi.fn(),
}));

vi.mock("./lib/catalogUrl", () => ({
  getCatalogUrl: vi.fn(() => "#"),
}));

import MenuPage from "./components/pages/MenuPage";

function makeCsvFile(name = "menu.csv") {
  return new File(["name,price\n"], name, { type: "text/csv" });
}

function resolveWith(data) {
  return async () => ({ data });
}

function rejectWith(response) {
  return async () => {
    throw { response };
  };
}

// Render MenuPage, wait for the franchise to load (+ auto-select, confirmed by the per-franchise
// menus GET when a franchise exists).
async function mount({ expectFranchise = true } = {}) {
  render(<MenuPage />);
  await waitFor(() => expect(apiGet).toHaveBeenCalledWith(FRANCHISE_API));
  if (expectFranchise) {
    await waitFor(() =>
      expect(apiGet).toHaveBeenCalledWith(`${FRANCHISE_API}/${FRANCHISE.id}/menus`)
    );
  }
}

// Open the "CSV Menu Upload" section and return the hidden menu CSV file input.
async function openMenuCsvSection() {
  const toggle = screen.getByRole("button", { name: /CSV Menu Upload/i });
  await act(async () => {
    fireEvent.click(toggle);
  });
  const input = await waitFor(() => {
    const el = document.querySelector('input[type="file"][accept=".csv,text/csv"]');
    if (!el) throw new Error("menu CSV file input not found");
    return el;
  });
  return { toggle, input };
}

// Trigger a menu CSV upload (fire file change) and wait until the upload POST fired.
async function uploadMenuCsv(input) {
  await act(async () => {
    fireEvent.change(input, { target: { files: [makeCsvFile()] } });
    await Promise.resolve();
    await Promise.resolve();
  });
  await waitFor(() =>
    expect(
      apiPost.mock.calls.some(
        ([url]) => typeof url === "string" && url.includes(MENU_UPLOAD_FRAGMENT)
      )
    ).toBe(true)
  );
}

beforeEach(() => {
  apiGet.mockClear();
  apiPost.mockClear();
  state.franchises = [{ id: 101, franchiseName: "Test Franchise" }];
  state.postImpl = async () => ({ data: {} });
});

afterEach(() => {
  vi.clearAllMocks();
  vi.useRealTimers();
});

describe("PRESERVATION: non-bug CSV outcomes behave as before the fix", () => {
  // 3.1 — Successful upload (2xx): success-summary toast shown, data refresh runs, no report panel.
  it("3.1 success path: shows the success-summary toast, refreshes data, and does not show a report panel", async () => {
    state.postImpl = resolveWith({
      message: "Upload complete",
      itemsCreated: 3,
      itemsSkipped: 1,
    });

    await mount();
    const { input } = await openMenuCsvSection();
    apiGet.mockClear(); // so we can assert the POST-upload refresh GETs below.

    await uploadMenuCsv(input);

    // Success-summary toast, with the created/skipped counts, as the unfixed code renders it.
    await waitFor(() =>
      expect(
        screen.getByText("Upload complete. Created: 3, Skipped: 1")
      ).toBeInTheDocument()
    );

    // refreshSelectedFranchiseData runs its per-franchise GETs, and fetchFranchises re-fetches.
    await waitFor(() =>
      expect(apiGet).toHaveBeenCalledWith(`${FRANCHISE_API}/${FRANCHISE.id}/menus`)
    );
    await waitFor(() => expect(apiGet).toHaveBeenCalledWith(FRANCHISE_API));

    // No report panel on a success.
    expect(screen.queryByText("Validation report")).not.toBeInTheDocument();
  });

  // 3.2 — Non-report error (500, plain message body, no report/importId): single-message toast,
  // NO report panel.
  it("3.2 non-report error: shows the single-message toast and no report panel", async () => {
    state.postImpl = rejectWith({
      status: 500,
      data: { message: "Internal server error. Please try again." },
    });

    await mount();
    const { input } = await openMenuCsvSection();

    await uploadMenuCsv(input);

    await waitFor(() =>
      expect(
        screen.getByText("Internal server error. Please try again.")
      ).toBeInTheDocument()
    );

    // The non-report branch never sets csvReport, so no report panel appears.
    expect(screen.queryByText("Validation report")).not.toBeInTheDocument();
  });

  // 3.3 — Manual toggle: clicking the CSV header repeatedly expands/collapses the section.
  it("3.3 manual toggle: expands and collapses the CSV section on repeated clicks", async () => {
    await mount();

    const toggle = screen.getByRole("button", { name: /CSV Menu Upload/i });
    const fileInputSelector = 'input[type="file"][accept=".csv,text/csv"]';

    // Collapsed by default: the menu CSV file input is not mounted.
    expect(document.querySelector(fileInputSelector)).toBeNull();

    // Expand → input appears.
    await act(async () => {
      fireEvent.click(toggle);
    });
    expect(document.querySelector(fileInputSelector)).not.toBeNull();

    // Collapse → input gone.
    await act(async () => {
      fireEvent.click(toggle);
    });
    expect(document.querySelector(fileInputSelector)).toBeNull();

    // Expand again → input back.
    await act(async () => {
      fireEvent.click(toggle);
    });
    expect(document.querySelector(fileInputSelector)).not.toBeNull();
  });

  // 3.4 — Previous-report clearing: after a rejection shows a report (section kept expanded), a new
  // upload clears the prior panel before the new result.
  it("3.4 previous-report clearing: a new upload clears the prior validation report", async () => {
    // First upload: a report rejection so the panel shows. We keep the section expanded the whole
    // time (we never collapse it), so the panel IS visible on the unfixed code.
    state.postImpl = rejectWith({
      status: 422,
      data: {
        errorCode: "CSV_VALIDATION_REJECTED",
        importId: "imp-1",
        message: "First rejection",
        report: [
          { rowNumber: 2, code: "VAL-MNU-001", description: "First bad row" },
        ],
      },
    });

    await mount();
    const { input } = await openMenuCsvSection();
    await uploadMenuCsv(input);

    // The prior report is visible (section is expanded).
    await waitFor(() =>
      expect(screen.getByText("Validation report")).toBeInTheDocument()
    );
    expect(screen.getByText("First bad row")).toBeInTheDocument();

    // Second upload: swap to a deferred (pending) post so we can observe the clear happening at the
    // START of processCsvFile (setCsvReport(null)) before any new result arrives.
    let rejectSecond;
    apiPost.mockClear();
    state.postImpl = () =>
      new Promise((_resolve, reject) => {
        rejectSecond = reject;
      });

    await act(async () => {
      fireEvent.change(input, { target: { files: [makeCsvFile("menu2.csv")] } });
      await Promise.resolve();
      await Promise.resolve();
    });

    // While the second upload is pending, the previous report has been cleared (setCsvReport(null)).
    await waitFor(() =>
      expect(screen.queryByText("Validation report")).not.toBeInTheDocument()
    );
    expect(screen.queryByText("First bad row")).not.toBeInTheDocument();

    // Let the pending request settle to avoid act warnings.
    await act(async () => {
      rejectSecond({
        response: {
          status: 422,
          data: {
            errorCode: "CSV_VALIDATION_REJECTED",
            importId: "imp-2",
            message: "Second rejection",
            report: [
              { rowNumber: 3, code: "VAL-MNU-002", description: "Second bad row" },
            ],
          },
        },
      });
      await Promise.resolve();
      await Promise.resolve();
    });
  });

  // 3.5 — Option Groups path unchanged: processOptionGroupsCsvFile shows its own success toast.
  it("3.5 option groups path: uploads via its own path and shows its success toast unchanged", async () => {
    state.postImpl = resolveWith({
      message: "Option groups processed",
      groupsCreated: 2,
      groupsUpdated: 1,
      optionsCreated: 4,
      optionsUpdated: 0,
    });

    await mount();

    // Open the Option Groups section and grab its CSV input.
    const ogToggle = screen.getByRole("button", {
      name: /Option Groups \(Questions\)/i,
    });
    await act(async () => {
      fireEvent.click(ogToggle);
    });

    // Both the menu and option-groups file inputs share the same accept attr; the option-groups
    // input is the one whose change handler posts to the option-groups endpoint. Pick the input
    // that is NOT inside the CSV Menu Upload card by taking the last matching input (option groups
    // section renders after the CSV section).
    const inputs = document.querySelectorAll(
      'input[type="file"][accept=".csv,text/csv"]'
    );
    const ogInput = inputs[inputs.length - 1];
    expect(ogInput).toBeTruthy();

    await act(async () => {
      fireEvent.change(ogInput, {
        target: { files: [makeCsvFile("options.csv")] },
      });
      await Promise.resolve();
      await Promise.resolve();
    });

    // The post went to the option-groups endpoint (the menu endpoint was never hit).
    await waitFor(() =>
      expect(
        apiPost.mock.calls.some(
          ([url]) =>
            typeof url === "string" && url.includes(OPTION_GROUPS_UPLOAD_FRAGMENT)
        )
      ).toBe(true)
    );
    expect(
      apiPost.mock.calls.some(
        ([url]) => typeof url === "string" && url.includes(MENU_UPLOAD_FRAGMENT)
      )
    ).toBe(false);

    // Its own success-summary toast (distinct from the menu one), unchanged.
    await waitFor(() =>
      expect(
        screen.getByText(
          "Option groups processed. Groups created: 2, Groups updated: 1, Options created: 4, Options updated: 0"
        )
      ).toBeInTheDocument()
    );

    // No menu validation report panel is involved in the option groups path.
    expect(screen.queryByText("Validation report")).not.toBeInTheDocument();
  });

  // 3.6 — Other toasts unchanged: with no franchise selected, an upload attempt surfaces the
  // existing "Please select a franchise first." toast.
  it('3.6 other toasts: shows "Please select a franchise first." unchanged when no franchise is selected', async () => {
    state.franchises = []; // no auto-selected franchise → selectedFranchiseId stays empty.

    await mount({ expectFranchise: false });
    const { input } = await openMenuCsvSection();

    await act(async () => {
      fireEvent.change(input, { target: { files: [makeCsvFile()] } });
      await Promise.resolve();
    });

    await waitFor(() =>
      expect(
        screen.getByText("Please select a franchise first.")
      ).toBeInTheDocument()
    );

    // No upload POST happened and no report panel appeared.
    expect(
      apiPost.mock.calls.some(
        ([url]) => typeof url === "string" && url.includes(MENU_UPLOAD_FRAGMENT)
      )
    ).toBe(false);
    expect(screen.queryByText("Validation report")).not.toBeInTheDocument();
  });
});

describe("PRESERVATION (property-based): generated non-bug outcomes behave as before the fix", () => {
  // Property: for any generated NON-bug outcome (a 2xx success OR a non-report 4xx/5xx error), the
  // observable result on the menu CSV path matches the pre-fix behavior:
  //   - a success shows the success-summary toast and NO report panel;
  //   - a non-report error shows its single-message toast and NO report panel.
  // No generated case is a report rejection, so isBugCondition is always false here.
  //
  // Validates: Requirements 3.1, 3.2
  it("does not show a validation report panel and shows the expected toast for any non-bug outcome", async () => {
    // A 2xx success payload with varied counts.
    const successArb = fc
      .record({
        kind: fc.constant("success"),
        itemsCreated: fc.integer({ min: 0, max: 50 }),
        itemsSkipped: fc.integer({ min: 0, max: 50 }),
      })
      .map((o) => ({
        ...o,
        message: `Upload complete ${o.itemsCreated}/${o.itemsSkipped}`,
      }));

    // A non-report error: varied 4xx/5xx status with a plain message body (no report/importId).
    const errorArb = fc.record({
      kind: fc.constant("error"),
      status: fc.constantFrom(400, 401, 403, 409, 500, 502, 503),
      message: fc
        .string({ minLength: 1, maxLength: 40 })
        // keep it a non-empty, trimmable, human-ish message
        .map((s) => `ERR ${s.replace(/\s+/g, " ").trim() || "failure"}`),
    });

    await fc.assert(
      fc.asyncProperty(fc.oneof(successArb, errorArb), async (outcome) => {
        // Fresh mount per generated case for isolation.
        apiGet.mockClear();
        apiPost.mockClear();
        state.franchises = [{ id: 101, franchiseName: "Test Franchise" }];

        if (outcome.kind === "success") {
          state.postImpl = resolveWith({
            message: outcome.message,
            itemsCreated: outcome.itemsCreated,
            itemsSkipped: outcome.itemsSkipped,
          });
        } else {
          state.postImpl = rejectWith({
            status: outcome.status,
            data: { message: outcome.message },
          });
        }

        const view = render(<MenuPage />);
        try {
          await waitFor(() =>
            expect(apiGet).toHaveBeenCalledWith(FRANCHISE_API)
          );
          await waitFor(() =>
            expect(apiGet).toHaveBeenCalledWith(
              `${FRANCHISE_API}/${FRANCHISE.id}/menus`
            )
          );

          const toggle = screen.getByRole("button", {
            name: /CSV Menu Upload/i,
          });
          await act(async () => {
            fireEvent.click(toggle);
          });
          const input = await waitFor(() => {
            const el = document.querySelector(
              'input[type="file"][accept=".csv,text/csv"]'
            );
            if (!el) throw new Error("menu CSV file input not found");
            return el;
          });

          await act(async () => {
            fireEvent.change(input, { target: { files: [makeCsvFile()] } });
            await Promise.resolve();
            await Promise.resolve();
          });

          await waitFor(() =>
            expect(
              apiPost.mock.calls.some(
                ([url]) =>
                  typeof url === "string" &&
                  url.includes(MENU_UPLOAD_FRAGMENT)
              )
            ).toBe(true)
          );

          const expectedToast =
            outcome.kind === "success"
              ? `${outcome.message}. Created: ${outcome.itemsCreated}, Skipped: ${outcome.itemsSkipped}`
              : outcome.message;

          await waitFor(() =>
            expect(screen.getByText(expectedToast)).toBeInTheDocument()
          );

          // The core preservation invariant: a non-bug outcome never surfaces the report panel.
          expect(
            screen.queryByText("Validation report")
          ).not.toBeInTheDocument();
        } finally {
          view.unmount();
        }
      }),
      { numRuns: 25 }
    );
  });
});
