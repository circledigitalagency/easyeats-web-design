// Bugfix: csv-menu-upload-report-and-size-limit-fix, Property 3/4 (BUG 2): Option Groups CSV 5MB client limit
//
// Spec: .kiro/specs/csv-menu-upload-report-and-size-limit-fix
// Design: "Change 2 — Option Groups client size limit 2 MB -> 5 MB" / Testing Strategy →
//   "Frontend processOptionGroupsCsvFile: boundary at 5 MB (accept 5 MB, reject 5 MB + 1 byte
//    with a 5 MB message); 2 MB file still accepted."
//
// Property 3 (Fix): For an Option Groups CSV in the (2 MB, 5 MB] band, the client does NOT reject
//   for size and submits it to POST /api/franchises/{id}/option-groups/upload-csv (Req 2.5).
// Property 4 (Preservation): Size behavior OUTSIDE the band is unchanged — <= 2 MB still accepted;
//   > 5 MB still rejected, now citing a 5 MB maximum (Req 2.6, 3.6).
//
// Approach: component-level test. processOptionGroupsCsvFile is an internal MenuPage handler, so we
// render <MenuPage />, select a franchise (so selectedFranchiseId is set and the Option Groups file
// input is enabled), open the Option Groups section, and fire change events on the hidden
// <input type="file"> with File objects whose `size` is defined via Object.defineProperty (so we do
// not allocate real multi-MB buffers). We then assert whether api.post was called with the
// option-groups upload URL.
//
// Validates: Requirements 2.5, 2.6, 3.6

// @vitest-environment jsdom

import React from "react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, waitFor, act, fireEvent } from "@testing-library/react";

const OPTION_GROUPS_UPLOAD_FRAGMENT = "/option-groups/upload-csv";
const FRANCHISE_API = "/api/franchises";

// A single franchise so MenuPage's fetchFranchises() sets selectedFranchiseId, which enables the
// Option Groups file input (it is disabled while selectedFranchiseId is empty).
const FRANCHISE = { id: 101, franchiseName: "Test Franchise" };

// `vi.mock` is hoisted above top-level declarations, so the mock fns must be created inside a
// `vi.hoisted` block to be safely referenced from the factory.
const { apiGet, apiPost } = vi.hoisted(() => {
  const FRANCHISE_API_URL = "/api/franchises";
  const FRANCHISE_OBJ = { id: 101, franchiseName: "Test Franchise" };
  return {
    // api.get is called for franchises on mount, then for categories/menus/option-groups/catalogs
    // once a franchise is selected. Resolve each with an empty-ish payload so the component mounts.
    apiGet: vi.fn(async (url) => {
      if (url === FRANCHISE_API_URL) {
        return { data: [FRANCHISE_OBJ] };
      }
      // categories / menus / option-groups / catalogs → empty arrays
      return { data: [] };
    }),
    // api.post is the submission we assert on. Resolve with a benign success body.
    apiPost: vi.fn(async () => ({
      data: {
        message: "Option groups processed",
        groupsCreated: 0,
        groupsUpdated: 0,
        optionsCreated: 0,
        optionsUpdated: 0,
      },
    })),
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

// Build a CSV File whose reported size is `sizeBytes` without allocating that many bytes.
function makeCsvFileOfSize(sizeBytes, name = "option-groups.csv") {
  const file = new File(["q,r,m\n"], name, { type: "text/csv" });
  Object.defineProperty(file, "size", { value: sizeBytes, configurable: true });
  return file;
}

// Mount MenuPage, wait for the franchise to load + select, open the Option Groups section,
// and return the hidden Option Groups file input.
async function mountAndOpenOptionGroups() {
  render(<MenuPage />);

  // Franchises load on mount.
  await waitFor(() => expect(apiGet).toHaveBeenCalledWith(FRANCHISE_API));

  // Selecting the franchise triggers the per-franchise fetches; wait for option-groups fetch so we
  // know selectedFranchiseId is set (which enables the Option Groups file input).
  await waitFor(() =>
    expect(apiGet).toHaveBeenCalledWith(`${FRANCHISE_API}/${FRANCHISE.id}/option-groups`)
  );

  // Open the collapsible "Option Groups (Questions)" section so its dropzone/input renders.
  const toggle = screen.getByRole("button", { name: /Option Groups \(Questions\)/i });
  await act(async () => {
    fireEvent.click(toggle);
  });

  const input = await waitFor(() => {
    const el = document.querySelector('input[type="file"][accept=".csv,text/csv"]');
    if (!el) throw new Error("Option Groups CSV file input not found");
    return el;
  });

  return input;
}

async function fireFileChange(input, file) {
  await act(async () => {
    fireEvent.change(input, { target: { files: [file] } });
    // Allow the async handler (api.post / toast) microtasks to settle.
    await Promise.resolve();
    await Promise.resolve();
  });
}

function postCalledWithOptionGroupsUpload() {
  return apiPost.mock.calls.some(
    ([url]) => typeof url === "string" && url.includes(OPTION_GROUPS_UPLOAD_FRAGMENT)
  );
}

const MB = 1024 * 1024;

beforeEach(() => {
  apiGet.mockClear();
  apiPost.mockClear();
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("MenuPage — Option Groups CSV client size limit (5 MB)", () => {
  // Preservation (Property 4 / Req 3.6): a 2 MB file is still accepted → submitted.
  it("accepts a ~2MB Option Groups CSV and submits it (preservation 3.6)", async () => {
    const input = await mountAndOpenOptionGroups();

    await fireFileChange(input, makeCsvFileOfSize(2 * MB));

    await waitFor(() => expect(postCalledWithOptionGroupsUpload()).toBe(true));
  });

  // Fix (Property 3 / Req 2.5): a 3 MB file (inside the old-reject 2MB–5MB band) is now accepted.
  it("accepts a 3MB Option Groups CSV in the 2MB–5MB band and submits it (fix Req 2.5)", async () => {
    const input = await mountAndOpenOptionGroups();

    await fireFileChange(input, makeCsvFileOfSize(3 * MB));

    await waitFor(() => expect(postCalledWithOptionGroupsUpload()).toBe(true));
  });

  // Fix (Property 3 / Req 2.5): the 5 MB upper boundary is accepted (inclusive).
  it("accepts an Option Groups CSV exactly at the 5MB boundary and submits it (fix Req 2.5)", async () => {
    const input = await mountAndOpenOptionGroups();

    await fireFileChange(input, makeCsvFileOfSize(5 * MB));

    await waitFor(() => expect(postCalledWithOptionGroupsUpload()).toBe(true));
  });

  // Preservation (Property 4 / Req 2.6): over 5 MB is rejected client-side — NOT submitted — and the
  // size toast cites a 5 MB maximum.
  it("rejects an Option Groups CSV over 5MB without submitting and shows a 5MB message (Req 2.6)", async () => {
    const input = await mountAndOpenOptionGroups();

    await fireFileChange(input, makeCsvFileOfSize(5 * MB + 1));

    // Not submitted to the backend.
    expect(postCalledWithOptionGroupsUpload()).toBe(false);

    // Size toast communicates the 5 MB maximum.
    expect(await screen.findByText("CSV file must be less than 5MB.")).toBeInTheDocument();
  });
});
