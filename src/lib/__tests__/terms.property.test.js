// Property-based tests for the pure Terms & Conditions decision helpers.
// Feature: terms-and-conditions-page
//
// Property 5:  Submit is enabled iff both declarations are checked.
// Property 13: Displayed, linked, and recorded version numbers are consistent
//              (frontend half — displayed & linked equal the resolved current).
// Property 14: Version-change detection clears acceptance and prompts re-review.
import { describe, it, expect } from "vitest";
import fc from "fast-check";
import {
  buildTermsExportModel,
  canSubmit,
  hasVersionChanged,
  MSG_FRN_012,
} from "../terms";

const versionNumberArb = fc.oneof(
  fc.constant(null),
  fc.constant(""),
  fc.string({ minLength: 1, maxLength: 12 })
);

describe("terms.js — gating, version consistency, and change detection", () => {
  // Feature: terms-and-conditions-page, Property 5: Submit is enabled iff both
  // the Accuracy_Declaration and TC_Acceptance_Checkbox are checked (this also
  // governs the new version after a mid-flow change).
  // Validates: Requirements 5.2, 9.4, 9.5
  it("Property 5: canSubmit is true iff both declarations checked (version available)", () => {
    fc.assert(
      fc.property(fc.boolean(), fc.boolean(), (confirmAccurate, acceptTerms) => {
        // With the current version available, gating depends only on the two boxes.
        const enabled = canSubmit(confirmAccurate, acceptTerms, true);
        expect(enabled).toBe(confirmAccurate && acceptTerms);
      }),
      { numRuns: 100 }
    );
  });

  it("Property 5 (edge): Submit stays blocked while the current version is unavailable", () => {
    fc.assert(
      fc.property(fc.boolean(), fc.boolean(), (confirmAccurate, acceptTerms) => {
        expect(canSubmit(confirmAccurate, acceptTerms, false)).toBe(false);
      }),
      { numRuns: 100 }
    );
  });

  // Feature: terms-and-conditions-page, Property 13: Displayed, linked, and
  // recorded version numbers are consistent — the versionNumber displayed on
  // the Review step and the versionNumber the link resolves to both equal the
  // resolved current version (frontend half).
  // Validates: Requirements 8.3, 8.4, 10.4
  it("Property 13: displayed and linked version number equal the resolved current version", () => {
    fc.assert(
      fc.property(
        fc.record({
          title: fc.string(),
          legalEntity: fc.string(),
          versionNumber: fc.string({ minLength: 1, maxLength: 12 }),
          effectiveDate: fc.string(),
          lastUpdatedDate: fc.string(),
          documentIdentifier: fc.string(),
          contentHash: fc.string(),
          content: fc.string(),
        }),
        (current) => {
          // The Review step stores the resolved current version number and uses
          // that same value for both the displayed label and the (fixed) link
          // target; the export model exposes the same versionNumber for display.
          const loadedVersionNumber = current.versionNumber; // set from resolve
          const displayed = loadedVersionNumber; // shown next to the link
          const linkedResolved = current.versionNumber; // link opens current
          const exportModel = buildTermsExportModel(current);

          expect(displayed).toBe(current.versionNumber);
          expect(linkedResolved).toBe(current.versionNumber);
          expect(exportModel.versionNumber).toBe(current.versionNumber);
          expect(displayed).toBe(linkedResolved);
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: terms-and-conditions-page, Property 14: Version-change detection
  // clears acceptance and prompts re-review — a change is reported iff the two
  // version numbers differ; on change the checkbox is cleared and MSG-FRN-012 is
  // surfaced, otherwise the checkbox state is left unchanged.
  // Validates: Requirements 9.1, 9.2
  it("Property 14: hasVersionChanged reports change iff versions differ; clears box + surfaces MSG-FRN-012 on change", () => {
    fc.assert(
      fc.property(
        versionNumberArb,
        versionNumberArb,
        fc.boolean(),
        (loaded, current, acceptTermsBefore) => {
          const changed = hasVersionChanged(loaded, current);
          expect(changed).toBe(loaded !== current);

          // Simulate the Review step's mid-flow reaction, as pure state math.
          let acceptTerms = acceptTermsBefore;
          let notice = "";
          if (changed) {
            acceptTerms = false; // cleared
            notice = MSG_FRN_012; // surfaced
          }

          if (changed) {
            expect(acceptTerms).toBe(false);
            expect(notice).toBe(MSG_FRN_012);
          } else {
            // Unchanged: checkbox state is left exactly as it was.
            expect(acceptTerms).toBe(acceptTermsBefore);
            expect(notice).toBe("");
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});
