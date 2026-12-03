// BUG CONDITION exploration test — spec: csv-menu-upload-report-not-displayed (task 1).
//
// Property 1: Bug Condition — Rejected Uploads Are Visibly Surfaced
//
// Spec: .kiro/specs/csv-menu-upload-report-not-displayed
// bugfix.md  : isBugCondition(X) => httpStatus=422 AND errorCode="CSV_VALIDATION_REJECTED"
//              AND importId present AND non-empty report (observed: rowNumber 0 / VAL-MNU-018).
// design.md  : Root cause (confirmed) — the `{csvReport && (...)}` validation-report panel is
//              rendered INSIDE the collapsible "CSV Menu Upload" card, which is gated by
//              `{csvOpen && (...)}`, and `csvOpen` initialises to `false`. So when a report
//              rejection is received while that section is NOT expanded, React never mounts the
//              panel even though `csvReport` state is set — the user sees nothing.
//
// GOAL (this phase): surface the counterexample that proves the bug on the UNFIXED code. This test
// is EXPECTED TO FAIL on the unfixed component — the failure confirms the bug. It is NOT fixed here.
// After the fix (`setCsvOpen(true)` on the report-rejection branch) this same test should PASS.
//
// Scoped PBT approach: reproduction is scoped to the concrete observed header-mismatch
// counterexample (`rowNumber 0`, code `VAL-MNU-018`) for deterministic reproducibility.
//
// Deterministic repro of "rejection arrives while the section is collapsed":
//   1. Open the CSV Menu Upload section (the file input only exists while expanded).
//   2. Fire a CSV file change — `api.post` returns a DEFERRED (pending) promise we control.
//   3. While the upload is pending, collapse the section (csvOpen -> false), returning the card to
//      its default-collapsed state.
//   4. Reject the deferred promise with the observed 422-with-report payload. The catch block runs
//      and sets `csvReport`. On UNFIXED code csvOpen is false => the panel never mounts (bug).
//      On FIXED code the catch also calls setCsvOpen(true) => the panel becomes visible.
//   5. Assert the "Validation report" panel is visible and shows the "File/Header" entry with the
//      VAL-MNU-018 description. (FAILS on unfixed code — the panel is absent from the DOM.)
//
// Validates: Requirements 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 2.4

// @vitest-environment jsdom

import React from "react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, waitFor, act, fireEvent } from "@testing-library/react";

const FRANCHISE_API = "/api/franchises";
const MENU_UPLOAD_FRAGMENT = "/menus/upload-csv";

// A single franchise so MenuPage.fetchFranchises() auto-selects it, setting selectedFranchiseId
// (required for processCsvFile to proceed past the "Please select a franchise first." guard and to
// enable the CSV file input).
const FRANCHISE = { id: 101, franchiseName: "Test Franchise" };

// The observed 422 reject payload (the concrete header-mismatch counterexample from the design's
// isBugCondition examples). report has a single entry with rowNumber 0 (=> "File/Header").
const VAL_MNU_018_DESCRIPTION =
  "CSV headers do not match the required format. Please download the template.";
const REJECT_PAYLOAD = {
  response: {
    status: 422,
    data: {
      errorCode: "CSV_VALIDATION_REJECTED",
      importId: "imp-123",
      message:
        "CSV upload failed. No menu changes were applied. Review the validation report and try again.",
      report: [
        {
          rowNumber: 0,
          code: "VAL-MNU-018",
          description: VAL_MNU_018_DESCRIPTION,
        },
      ],
    },
  },
};

// `vi.mock` is hoisted, so the mock fns must be created inside `vi.hoisted` to be referenced safely
// from the factory. `deferredPost` lets the test control exactly WHEN the upload rejects, so it can
// collapse the section while the request is pending (reproducing "rejection arrives while collapsed").
const { apiGet, apiPost, deferred } = vi.hoisted(() => {
  const FRANCHISE_API_URL = "/api/franchises";
  const FRANCHISE_OBJ = { id: 101, franchiseName: "Test Franchise" };
  const deferred = {};
  const apiPost = vi.fn(
    () =>
      new Promise((resolve, reject) => {
        deferred.resolve = resolve;
        deferred.reject = reject;
      })
  );
  return {
    apiGet: vi.fn(async (url) => {
      if (url === FRANCHISE_API_URL) {
        return { data: [FRANCHISE_OBJ] };
      }
      // categories / menus / option-groups / catalogs → empty arrays.
      return { data: [] };
    }),
    apiPost,
    deferred,
  };
});

// NOTE: mock specifiers are resolved relative to THIS test file (src/MenuPage.bug.test.jsx), so the
// shared libs live at ./lib/* here (MenuPage itself imports them as ../../lib/* from its own folder;
// both resolve to the same module id, which is what vi.mock matches on).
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

// Mount MenuPage, wait for the franchise to load + auto-select, open the "CSV Menu Upload" section,
// and return the hidden menu CSV file input (the FIRST .csv file input — the menu one — which only
// exists while the section is expanded).
async function mountAndOpenCsvSection() {
  render(<MenuPage />);

  await waitFor(() => expect(apiGet).toHaveBeenCalledWith(FRANCHISE_API));
  // Per-franchise fetches confirm selectedFranchiseId is set.
  await waitFor(() =>
    expect(apiGet).toHaveBeenCalledWith(`${FRANCHISE_API}/${FRANCHISE.id}/menus`)
  );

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

beforeEach(() => {
  apiGet.mockClear();
  apiPost.mockClear();
  deferred.resolve = undefined;
  deferred.reject = undefined;
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("BUG: CSV validation report not displayed on a 422-with-report rejection", () => {
  it("surfaces the validation report panel (File/Header + VAL-MNU-018) when a rejection arrives while the CSV section is collapsed", async () => {
    const { toggle, input } = await mountAndOpenCsvSection();

    // Trigger the upload — api.post returns a pending (deferred) promise.
    await act(async () => {
      fireEvent.change(input, { target: { files: [makeCsvFile()] } });
      await Promise.resolve();
    });

    // The upload was submitted to the menu upload endpoint.
    await waitFor(() =>
      expect(
        apiPost.mock.calls.some(
          ([url]) => typeof url === "string" && url.includes(MENU_UPLOAD_FRAGMENT)
        )
      ).toBe(true)
    );

    // Collapse the CSV section while the upload is still pending — this returns the card to its
    // default-collapsed state (csvOpen=false), reproducing "the rejection arrives while the section
    // is collapsed".
    await act(async () => {
      fireEvent.click(toggle);
    });

    // Now reject with the observed 422-with-report payload so processCsvFile's catch block runs and
    // sets csvReport.
    await act(async () => {
      deferred.reject(REJECT_PAYLOAD);
      await Promise.resolve();
      await Promise.resolve();
    });

    // EXPECTED BEHAVIOR (encoded for the fix): the validation report panel is visible and shows the
    // header-mismatch entry labeled "File/Header" with the VAL-MNU-018 description.
    //
    // On UNFIXED code this FAILS: csvReport state is set but the panel lives inside the collapsed
    // `{csvOpen && (...)}` section, so it is absent from the DOM. That failure IS the counterexample
    // proving the bug.
    await waitFor(() => {
      expect(screen.getByText("Validation report")).toBeInTheDocument();
    });
    expect(screen.getByText("File/Header")).toBeInTheDocument();
    expect(screen.getByText(VAL_MNU_018_DESCRIPTION)).toBeInTheDocument();
  });
});
