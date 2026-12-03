// Draft persistence for the PUBLIC franchise registration form (HomePage).
//
// TC058 — refreshing the browser mid-registration must not wipe the entered
// data. The public registration form is a multi-step modal whose state lives in
// React component state, so without persistence a reload resets every field and
// the current step. These helpers persist the serialisable slice of that state
// to localStorage and rehydrate it on mount, so the in-progress registration
// survives a refresh (and a full tab close).
//
// The public flow is unauthenticated, so (unlike lib/draftStorage.js, which is
// keyed by userId) this uses a single fixed key. File-typed fields are excluded
// (not JSON-serialisable, and browsers can't restore a file <input>), so uploaded
// documents must be re-selected after a refresh — everything typed/selected is
// preserved.

// Fixed storage key for the public (unauthenticated) registration draft.
export const PUBLIC_REGISTRATION_DRAFT_KEY = "publicFranchiseRegistrationDraft";

// Top-level File-typed fields in the registration formData — stripped before persisting.
export const PUBLIC_REG_FILE_FIELDS = [
  "food_compliance_file",
  "halal_certificate_file",
  "tax_file",
  "cipc_file",
  "proof_of_banking_file",
  "alcohol_license_file",
];

// Per-owner File-typed fields (each owner object may carry an id_file).
export const PUBLIC_REG_OWNER_FILE_FIELDS = ["id_file"];

// Returns the formData with all File-typed fields removed (top-level and nested
// per-owner), i.e. the serialisable slice safe to persist. Pure; never mutates
// the input.
export const stripRegistrationFiles = (formData) => {
  const persistable = { ...(formData || {}) };
  for (const f of PUBLIC_REG_FILE_FIELDS) delete persistable[f];
  if (Array.isArray(persistable.owners)) {
    persistable.owners = persistable.owners.map((owner) => {
      const copy = { ...(owner || {}) };
      for (const f of PUBLIC_REG_OWNER_FILE_FIELDS) delete copy[f];
      return copy;
    });
  }
  return persistable;
};

// Persist the draft (formData minus files + step + declaration checkboxes).
// Best-effort: a null store or any thrown error (quota/privacy mode) is
// swallowed so persistence never breaks the form.
export const saveRegistrationDraft = (
  store,
  { formData, step, acceptTerms, confirmAccurate }
) => {
  if (!store) return;
  try {
    store.setItem(
      PUBLIC_REGISTRATION_DRAFT_KEY,
      JSON.stringify({
        formData: stripRegistrationFiles(formData),
        step,
        acceptTerms,
        confirmAccurate,
      })
    );
  } catch {
    // storage unavailable — draft just isn't persisted.
  }
};

// Read and parse the persisted draft, or null when none/invalid/unavailable.
export const loadRegistrationDraft = (store) => {
  if (!store) return null;
  try {
    const raw = store.getItem(PUBLIC_REGISTRATION_DRAFT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

// Remove the persisted draft (best-effort).
export const clearRegistrationDraft = (store) => {
  if (!store) return;
  try {
    store.removeItem(PUBLIC_REGISTRATION_DRAFT_KEY);
  } catch {
    // ignore
  }
};

// Resolve the backing Storage defensively — access can throw in sandboxed /
// privacy contexts, so callers get null rather than an exception.
export const resolveDraftStore = () => {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
};
