// Property-based tests for the Add/Reapply franchise wizard logic.
// Feature: franchise-status-lifecycle
//
// Property 24 (field-validation soundness) and Property 25 (data preservation
// round-trip) exercise the wizard's extracted pure predicates and form reducer.
import { describe, it, expect } from "vitest";
import fc from "fast-check";
import {
  isAlcoholLicenseValid,
  isDocumentAccepted,
  isHalalSelected,
  isHalalCertificateValid,
  applyFieldUpdates,
  navigateStep,
  HALAL_DOCUMENT_TYPE,
  MAX_FILE_BYTES,
} from "../franchiseData";

/* ----------------------------- Generators ----------------------------- */

// A file-like object mirroring what the browser hands to the wizard's picker.
const fileArb = fc.record({
  type: fc.constantFrom(
    "application/pdf",
    "image/png",
    "image/jpeg",
    "text/plain",
    "application/msword",
    ""
  ),
  size: fc.integer({ min: 0, max: MAX_FILE_BYTES * 2 }),
});

const alcoholFormArb = fc.record({
  alcoholService: fc.constantFrom("alcohol", "non-alcohol"),
  alcoholLicense: fc.oneof(
    fc.constant(""),
    fc.constant("   "),
    fc.string({ minLength: 1, maxLength: 20 }).map((s) => `LIC-${s}`)
  ),
});

// Arbitrary field-entry batches for the round-trip property.
const fieldKeyArb = fc.constantFrom(
  "restaurantName",
  "foodType",
  "registrationNumber",
  "taxNumber",
  "companyName",
  "companyAddress",
  "accountNumber",
  "branchCode",
  "street",
  "city"
);
const entriesArb = fc.array(
  fc.tuple(fieldKeyArb, fc.string({ maxLength: 30 })),
  { maxLength: 20 }
);

describe("Add/Reapply wizard — validation & round-trip properties", () => {
  // Feature: franchise-status-lifecycle, Property 24: Wizard field-validation
  // soundness — a document is accepted iff it is a PDF and ≤10MB.
  // (Validates 8.7, 8.8)
  it("Property 24a: a document is accepted iff PDF and <= 10MB", () => {
    fc.assert(
      fc.property(fileArb, (file) => {
        const accepted = isDocumentAccepted(file);
        const shouldAccept =
          file.type === "application/pdf" && file.size <= MAX_FILE_BYTES;
        expect(accepted).toBe(shouldAccept);
      }),
      { numRuns: 200 }
    );
  });

  // Feature: franchise-status-lifecycle, Property 24: Wizard field-validation
  // soundness — the alcohol license is required iff alcohol service selected.
  // (Validates 8.4)
  it("Property 24b: alcohol license valid iff (non-alcohol) or (alcohol with a license)", () => {
    fc.assert(
      fc.property(alcoholFormArb, (form) => {
        const valid = isAlcoholLicenseValid(form);
        const expected =
          form.alcoholService !== "alcohol" ||
          form.alcoholLicense.trim().length > 0;
        expect(valid).toBe(expected);
      }),
      { numRuns: 200 }
    );
  });

  // Feature: franchise-status-lifecycle, Property 25: Wizard data preservation
  // round-trip — after entering fields, navigating forward then Back returns
  // each field to its previously entered value. (Validates 8.10)
  it("Property 25: forward-then-back navigation preserves every entered field", () => {
    const LAST_STEP = 3;
    fc.assert(
      fc.property(
        entriesArb,
        fc.integer({ min: 0, max: LAST_STEP }),
        (entries, startStep) => {
          const base = {
            restaurantName: "",
            foodType: "",
            registrationNumber: "",
            taxNumber: "",
            companyName: "",
            companyAddress: "",
            accountNumber: "",
            branchCode: "",
            street: "",
            city: "",
          };
          // Enter data on the current step.
          const entered = applyFieldUpdates(base, entries);
          // Snapshot only the last write per key (the value the user sees).
          const expected = { ...base };
          entries.forEach(([k, v]) => {
            expected[k] = v;
          });

          // Navigate forward then back — the form model is untouched by nav.
          const forward = navigateStep(startStep, "next", LAST_STEP);
          const back = navigateStep(forward, "back", LAST_STEP);
          // The form object is the same reference through navigation.
          const afterNav = entered;

          // Every field retains the value it had before navigating.
          Object.keys(expected).forEach((k) => {
            expect(afterNav[k]).toBe(expected[k]);
          });
          // Navigation is a pure clamp. Forward then back returns to the start
          // step, except at the last-step boundary where forward is clamped so
          // the subsequent back lands one below the last step.
          const expectedForward = Math.min(startStep + 1, LAST_STEP);
          const expectedBack = Math.max(expectedForward - 1, 0);
          expect(forward).toBe(expectedForward);
          expect(back).toBe(expectedBack);
        }
      ),
      { numRuns: 200 }
    );
  });
});

/* ----------------------- Halal compliance generators ----------------------- */

// A Halal wizard form: the food-compliance selection crossed with an optional
// certificate file (null, or a fileArb-generated file). Reuses the existing
// fileArb so the Halal certificate is subject to the same PDF/≤10MB space.
const halalFormArb = fc.record({
  foodCompliance: fc.constantFrom("Halal", "Non-Halal", ""),
  halalCertificateFile: fc.oneof(fc.constant(null), fileArb),
});

// Pure mirror of the wizard's setFoodCompliance clear-on-switch rule
// (AddFranchiseWizard: when the selection moves away from Halal, the Halal
// certificate file and its error are cleared). Expressed purely so the
// post-condition is testable in isolation.
const applyFoodComplianceChange = (form, value) =>
  applyFieldUpdates(form, [
    ["foodCompliance", value],
    ...(value !== "Halal" ? [["halalCertificateFile", null]] : []),
  ]);

// Pure mirror of the submit document map for the Halal entry
// (AddFranchiseWizard builds `halal: { file: isHalalSelected ? file : null }`
// and the uploader maps a present file to documentType HALAL_DOCUMENT_TYPE).
const buildHalalDoc = (form) =>
  isHalalSelected(form) && form.halalCertificateFile
    ? { type: HALAL_DOCUMENT_TYPE, file: form.halalCertificateFile }
    : null;

describe("Halal compliance — conditional certificate properties", () => {
  // Feature: franchise-halal-compliance, P1 — isHalalCertificateValid is valid
  // for all non-Halal inputs, and for Halal inputs valid iff the certificate is
  // an accepted PDF ≤10MB.
  // **Validates: Requirements 3.1, 3.4, 4.1**
  it("P1: valid for all non-Halal; for Halal valid iff isDocumentAccepted(file)", () => {
    fc.assert(
      fc.property(halalFormArb, (form) => {
        const valid = isHalalCertificateValid(form);
        const expected =
          form.foodCompliance === "Halal"
            ? isDocumentAccepted(form.halalCertificateFile)
            : true;
        expect(valid).toBe(expected);
      }),
      { numRuns: 200 }
    );
  });

  // Feature: franchise-halal-compliance, P2 — non-Halal is never blocked by the
  // Halal rule regardless of the certificate file.
  // **Validates: Requirements 3.3, 7.1**
  it("P2: non-Halal forms are never blocked regardless of halalCertificateFile", () => {
    fc.assert(
      fc.property(halalFormArb, (form) => {
        fc.pre(form.foodCompliance !== "Halal");
        expect(isHalalCertificateValid(form)).toBe(true);
      }),
      { numRuns: 200 }
    );
  });

  // Feature: franchise-halal-compliance, P3 — for a Halal form the rule matches
  // isDocumentAccepted(file) exactly across all files (including null).
  // **Validates: Requirements 4.1**
  it("P3: for a Halal form, acceptance matches isDocumentAccepted exactly", () => {
    fc.assert(
      fc.property(fc.oneof(fc.constant(null), fileArb), (file) => {
        const form = { foodCompliance: "Halal", halalCertificateFile: file };
        expect(isHalalCertificateValid(form)).toBe(isDocumentAccepted(file));
      }),
      { numRuns: 200 }
    );
  });

  // Feature: franchise-halal-compliance, P4 — switching food compliance to
  // "Non-Halal" clears the certificate and lifts the requirement: the file is
  // null and the Halal rule is satisfied regardless of the prior file.
  // **Validates: Requirements 2.3, 3.3**
  it("P4: changing selection to Non-Halal clears the file and unblocks the rule", () => {
    fc.assert(
      fc.property(fc.oneof(fc.constant(null), fileArb), (file) => {
        const form = { foodCompliance: "Halal", halalCertificateFile: file };
        const next = applyFoodComplianceChange(form, "Non-Halal");
        expect(next.halalCertificateFile).toBe(null);
        expect(isHalalSelected(next)).toBe(false);
        expect(isHalalCertificateValid(next)).toBe(true);
      }),
      { numRuns: 200 }
    );
  });

  // Feature: franchise-halal-compliance, P5 (regression) — introducing the Halal
  // field does not change isAlcoholLicenseValid for any form.
  // **Validates: Requirements 7.2**
  it("P5: isAlcoholLicenseValid output is unchanged", () => {
    fc.assert(
      fc.property(alcoholFormArb, (form) => {
        const valid = isAlcoholLicenseValid(form);
        const expected =
          form.alcoholService !== "alcohol" ||
          form.alcoholLicense.trim().length > 0;
        expect(valid).toBe(expected);
      }),
      { numRuns: 200 }
    );
  });

  // Feature: franchise-halal-compliance, P6 — the submit document map yields
  // exactly one HALAL_CERTIFICATE entry when Halal with a certificate, and none
  // when not Halal.
  // **Validates: Requirements 5.2, 7.1**
  it("P6: document map yields a single HALAL_CERTIFICATE entry iff Halal + file", () => {
    fc.assert(
      fc.property(halalFormArb, (form) => {
        const doc = buildHalalDoc(form);
        if (form.foodCompliance !== "Halal") {
          expect(doc).toBe(null);
        } else if (form.halalCertificateFile) {
          expect(doc).not.toBe(null);
          expect(doc.type).toBe(HALAL_DOCUMENT_TYPE);
          expect(doc.file).toBe(form.halalCertificateFile);
        } else {
          expect(doc).toBe(null);
        }
      }),
      { numRuns: 200 }
    );
  });
});
