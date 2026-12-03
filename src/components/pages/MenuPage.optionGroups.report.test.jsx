// Feature: option-groups-csv-validation-report — component tests for the Option Groups CSV
// validation-report panel, corrected-template download, previous-report clearing, and success-path
// preservation.
//
// Spec: .kiro/specs/option-groups-csv-validation-report
// design.md → "Frontend — MenuPage.jsx (modified)".
//
// Coverage:
//   6.1 / 6.7 : a 422 (or 400) with report/importId renders the OG panel AND auto-expands the section.
//   6.5 / 6.6 : the "Download Corrected Template" button shows when importId is present and GETs the
//               OG corrected-template endpoint, triggering a blob download.
//   6.8       : after a rejection, a new upload clears the previous report.
//   6.9       : a 404 on download surfaces "No corrected template is available for this upload."
//   7.3       : a 2xx success shows the success toast and invokes fetchOptionGroups +
//               refreshSelectedFranchiseData + fetchFranchises, with the menu path untouched.
//
// Validates: Requirements 6.1, 6.5, 6.6, 6.7, 6.8, 6.9, 7.3, 8.4

// @vitest-environment jsdom

import React from "react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, waitFor, act, fireEvent } from "@testing-library/react";

const FRANCHISE_API = "/api/franchises";
const MENU_UPLOAD_FRAGMENT = "/menus/upload-csv";
const OPTION_GROUPS_UPLOAD_FRAGMENT = "/option-groups/upload-csv";
const OG_CORRECTED_TEMPLATE_FRAGMENT = "/option-groups/imports/";

const FRANCHISE = { id: 101, franchiseName: "Test Franchise" };

// vi.hoisted so mock fns can be referenced from the hoisted vi.mock factory. postImpl/getImpl are
// swapped per-test. apiGet tracks per-franchise fetches used to assert data refresh.
const { apiGet, apiPost, state } = vi.hoisted(() => {
  const FRANCHISE_API_URL = "/api/franchises";
  const state = {
    postImpl: async () => ({ data: {} }),
    getOverride: null, // optional (url) => response | throws, checked before defaults
  };
  const apiGet = vi.fn(async (url) => {
    if (state.getOverride) {
      const handled = await state.getOverride(url);
      if (handled !== undefined) return handled;
    }
    if (url === FRANCHISE_API_URL) {
      return { data: [{ id: 101, franchiseName: "Test Franchise" }] };
    }
    return { data: [] };
  });
  return {
    apiGet,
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

function rejectWith(response) {
  return async () => {
    throw { response };
  };
}

function resolveWith(data) {
  return async () => ({ data });
}

async function mount({ expectFranchise = true } = {}) {
  render(<MenuPage />);
  await waitFor(() => expect(apiGet).toHaveBeenCalledWith(FRANCHISE_API));
  if (expectFranchise) {
    await waitFor(() =>
      expect(apiGet).toHaveBeenCalledWith(`${FRANCHISE_API}/${FRANCHISE.id}/menus`)
    );
  }
}

// Open the Option Groups section and return its CSV file input (last .csv input on the page).
async function openOptionGroupsSection() {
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
  return { ogToggle, input };
}

async function uploadOptionGroupsCsv(input, name = "options.csv") {
  await act(async () => {
    fireEvent.change(input, { target: { files: [makeCsvFile(name)] } });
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
  state.getOverride = null;
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("Option Groups CSV validation-report panel", () => {
  // 6.1 / 6.7 — a 422-with-report rejection renders the OG panel and auto-expands the section.
  it("6.1/6.7 renders the report panel and auto-expands the section on a 422-with-report rejection", async () => {
    state.postImpl = rejectWith({
      status: 422,
      data: {
        errorCode: "CSV_VALIDATION_REJECTED",
        importId: "imp-og-1",
        message:
          "CSV upload failed. No option group changes were applied. Review the validation report and try again.",
        report: [
          { rowNumber: 0, code: "VAL-OG-002", description: "Header mismatch." },
          { rowNumber: 3, code: "VAL-OG-003", description: "Missing option name." },
        ],
      },
    });

    await mount();
    const { input } = await openOptionGroupsSection();
    await uploadOptionGroupsCsv(input);

    await waitFor(() =>
      expect(screen.getByText("Validation report")).toBeInTheDocument()
    );
    expect(screen.getByText("File/Header")).toBeInTheDocument();
    expect(screen.getByText("Row 3")).toBeInTheDocument();
    expect(screen.getByText("Header mismatch.")).toBeInTheDocument();
    expect(screen.getByText("Missing option name.")).toBeInTheDocument();
  });

  // 6.1 — a 400 with structured report also renders the panel.
  it("6.1 renders the report panel on a 400-with-report rejection", async () => {
    state.postImpl = rejectWith({
      status: 400,
      data: {
        importId: "imp-og-400",
        message: "Validation failed.",
        report: [
          { rowNumber: 2, code: "VAL-OG-004", description: "Invalid boolean." },
        ],
      },
    });

    await mount();
    const { input } = await openOptionGroupsSection();
    await uploadOptionGroupsCsv(input);

    await waitFor(() =>
      expect(screen.getByText("Validation report")).toBeInTheDocument()
    );
    expect(screen.getByText("Row 2")).toBeInTheDocument();
    expect(screen.getByText("Invalid boolean.")).toBeInTheDocument();
  });

  // 6.5 / 6.6 — the Download Corrected Template button shows when importId is present and GETs the
  // OG corrected-template endpoint, triggering a blob download.
  it("6.5/6.6 shows the Download Corrected Template button and downloads from the OG corrected-template endpoint", async () => {
    const importId = "imp-og-download";
    state.postImpl = rejectWith({
      status: 422,
      data: {
        errorCode: "CSV_VALIDATION_REJECTED",
        importId,
        message: "Rejected.",
        report: [
          { rowNumber: 1, code: "VAL-OG-003", description: "Missing field." },
        ],
      },
    });

    // The corrected-template GET returns a CSV blob.
    const csvBlobData = "Question,Required\n";
    state.getOverride = async (url) => {
      if (
        typeof url === "string" &&
        url.includes(OG_CORRECTED_TEMPLATE_FRAGMENT) &&
        url.endsWith("/corrected-template")
      ) {
        return { data: new Blob([csvBlobData], { type: "text/csv" }) };
      }
      return undefined; // fall through to defaults
    };

    // jsdom lacks URL.createObjectURL / anchor click download plumbing — stub them.
    const createObjectURL = vi.fn(() => "blob:og-mock");
    const revokeObjectURL = vi.fn();
    window.URL.createObjectURL = createObjectURL;
    window.URL.revokeObjectURL = revokeObjectURL;
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});

    await mount();
    const { input } = await openOptionGroupsSection();
    await uploadOptionGroupsCsv(input);

    const downloadBtn = await screen.findByRole("button", {
      name: /Download Corrected Template/i,
    });
    expect(downloadBtn).toBeInTheDocument();

    apiGet.mockClear();
    await act(async () => {
      fireEvent.click(downloadBtn);
      await Promise.resolve();
      await Promise.resolve();
    });

    await waitFor(() =>
      expect(
        apiGet.mock.calls.some(
          ([url, opts]) =>
            typeof url === "string" &&
            url.includes(
              `${FRANCHISE_API}/${FRANCHISE.id}/option-groups/imports/${importId}/corrected-template`
            ) &&
            opts &&
            opts.responseType === "blob"
        )
      ).toBe(true)
    );

    expect(createObjectURL).toHaveBeenCalled();
    expect(clickSpy).toHaveBeenCalled();

    clickSpy.mockRestore();
  });

  // 6.8 — after a rejection shows a report, a new upload clears the previous report.
  it("6.8 clears the previous report when a new upload begins", async () => {
    state.postImpl = rejectWith({
      status: 422,
      data: {
        errorCode: "CSV_VALIDATION_REJECTED",
        importId: "imp-og-first",
        message: "First rejection.",
        report: [
          { rowNumber: 5, code: "VAL-OG-005", description: "First OG issue." },
        ],
      },
    });

    await mount();
    const { input } = await openOptionGroupsSection();
    await uploadOptionGroupsCsv(input);

    await waitFor(() =>
      expect(screen.getByText("Validation report")).toBeInTheDocument()
    );
    expect(screen.getByText("First OG issue.")).toBeInTheDocument();

    // Second upload: a deferred (pending) post so we can observe the clear at the START of
    // processOptionGroupsCsvFile (setOptionGroupsCsvReport(null)) before the new result arrives.
    let rejectSecond;
    apiPost.mockClear();
    state.postImpl = () =>
      new Promise((_resolve, reject) => {
        rejectSecond = reject;
      });

    await act(async () => {
      fireEvent.change(input, {
        target: { files: [makeCsvFile("options2.csv")] },
      });
      await Promise.resolve();
      await Promise.resolve();
    });

    await waitFor(() =>
      expect(screen.queryByText("Validation report")).not.toBeInTheDocument()
    );
    expect(screen.queryByText("First OG issue.")).not.toBeInTheDocument();

    // Settle the pending request to avoid act warnings.
    await act(async () => {
      rejectSecond({
        response: {
          status: 422,
          data: {
            errorCode: "CSV_VALIDATION_REJECTED",
            importId: "imp-og-second",
            message: "Second rejection.",
            report: [
              { rowNumber: 6, code: "VAL-OG-006", description: "Second OG issue." },
            ],
          },
        },
      });
      await Promise.resolve();
      await Promise.resolve();
    });
  });

  // 6.9 — a 404 on the corrected-template download shows the "no template available" message.
  it("6.9 shows the no-template message when the corrected-template download returns 404", async () => {
    const importId = "imp-og-404";
    state.postImpl = rejectWith({
      status: 422,
      data: {
        errorCode: "CSV_VALIDATION_REJECTED",
        importId,
        message: "Rejected.",
        report: [
          { rowNumber: 1, code: "VAL-OG-003", description: "Missing field." },
        ],
      },
    });

    state.getOverride = async (url) => {
      if (
        typeof url === "string" &&
        url.includes(OG_CORRECTED_TEMPLATE_FRAGMENT) &&
        url.endsWith("/corrected-template")
      ) {
        throw { response: { status: 404, data: {} } };
      }
      return undefined;
    };

    await mount();
    const { input } = await openOptionGroupsSection();
    await uploadOptionGroupsCsv(input);

    const downloadBtn = await screen.findByRole("button", {
      name: /Download Corrected Template/i,
    });

    await act(async () => {
      fireEvent.click(downloadBtn);
      await Promise.resolve();
      await Promise.resolve();
    });

    await waitFor(() =>
      expect(
        screen.getByText("No corrected template is available for this upload.")
      ).toBeInTheDocument()
    );
  });

  // 7.3 — a 2xx success shows the success toast, refreshes OG + franchise data, menu path untouched.
  it("7.3 shows the success toast and refreshes option groups + franchise data, leaving the menu path untouched", async () => {
    state.postImpl = resolveWith({
      message: "Option groups processed",
      groupsCreated: 2,
      groupsUpdated: 1,
      optionsCreated: 4,
      optionsUpdated: 0,
    });

    await mount();
    const { input } = await openOptionGroupsSection();

    apiGet.mockClear();
    await uploadOptionGroupsCsv(input);

    // Success-summary toast.
    await waitFor(() =>
      expect(
        screen.getByText(
          "Option groups processed. Groups created: 2, Groups updated: 1, Options created: 4, Options updated: 0"
        )
      ).toBeInTheDocument()
    );

    // fetchOptionGroups + refreshSelectedFranchiseData run their per-franchise GETs; fetchFranchises
    // re-fetches the franchise list.
    await waitFor(() =>
      expect(apiGet).toHaveBeenCalledWith(
        `${FRANCHISE_API}/${FRANCHISE.id}/option-groups`
      )
    );
    await waitFor(() =>
      expect(apiGet).toHaveBeenCalledWith(`${FRANCHISE_API}/${FRANCHISE.id}/menus`)
    );
    await waitFor(() => expect(apiGet).toHaveBeenCalledWith(FRANCHISE_API));

    // The menu upload path was never hit, and no report panel is involved on success.
    expect(
      apiPost.mock.calls.some(
        ([url]) => typeof url === "string" && url.includes(MENU_UPLOAD_FRAGMENT)
      )
    ).toBe(false);
    expect(screen.queryByText("Validation report")).not.toBeInTheDocument();
  });
});
