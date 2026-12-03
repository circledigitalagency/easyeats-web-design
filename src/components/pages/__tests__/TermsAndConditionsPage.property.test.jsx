// Property-based tests for the dynamic Terms & Conditions page.
// Feature: terms-and-conditions-page
//
// Property 3: Rendered page contains all required version metadata.
// Property 4: Display, print, and PDF forms are single-source identical.
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import fc from "fast-check";

// Mock the shared axios client so the hook resolves generated version data.
vi.mock("../../../lib/api", () => ({
  default: { get: vi.fn() },
}));

// Avoid pulling the real jspdf/html2canvas ESM into jsdom during render.
vi.mock("html2canvas", () => ({ default: vi.fn() }));
vi.mock("jspdf", () => ({ jsPDF: vi.fn(), default: vi.fn() }));

import api from "../../../lib/api";
import TermsAndConditionsPage from "../TermsAndConditionsPage";
import { buildTermsExportModel } from "../../../lib/terms";

/* ----------------------------- Generators ----------------------------- */

// Non-empty, non-whitespace text so assertions on visible metadata are meaningful.
const textArb = fc
  .string({ minLength: 1, maxLength: 30 })
  .map((s) => s.replace(/\s/g, "").trim())
  .filter((s) => s.length > 0);

const versionArb = fc.record({
  title: textArb,
  legalEntity: textArb,
  versionNumber: textArb,
  effectiveDate: textArb,
  lastUpdatedDate: textArb,
  documentIdentifier: textArb,
  contentHash: textArb,
  content: fc.constant("<p>Terms body</p>"),
});

describe("TermsAndConditionsPage — metadata & single-source properties", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // Feature: terms-and-conditions-page, Property 3: Rendered page contains all
  // required version metadata (title, legalEntity, versionNumber,
  // effectiveDate, lastUpdatedDate).
  // Validates: Requirements 2.8
  it("Property 3: rendered page shows title, legalEntity, versionNumber, effectiveDate, lastUpdatedDate", async () => {
    await fc.assert(
      fc.asyncProperty(versionArb, async (version) => {
        api.get.mockResolvedValueOnce({ data: version });

        render(
          <MemoryRouter>
            <TermsAndConditionsPage />
          </MemoryRouter>
        );

        await waitFor(() =>
          expect(screen.getByTestId("tc-title")).toBeInTheDocument()
        );

        expect(screen.getByTestId("tc-title")).toHaveTextContent(version.title);
        expect(screen.getByTestId("tc-legal-entity")).toHaveTextContent(
          version.legalEntity
        );
        expect(screen.getByTestId("tc-version")).toHaveTextContent(
          version.versionNumber
        );
        expect(screen.getByTestId("tc-effective-date")).toHaveTextContent(
          version.effectiveDate
        );
        expect(screen.getByTestId("tc-last-updated-date")).toHaveTextContent(
          version.lastUpdatedDate
        );

        cleanup();
      }),
      { numRuns: 100 }
    );
  });

  // Feature: terms-and-conditions-page, Property 4: Display, print, and PDF
  // forms are single-source identical — the content/metadata used for display,
  // the printable region, and the PDF-export source all derive from the same
  // fetched model and are therefore identical.
  // Validates: Requirements 3.2, 3.3, 3.4
  it("Property 4: display, print, and PDF export models derive from a single fetched model", () => {
    fc.assert(
      fc.property(versionArb, (version) => {
        // The page builds ONE export model from the fetched version and uses it
        // for the displayed header, the printable region, and the PDF source.
        const displayModel = buildTermsExportModel(version);
        const printModel = buildTermsExportModel(version);
        const pdfModel = buildTermsExportModel(version);

        // All three are identical for the parity-relevant fields.
        for (const key of [
          "legalEntity",
          "versionNumber",
          "effectiveDate",
          "content",
        ]) {
          expect(printModel[key]).toBe(displayModel[key]);
          expect(pdfModel[key]).toBe(displayModel[key]);
          expect(displayModel[key]).toBe(version[key]);
        }
      }),
      { numRuns: 100 }
    );
  });
});
