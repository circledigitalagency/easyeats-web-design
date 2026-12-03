// Feature: option-groups-csv-validation-report, Property 12: Report panel renders one labeled
// entry per report entry.
//
// Spec: .kiro/specs/option-groups-csv-validation-report
// design.md → "Frontend — MenuPage.jsx (modified)": the option-groups report panel is copied from
// the menu `{csvReport && (...)}` panel, bound to `optionGroupsCsvReport`. Each report entry renders
// exactly one list item labeled "Row N" when `rowNumber > 0`, else "File/Header", with the entry's
// description shown.
//
// Property 12: For any report array with mixed `rowNumber` values (0, absent, positive), rendering
// the option-groups panel produces exactly one entry per Report_Entry, each labeled "File/Header"
// (rowNumber 0 or absent) or "Row N" (rowNumber > 0).
//
// Validates: Requirements 6.2, 6.3, 6.4, 8.2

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
const OPTION_GROUPS_UPLOAD_FRAGMENT = "/option-groups/upload-csv";

const FRANCHISE = { id: 101, franchiseName: "Test Franchise" };

// vi.hoisted so the mock fns can be referenced from the hoisted vi.mock factory. `state.postImpl`
// is swapped per generated case to reject with the 422-with-report payload under test.
const { apiGet, apiPost, state } = vi.hoisted(() => {
  const FRANCHISE_API_URL = "/api/franchises";
  const state = {
    postImpl: async () => ({ data: {} }),
  };
  return {
    apiGet: vi.fn(async (url) => {
      if (url === FRANCHISE_API_URL) {
        return { data: [{ id: 101, franchiseName: "Test Franchise" }] };
      }
      // categories / menus / option-groups / catalogs → empty arrays.
      return { data: [] };
    }),
    apiPost: vi.fn((...args) => state.postImpl(...args)),
    state,
  };
});

vi.mock("../../lib/api", () => {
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

vi.mock("../../lib/authStorage", () => ({
  authStorage: {
    get: vi.fn(() => "STOREOWNER"),
    set: vi.fn(),
    remove: vi.fn(),
    setPersistent: vi.fn(),
  },
}));

vi.mock("../../lib/tracker", () => ({
  trackUserAction: vi.fn(),
}));

vi.mock("../../lib/catalogUrl", () => ({
  getCatalogUrl: vi.fn(() => "#"),
}));

import MenuPage from "./MenuPage";

function makeCsvFile(name = "options.csv") {
  return new File(["question,required\n"], name, { type: "text/csv" });
}

// Mount MenuPage, wait for the franchise to auto-select, open the Option Groups section, and return
// the option-groups CSV file input (the last .csv input on the page — the OG section renders after
// the menu CSV section).
async function mountAndOpenOptionGroups() {
  render(<MenuPage />);
  await waitFor(() => expect(apiGet).toHaveBeenCalledWith(FRANCHISE_API));
  await waitFor(() =>
    expect(apiGet).toHaveBeenCalledWith(`${FRANCHISE_API}/${FRANCHISE.id}/menus`)
  );

  const ogToggle = screen.getByRole("button", {
    name: /Option Groups \(Questions\)/i,
  });
  await act(async () => {
    fireEvent.click(ogToggle);
  });

  const input = await waitFor(() => {
    const inputs = document.querySelectorAll(
      'input[type="file"][accept=".csv,text/csv"]'
    );
    const el = inputs[inputs.length - 1];
    if (!el) throw new Error("option groups CSV file input not found");
    return el;
  });

  return { input };
}

async function uploadOptionGroupsCsv(input) {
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
          url.includes(OPTION_GROUPS_UPLOAD_FRAGMENT)
      )
    ).toBe(true)
  );
}

beforeEach(() => {
  apiGet.mockClear();
  apiPost.mockClear();
  state.postImpl = async () => ({ data: {} });
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("Property 12: option-groups report panel renders one labeled entry per report entry", () => {
  it("renders exactly one labeled entry per report entry with correct File/Header vs Row N labels", async () => {
    // A single report entry generator with a mixed rowNumber: 0, absent, or positive. Descriptions
    // are made unique per entry (index suffix) so each list item can be located unambiguously.
    const rowNumberArb = fc.oneof(
      fc.constant(0), // => "File/Header"
      fc.constant(undefined), // absent => "File/Header"
      fc.integer({ min: 1, max: 500 }) // positive => "Row N"
    );

    const reportArb = fc
      .array(
        fc.record({
          rowNumber: rowNumberArb,
          code: fc.constantFrom(
            "VAL-OG-001",
            "VAL-OG-002",
            "VAL-OG-003",
            "VAL-OG-004",
            "VAL-OG-005",
            "VAL-OG-006"
          ),
        }),
        { minLength: 1, maxLength: 8 }
      )
      // Stamp a unique description per entry so assertions can target each row precisely.
      .map((entries) =>
        entries.map((e, idx) => ({
          rowNumber: e.rowNumber,
          code: e.code,
          description: `OG issue #${idx} for code ${e.code}`,
        }))
      );

    await fc.assert(
      fc.asyncProperty(reportArb, async (report) => {
        apiGet.mockClear();
        apiPost.mockClear();

        // Reject with a 422 carrying the generated report.
        state.postImpl = async () => {
          throw {
            response: {
              status: 422,
              data: {
                errorCode: "CSV_VALIDATION_REJECTED",
                importId: "imp-og-1",
                message: "CSV upload failed. No option group changes were applied.",
                report,
              },
            },
          };
        };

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

          const ogToggle = screen.getByRole("button", {
            name: /Option Groups \(Questions\)/i,
          });
          await act(async () => {
            fireEvent.click(ogToggle);
          });

          const input = await waitFor(() => {
            const inputs = document.querySelectorAll(
              'input[type="file"][accept=".csv,text/csv"]'
            );
            const el = inputs[inputs.length - 1];
            if (!el) throw new Error("option groups CSV file input not found");
            return el;
          });

          await act(async () => {
            fireEvent.change(input, { target: { files: [makeCsvFile()] } });
            await Promise.resolve();
            await Promise.resolve();
          });

          // The panel appears (auto-expanded).
          await waitFor(() =>
            expect(screen.getByText("Validation report")).toBeInTheDocument()
          );

          // Exactly one list item per report entry — locate each by its unique description, then
          // verify the label within that same list item. Track the enclosing <ul> so we can count
          // all rendered entries from the authoritative list element.
          let reportList = null;
          for (let idx = 0; idx < report.length; idx += 1) {
            const entry = report[idx];
            const descEl = screen.getByText(
              `OG issue #${idx} for code ${entry.code}`
            );
            const li = descEl.closest("li");
            expect(li).not.toBeNull();
            reportList = li.parentElement; // the <ul> holding the report entries

            const expectedLabel =
              entry.rowNumber && entry.rowNumber > 0
                ? `Row ${entry.rowNumber}`
                : "File/Header";

            expect(within(li).getByText(expectedLabel)).toBeInTheDocument();
          }

          // One <li> per report entry (no extra / missing rows).
          expect(reportList).not.toBeNull();
          const listItems = reportList.querySelectorAll("li");
          expect(listItems.length).toBe(report.length);
        } finally {
          view.unmount();
        }
      }),
      { numRuns: 100 }
    );
  }, 60000);
});
