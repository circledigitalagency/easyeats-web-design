// Front-end-only data + helpers for the redesigned "My Franchises" experience.
// Aligned to the Franchise Page Front-End Specification v1.0 (Part 2).
// Presentation-only: new concepts (references, review statuses, owner profile)
// are simulated on the front end until the Part 3 backend exists.

/* ----------------------------- Design tokens ----------------------------- */
// Exact hex values per spec §2.2. Exposed for inline styles where the Tailwind
// scale is not an exact match.
export const TOKENS = {
  navBg: "#0B1526",
  primary: "#2563EB",
  primaryHover: "#1D4ED8",
  pageBg: "#F4F6FB",
  surface: "#FFFFFF",
  status: {
    active: { bg: "#ECFDF5", text: "#047857", dot: "#10B981" },
    pending: { bg: "#FFFBEB", text: "#B45309", dot: "#F59E0B" },
    rejected: { bg: "#FEF2F2", text: "#B91C1C", dot: "#EF4444" },
  },
  field: {
    validBorder: "#34D399",
    invalidBorder: "#F87171",
  },
};

export const STATUS = {
  ACTIVE: "active",
  PENDING: "pending",
  REJECTED: "rejected",
};

// Visual config for the status pill shown in the list (§2.2 tokens).
export const STATUS_CONFIG = {
  [STATUS.ACTIVE]: {
    label: "Active",
    dot: "bg-[#10B981]",
    pill: "bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]",
    tooltip: null,
  },
  [STATUS.PENDING]: {
    label: "Pending Review",
    dot: "bg-[#F59E0B]",
    pill: "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]",
    tooltip: "Submitted — awaiting EasyEats approval. Not yet trading.",
  },
  [STATUS.REJECTED]: {
    label: "Rejected",
    dot: "bg-[#EF4444]",
    pill: "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]",
    tooltip: null,
  },
};

// Food types per validation matrix (§2.5).
export const FOOD_TYPES = [
  "African",
  "Fast Food",
  "Seafood",
  "Shisanyama",
  "Chinese",
  "Italian",
  "Other",
];

// South African banks with their universal branch codes and account-number
// length rules. Selecting a bank auto-fills the branch code and drives
// account-number validation. "Other" reveals a free-text bank name.
export const BANK_RULES = {
  ABSA: { branch: "632005", min: 9, max: 11 },
  "African Bank": { branch: "430000", min: 10, max: 13 },
  "Bidvest Bank": { branch: "462005", min: 9, max: 12 },
  Capitec: { branch: "470010", min: 10, max: 10 },
  "Capitec Business": { branch: "450105", min: 9, max: 10 },
  "Discovery Bank": { branch: "679000", min: 10, max: 11 },
  "First National Bank (FNB)": { branch: "250655", min: 9, max: 11 },
  Investec: { branch: "580105", min: 10, max: 11 },
  Nedbank: { branch: "198765", min: 9, max: 11 },
  "Standard Bank": { branch: "051001", min: 9, max: 11 },
  "TymeBank": { branch: "678910", min: 10, max: 12 },
  "Sasfin Bank": { branch: "683000", min: 9, max: 12 },
  "Grindrod Bank": { branch: "584000", min: 9, max: 12 },
};

export const BANK_OPTIONS = [...Object.keys(BANK_RULES), "Other"];

export const OWNER_PROFILE = {
  name: "Thabiso",
  surname: "Itani",
  email: "thabiso.itani@itanikitchen.co.za",
  dialCode: "+27",
  phone: "82 555 0147",
  numberOfOwners: "1",
  registeredCompanyName: "Itani Hospitality (Pty) Ltd",
  registeredCompanyAddress: "12 Fredman Drive, Sandton, Johannesburg, 2196",
};

export const DAYS = [
  { key: "mon", label: "Monday", short: "Mon" },
  { key: "tue", label: "Tuesday", short: "Tue" },
  { key: "wed", label: "Wednesday", short: "Wed" },
  { key: "thu", label: "Thursday", short: "Thu" },
  { key: "fri", label: "Friday", short: "Fri" },
  { key: "sat", label: "Saturday", short: "Sat" },
  { key: "sun", label: "Sunday", short: "Sun" },
];

/* ---------------------------- Validation msgs ---------------------------- */
export const MSG = {
  required: (field) => `${field} is required`,
  alcoholLicense: "Alcohol license is required when alcohol service is selected",
  halalCertificate: "Halal certificate is required when the restaurant is Halal",
  digitsOnly: (field) => `${field} must contain digits only`,
  pdfOnly: "Only PDF documents are accepted",
  fileTooLarge: "File exceeds the 10MB limit. Please upload a smaller PDF",
  closeAfterOpen: "Closing time must be after opening time",
  chooseDate: "Please choose a date",
  duplicate:
    "A franchise with this restaurant name and address already exists on your profile. Please check before resubmitting.",
  failure:
    "Something went wrong. Your information has been kept — please try again.",
};

/* --------------------------- Name field validation --------------------------- */
// Shared name-style validation (restaurant name, company name), consistent with
// the registration form (HomePage). Distinguishes a too-short failure from an
// invalid-character failure so the message always matches the real reason.
// Permitted characters: letters, numbers, spaces, &, -, apostrophes,
// parentheses, and dots. "&" and "-" are valid anywhere including as the last
// character (e.g. "Ribs &"), so the rule and the message agree.
export const NAME_MIN_LENGTH = 2;
export const NAME_MAX_LENGTH = 200;

export const hasValidNameCharacters = (value) => {
  const trimmed = String(value || "").trim();
  if (trimmed.length === 0) return false;
  return (
    /[\p{L}\p{N}]/u.test(trimmed) &&
    /^[\p{L}\p{N}(][\p{L}\p{N} ''\u2018\u2019&\-().]*$/u.test(trimmed)
  );
};

// Returns an accurate validation message for a name-style field, or "" when
// valid. `label` is the human field name (e.g. "Name of restaurant").
export const nameValidationError = (value, label) => {
  const trimmed = String(value || "").trim();
  if (trimmed.length < NAME_MIN_LENGTH) {
    return `${label} must contain at least ${NAME_MIN_LENGTH} characters`;
  }
  if (trimmed.length > NAME_MAX_LENGTH) {
    return `${label} must not exceed ${NAME_MAX_LENGTH} characters`;
  }
  if (!hasValidNameCharacters(trimmed)) {
    return `${label} may contain letters, numbers, spaces, &, -, apostrophes, parentheses, and dots only`;
  }
  return "";
};

export const MAX_FILE_BYTES = 10 * 1024 * 1024;

/* ------------------------- Wizard pure validators ------------------------- */
// Pure, directly fast-check-testable predicates for the Add/Reapply wizard
// (Property 24). Kept out of the component so they can be exercised in
// isolation across arbitrary inputs.

// A document is accepted iff it is a PDF and no larger than 10MB (REQ-8.7/8.8).
export const isDocumentAccepted = (file) =>
  !!file &&
  file.type === "application/pdf" &&
  typeof file.size === "number" &&
  file.size >= 0 &&
  file.size <= MAX_FILE_BYTES;

// The alcohol license is required iff alcohol service is selected (REQ-8.4).
// Returns true when the license state is valid for the chosen service:
//   - alcohol service selected  → a non-blank license is required
//   - non-alcohol service       → the license is not required (always valid)
export const isAlcoholLicenseValid = (form) => {
  const alcoholSelected = (form?.alcoholService || "") === "alcohol";
  if (!alcoholSelected) return true;
  return !!(form?.alcoholLicense || "").trim();
};

// A franchise "is Halal" iff the food-compliance selection is exactly "Halal"
// (REQ 2/3). Tolerates both the redesign field name (`foodCompliance`) and the
// legacy snake_case (`food_compliance`) so the predicate is reusable across
// entry points; only one is expected per form.
export const isHalalSelected = (form) =>
  (form?.foodCompliance ?? form?.food_compliance ?? "") === "Halal";

// The Halal certificate is required iff Halal is selected (REQ 3.4). Pure and
// directly fast-check-testable, mirroring isAlcoholLicenseValid:
//   - Halal selected  → an ACCEPTED Halal certificate file is required
//   - not Halal       → always valid (no Halal certificate needed)
// Reuses isDocumentAccepted so the PDF/≤10MB rule (REQ 4) stays consistent.
export const isHalalCertificateValid = (form) => {
  if (!isHalalSelected(form)) return true;
  return isDocumentAccepted(form?.halalCertificateFile);
};

/* --------------------------- Wizard form reducer --------------------------- */
// Pure form-state update used by the wizard's field setters. The wizard keeps a
// single `form` object and step navigation never mutates it, so entering values
// then navigating forward/back preserves every field (Property 25). This helper
// makes that update rule directly testable in isolation.
export const applyFieldUpdate = (form, key, value) => ({ ...form, [key]: value });

// Applies a batch of [key, value] entries in order, mirroring how the wizard
// accumulates field edits across a step before navigation.
export const applyFieldUpdates = (form, entries) =>
  (entries || []).reduce(
    (acc, [key, value]) => applyFieldUpdate(acc, key, value),
    form
  );

// Step navigation is a pure clamp over the step index and NEVER touches the
// form model — this is the invariant that makes the forward/back round-trip
// preserve entered data.
export const navigateStep = (step, direction, lastStep) => {
  if (direction === "next") return Math.min(step + 1, lastStep);
  if (direction === "back") return Math.max(step - 1, 0);
  return step;
};

/* --------------------------- Wizard draft persistence --------------------------- */
// A franchise registration is a multi-step wizard whose state lives in React
// component state, so a page refresh (or tab close) would otherwise wipe every
// field the owner has entered. These helpers persist an in-progress draft to a
// Storage (localStorage in the app) so the wizard can be rehydrated on reload.
//
// File-typed fields are intentionally excluded: File objects are not JSON
// serialisable and browsers won't let us restore a file <input> programmatically,
// so documents must be re-selected after a refresh. Everything the owner typed
// or selected (text, dropdowns, step, declaration checkboxes) is preserved.

// Form keys holding File objects — stripped before persisting a draft.
export const WIZARD_FILE_FIELDS = [
  "businessLicenseFile",
  "taxFile",
  "idFile",
  "alcoholLicenseFile",
  "proofOfBankingFile",
  "foodComplianceFile",
  "halalCertificateFile",
];

// Draft storage key, namespaced by mode (new vs. reapply:<id>) so a reapply
// draft never bleeds into a fresh submission and vice-versa.
export const draftStorageKey = (reapplyOf) => {
  const id =
    reapplyOf == null
      ? "new"
      : typeof reapplyOf === "object"
      ? `reapply:${reapplyOf.id ?? reapplyOf.reference ?? "x"}`
      : `reapply:${reapplyOf}`;
  return `franchiseWizardDraft:${id}`;
};

// Returns the form object with File-typed fields removed (the serialisable slice).
export const stripFileFields = (form) => {
  const persistable = { ...(form || {}) };
  for (const f of WIZARD_FILE_FIELDS) delete persistable[f];
  return persistable;
};

// Persist the draft (form minus files + step + declaration checkboxes). All
// storage access is best-effort: a null store or any thrown error (quota,
// privacy mode) is swallowed so persistence never breaks the wizard.
export const saveDraft = (store, key, { form, step, confirmed, agreedTerms }) => {
  if (!store) return;
  try {
    store.setItem(
      key,
      JSON.stringify({
        form: stripFileFields(form),
        step,
        confirmed,
        agreedTerms,
      })
    );
  } catch {
    // storage unavailable — draft just isn't persisted.
  }
};

// Read and parse a persisted draft, or null when none/invalid/unavailable.
export const loadDraft = (store, key) => {
  if (!store) return null;
  try {
    const raw = store.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

// Remove a persisted draft (best-effort).
export const clearDraft = (store, key) => {
  if (!store) return;
  try {
    store.removeItem(key);
  } catch {
    // ignore
  }
};

/* ---------------------------- Required documents ---------------------------- */
// Matches the document set captured on the (legacy) franchise registration form:
// Business License, Tax, ID/Passport, and (optional) Alcohol License — each a
// PDF plus its associated number/metadata.
export const BUSINESS_LICENSE_REGEX = /^\d{4}\/\d{6}\/07$/;

// Document type label persisted against the Halal certificate (REQ 5.2).
// UPPER_SNAKE to match the existing types uploaded via `uploadDraftDocuments`
// in FranchiseRedesign.jsx (e.g. FOOD_COMPLIANCE, ALCOHOL_LICENSE).
export const HALAL_DOCUMENT_TYPE = "HALAL_CERTIFICATE";

export const isValidSATaxNumber = (tax) =>
  /^\d{10}$/.test((tax || "").trim()) && !(tax || "").startsWith("0");

// Validates a South African mobile subscriber number in the +27 national
// format (the +27 dial code is shown as a separate chip, so callers pass only
// the subscriber part). Accepts the spaced form shown in the design
// ("82 555 0147") as well as unspaced input — any spaces are ignored — and
// requires exactly 9 digits beginning 6, 7, or 8 (SA mobile prefixes). A
// leading 0 or +27 is tolerated and stripped before validation.
export const isValidSAPhone = (phone) => {
  let p = String(phone || "").trim().replace(/\s+/g, "");
  p = p.replace(/^\+?27/, "");
  p = p.replace(/^0/, "");
  return /^[6-8]\d{8}$/.test(p);
};

export const isValidSouthAfricanID = (id) => {
  if (!/^\d{13}$/.test(id)) return false;
  const year = parseInt(id.substring(0, 2), 10);
  const month = parseInt(id.substring(2, 4), 10) - 1;
  const day = parseInt(id.substring(4, 6), 10);
  const currentYear = new Date().getFullYear() % 100;
  const fullYear = year <= currentYear ? 2000 + year : 1900 + year;
  const dob = new Date(fullYear, month, day);
  if (
    dob.getFullYear() !== fullYear ||
    dob.getMonth() !== month ||
    dob.getDate() !== day
  )
    return false;
  const citizenship = parseInt(id.charAt(10), 10);
  if (![0, 1].includes(citizenship)) return false;
  let sum = 0;
  let even = false;
  for (let i = id.length - 1; i >= 0; i--) {
    let digit = parseInt(id.charAt(i), 10);
    if (even) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    even = !even;
  }
  return sum % 10 === 0;
};

export const isValidPassportNumber = (passport) =>
  /^[A-Z0-9]{6,12}$/i.test((passport || "").trim());

/* ------------------------------- Formatters ------------------------------- */

// Groups consecutive identical days into a compact operating-hours summary,
// e.g. "Mon–Fri 08:00–20:00 · Sat 09:00–22:00 · Sun Closed" (§2.4).
export const summariseWeekly = (weekly) => {
  if (!weekly || !weekly.length) return null;

  const describe = (d) => {
    if (!d.open || !d.windows?.length) return "Closed";
    return d.windows
      .map((w) => `${w.open}–${w.close}`)
      .join(", ");
  };

  const groups = [];
  weekly.forEach((day, i) => {
    const desc = describe(day);
    const short = DAYS.find((x) => x.key === day.day)?.short || day.day;
    const last = groups[groups.length - 1];
    if (last && last.desc === desc) {
      last.endShort = short;
    } else {
      groups.push({ startShort: short, endShort: short, desc });
    }
  });

  return groups
    .map((g) => {
      const range =
        g.startShort === g.endShort
          ? g.startShort
          : `${g.startShort}–${g.endShort}`;
      return `${range} ${g.desc}`;
    })
    .join(" · ");
};

// Legacy simple formatter kept for seed rows using the {monFri,saturday,sunday} shape.
export const formatOperatingHours = (hours) => {
  if (!hours) return "—";
  const parts = [];
  if (hours.monFri) parts.push(`Mon–Fri ${hours.monFri}`);
  if (hours.saturday) parts.push(`Sat ${hours.saturday}`);
  if (hours.sunday) parts.push(`Sun ${hours.sunday}`);
  return parts.join(" · ");
};

let seq = 419;
export const nextReference = () => {
  const year = new Date().getFullYear();
  seq += 1;
  return `EE-FRN-${year}-${String(seq).padStart(4, "0")}`;
};

export const formatDateTime = (date = new Date()) => {
  const d = typeof date === "string" ? new Date(date) : date;
  const day = String(d.getDate()).padStart(2, "0");
  const month = d.toLocaleString("en-GB", { month: "short" });
  const year = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${day} ${month} ${year}, ${hh}:${mm}`;
};

/* --------------------------- Per-status view helpers --------------------------- */
// Pure helpers used by the My Franchises list rows AND directly exercised by
// the fast-check render property tests (Property 8/9/10). Keeping them pure and
// exported means the list's per-status behaviour is deterministic and testable.

// The single action label offered for a row given its canonical status:
// ACTIVE → "Edit Operating Hours", REJECTED → "Reapply", otherwise a disabled
// edit action ("Edit Operating Hours" with the "Available once approved" hint).
export const rowActionLabel = (status) =>
  status === STATUS.REJECTED ? "Reapply" : "Edit Operating Hours";

// Whether the row's action is enabled. Only ACTIVE franchises can edit hours;
// REJECTED franchises get an enabled Reapply action; PENDING is disabled.
export const isRowActionEnabled = (status) =>
  status === STATUS.ACTIVE || status === STATUS.REJECTED;

// The value rendered in the OPERATING HOURS column for a row (REQ-6.3/6.4/6.5):
// non-ACTIVE → em dash; ACTIVE without hours → "Not set yet"; ACTIVE with hours
// → the live weekly summary.
export const hoursCellValue = (row) => {
  if (!row || (row.status !== STATUS.ACTIVE)) return "—";
  const summary = summariseWeekly(row.weekly);
  return summary || "Not set yet";
};

// Default blank weekly template used when an active franchise has no hours yet.
export const blankWeekly = () =>
  DAYS.map((d) => ({
    day: d.key,
    open: d.key !== "sun",
    windows: d.key === "sun" ? [] : [{ open: "08:00", close: "17:00" }],
  }));

/* ------------------------------- Seed data ------------------------------- */
export const SEED_FRANCHISES = [
  {
    id: "seed-1",
    name: "Itani's Kitchen — Sandton",
    address: "5 Maude Street, Sandton, Johannesburg, 2196",
    email: "thabiso.itani@itanikitchen.co.za",
    status: STATUS.ACTIVE,
    weekly: [
      { day: "mon", open: true, windows: [{ open: "08:00", close: "20:00" }] },
      { day: "tue", open: true, windows: [{ open: "08:00", close: "20:00" }] },
      { day: "wed", open: true, windows: [{ open: "08:00", close: "20:00" }] },
      { day: "thu", open: true, windows: [{ open: "08:00", close: "20:00" }] },
      { day: "fri", open: true, windows: [{ open: "08:00", close: "20:00" }] },
      { day: "sat", open: true, windows: [{ open: "09:00", close: "22:00" }] },
      { day: "sun", open: false, windows: [] },
    ],
    special: [],
    lastUpdated: "28 Aug 2026, 09:14",
  },
  {
    id: "seed-2",
    name: "Itani's Kitchen — Rosebank",
    address: "17 Bath Avenue, Rosebank, Johannesburg, 2196",
    email: "thabiso.itani@itanikitchen.co.za",
    status: STATUS.PENDING,
    reference: "EE-FRN-2026-0417",
    submittedOn: "12 Mar 2026",
    weekly: null,
    special: [],
    lastUpdated: "12 Mar 2026, 11:02",
  },
  {
    id: "seed-3",
    name: "Itani's Kitchen — Midrand",
    address: "402 Old Pretoria Road, Midrand, Johannesburg, 1685",
    email: "thabiso.itani@itanikitchen.co.za",
    status: STATUS.REJECTED,
    weekly: null,
    special: [],
    lastUpdated: "02 Mar 2026, 15:47",
  },
];
