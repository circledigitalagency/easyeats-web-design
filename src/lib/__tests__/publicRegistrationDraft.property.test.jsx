// Tests for the PUBLIC franchise registration draft persistence (TC058).
//
// Refreshing the browser during an in-progress public registration must not
// wipe the entered data. These helpers persist the serialisable slice of the
// registration form (formData minus File fields + step + declaration
// checkboxes) to a Storage and rehydrate it, so a refresh restores the form.
//
// Covered: File-field stripping (top-level and nested per-owner id_file),
// save→load round-trip (the "survives a refresh" guarantee), clear, mode-less
// single key, best-effort behaviour with a null/throwing store, and tolerance
// of a corrupt stored value.
import { describe, it, expect, beforeEach } from "vitest";
import fc from "fast-check";
import {
  PUBLIC_REGISTRATION_DRAFT_KEY,
  PUBLIC_REG_FILE_FIELDS,
  PUBLIC_REG_OWNER_FILE_FIELDS,
  stripRegistrationFiles,
  saveRegistrationDraft,
  loadRegistrationDraft,
  clearRegistrationDraft,
} from "../publicRegistrationDraft";

/* ------------------------------- Generators ------------------------------- */

const ownerArb = fc.record({
  name: fc.string({ maxLength: 20 }),
  surname: fc.string({ maxLength: 20 }),
  email: fc.string({ maxLength: 25 }),
  id_type: fc.constantFrom("ID", "Passport"),
  id_number: fc.string({ maxLength: 13 }),
  // A per-owner File that must never be persisted (modelled as a plain object).
  id_file: fc.constantFrom(null, { name: "id.pdf" }),
});

const formDataArb = fc.record({
  ownersCount: fc.constantFrom("1", "2", "3"),
  owners: fc.array(ownerArb, { minLength: 1, maxLength: 3 }),
  name: fc.string({ maxLength: 40 }),
  email: fc.string({ maxLength: 25 }),
  food_type: fc.constantFrom("", "African", "Fast Food"),
  food_compliance: fc.constantFrom("", "Halal", "Non-Halal"),
  alcohol_service: fc.constantFrom("", "Alcohol", "Non-alcohol"),
  tax_number: fc.string({ maxLength: 10 }),
  bank_account_number: fc.string({ maxLength: 11 }),
  restaurantAddressMode: fc.constantFrom("search", "manual"),
  // Top-level File fields — all must be stripped.
  food_compliance_file: fc.constantFrom(null, { name: "fc.pdf" }),
  halal_certificate_file: fc.constantFrom(null, { name: "halal.pdf" }),
  tax_file: fc.constantFrom(null, { name: "tax.pdf" }),
  cipc_file: fc.constantFrom(null, { name: "cipc.pdf" }),
  proof_of_banking_file: fc.constantFrom(null, { name: "pob.pdf" }),
  alcohol_license_file: fc.constantFrom(null, { name: "alc.pdf" }),
});

const draftArb = fc.record({
  formData: formDataArb,
  step: fc.integer({ min: 1, max: 4 }),
  acceptTerms: fc.boolean(),
  confirmAccurate: fc.boolean(),
});

// Minimal in-memory Storage mirroring the Web Storage surface the helpers use.
const makeStore = () => {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
};

const throwingStore = {
  getItem: () => {
    throw new Error("blocked");
  },
  setItem: () => {
    throw new Error("blocked");
  },
  removeItem: () => {
    throw new Error("blocked");
  },
};

const hasNoFileFields = (form) => {
  for (const f of PUBLIC_REG_FILE_FIELDS) {
    expect(form).not.toHaveProperty(f);
  }
  for (const owner of form.owners || []) {
    for (const f of PUBLIC_REG_OWNER_FILE_FIELDS) {
      expect(owner).not.toHaveProperty(f);
    }
  }
};

describe("public registration draft — persistence helpers (TC058)", () => {
  // stripRegistrationFiles removes top-level AND nested owner File fields and
  // preserves everything else, without mutating the input.
  it("stripRegistrationFiles drops all File fields (incl. owner id_file) and keeps the rest", () => {
    fc.assert(
      fc.property(formDataArb, (formData) => {
        const stripped = stripRegistrationFiles(formData);
        hasNoFileFields(stripped);

        // Non-file top-level keys preserved.
        for (const key of Object.keys(formData)) {
          if (PUBLIC_REG_FILE_FIELDS.includes(key) || key === "owners") continue;
          expect(stripped[key]).toEqual(formData[key]);
        }
        // Owner non-file fields preserved in order.
        stripped.owners.forEach((owner, i) => {
          expect(owner.name).toBe(formData.owners[i].name);
          expect(owner.email).toBe(formData.owners[i].email);
          expect(owner.id_number).toBe(formData.owners[i].id_number);
        });

        // Input not mutated: original still carries its File fields.
        for (const f of PUBLIC_REG_FILE_FIELDS) {
          expect(formData).toHaveProperty(f);
        }
      }),
      { numRuns: 200 }
    );
  });

  // Core "survives a refresh" guarantee: a saved draft round-trips intact
  // (step, checkboxes, all non-file fields), with no File field leaking in.
  it("save→load round-trips the draft minus File fields", () => {
    fc.assert(
      fc.property(draftArb, (draft) => {
        const store = makeStore();
        saveRegistrationDraft(store, draft);
        const restored = loadRegistrationDraft(store);

        expect(restored).not.toBeNull();
        expect(restored.step).toBe(draft.step);
        expect(restored.acceptTerms).toBe(draft.acceptTerms);
        expect(restored.confirmAccurate).toBe(draft.confirmAccurate);
        expect(restored.formData).toEqual(stripRegistrationFiles(draft.formData));
        hasNoFileFields(restored.formData);
      }),
      { numRuns: 200 }
    );
  });

  // clearRegistrationDraft removes the draft so a later load returns null.
  it("clearRegistrationDraft removes the persisted draft", () => {
    fc.assert(
      fc.property(draftArb, (draft) => {
        const store = makeStore();
        saveRegistrationDraft(store, draft);
        expect(loadRegistrationDraft(store)).not.toBeNull();
        clearRegistrationDraft(store);
        expect(loadRegistrationDraft(store)).toBeNull();
      }),
      { numRuns: 100 }
    );
  });

  // Best-effort: a null store and a throwing store never throw; load is null.
  it("tolerates a missing or throwing store without throwing", () => {
    const draft = {
      formData: { name: "X", owners: [] },
      step: 1,
      acceptTerms: false,
      confirmAccurate: false,
    };
    expect(() => saveRegistrationDraft(null, draft)).not.toThrow();
    expect(loadRegistrationDraft(null)).toBeNull();
    expect(() => clearRegistrationDraft(null)).not.toThrow();

    expect(() => saveRegistrationDraft(throwingStore, draft)).not.toThrow();
    expect(loadRegistrationDraft(throwingStore)).toBeNull();
    expect(() => clearRegistrationDraft(throwingStore)).not.toThrow();
  });

  // A corrupt stored value yields null rather than throwing.
  it("returns null for a corrupt stored draft", () => {
    const store = makeStore();
    store.setItem(PUBLIC_REGISTRATION_DRAFT_KEY, "{not valid json");
    expect(loadRegistrationDraft(store)).toBeNull();
  });
});

/* ----------------- Refresh round-trip using real localStorage ----------------- */
// Mirrors precisely what HomePage does across a refresh: on edit it persists the
// draft; on mount it hydrates from the draft; on submit/close it clears it.
describe("public registration draft — refresh round-trip (localStorage)", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("restores typed fields, owners (minus id_file) and the step after a refresh", () => {
    const typed = {
      ownersCount: "2",
      owners: [
        { name: "Thabiso", email: "t@example.com", id_file: { name: "a.pdf" } },
        { name: "Lerato", email: "l@example.com", id_file: { name: "b.pdf" } },
      ],
      name: "Thabiso's Grill",
      food_type: "African",
      tax_file: { name: "tax.pdf" },
    };
    saveRegistrationDraft(localStorage, {
      formData: typed,
      step: 3,
      acceptTerms: true,
      confirmAccurate: false,
    });

    // Refresh: a brand-new instance hydrates from storage.
    const restored = loadRegistrationDraft(localStorage);
    expect(restored.step).toBe(3);
    expect(restored.acceptTerms).toBe(true);
    expect(restored.formData.name).toBe("Thabiso's Grill");
    expect(restored.formData.food_type).toBe("African");
    expect(restored.formData.owners[0].name).toBe("Thabiso");
    expect(restored.formData.owners[1].email).toBe("l@example.com");
    // File fields gone (must be re-selected).
    expect(restored.formData).not.toHaveProperty("tax_file");
    expect(restored.formData.owners[0]).not.toHaveProperty("id_file");
  });

  it("a submitted/closed draft is cleared so a later refresh starts clean", () => {
    saveRegistrationDraft(localStorage, {
      formData: { name: "Submitted Co", owners: [] },
      step: 4,
      acceptTerms: true,
      confirmAccurate: true,
    });
    expect(loadRegistrationDraft(localStorage)).not.toBeNull();
    clearRegistrationDraft(localStorage);
    expect(loadRegistrationDraft(localStorage)).toBeNull();
  });
});
