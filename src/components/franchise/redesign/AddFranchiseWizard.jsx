import { useEffect, useMemo, useState } from "react";
import {
  Check,
  X,
  Info,
  UploadCloud,
  FileText,
  ArrowRight,
  ArrowLeft,
  Loader2,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "../../ui/dialog";
import { Button } from "../../ui/button";
import GoogleAddressInput from "../GoogleAddressInput";
import { Field, inputClasses, ConfirmDialog } from "./primitives";
import {
  BANK_OPTIONS,
  BANK_RULES,
  FOOD_TYPES,
  OWNER_PROFILE,
  MSG,
  MAX_FILE_BYTES,
  BUSINESS_LICENSE_REGEX,
  isValidSATaxNumber,
  isValidSAPhone,
  isAlcoholLicenseValid,
  isDocumentAccepted,
  isHalalSelected,
  nameValidationError,
  draftStorageKey,
  saveDraft,
  loadDraft,
  clearDraft,
} from "./franchiseData";

const STEPS = [
  { id: 0, label: "Owner Details" },
  { id: 1, label: "Franchise Details" },
  { id: 2, label: "Business Details" },
  { id: 3, label: "Review" },
];

// The +27 dial code is shown as a separate chip, so strip any leading +27 / 27
// / 0 from the stored number to avoid displaying it twice.
const stripDialCode = (phone) => {
  let p = String(phone || "").trim().replace(/\s+/g, " ");
  p = p.replace(/^\+?27/, "");
  p = p.replace(/^0/, "");
  return p.trim();
};

// Normalises the /api/users/me response into the owner fields shown in Step 1.
// No placeholder fallbacks — fields stay empty until the real profile loads.
const toOwnerFields = (owner) => ({
  ownerName: owner?.name ?? "",
  ownerSurname: owner?.surname ?? "",
  ownerEmail: owner?.email ?? "",
  ownerPhone: stripDialCode(owner?.phone ?? owner?.phoneNumber ?? ""),
  numberOfOwners:
    owner?.numberOfOwners != null ? String(owner.numberOfOwners) : "",
  registeredCompanyName:
    owner?.registeredCompanyName ?? owner?.companyName ?? "",
  registeredCompanyAddress:
    owner?.registeredCompanyAddress ?? owner?.companyAddress ?? "",
  registeredBusinessLicense:
    owner?.registeredBusinessLicense ?? owner?.businessLicense ?? "",
  registeredTaxNumber:
    owner?.registeredTaxNumber ?? owner?.taxNumber ?? "",
  registeredAlcoholLicense:
    owner?.registeredAlcoholLicense ?? owner?.alcoholLicense ?? "",
  registeredBankName: owner?.registeredBankName ?? "",
  registeredBankAccountNumber: owner?.registeredBankAccountNumber ?? "",
  registeredBankAccountType: owner?.registeredBankAccountType ?? "",
  registeredBankBranchCode: owner?.registeredBankBranchCode ?? "",
});

const emptyForm = {
  // Owner (read-only, from verified profile — never written by this feature)
  ownerName: "",
  ownerSurname: "",
  ownerEmail: "",
  ownerPhone: "",
  numberOfOwners: "",
  registeredCompanyName: "",
  registeredCompanyAddress: "",
  registeredBusinessLicense: "",
  registeredTaxNumber: "",
  registeredAlcoholLicense: "",
  registeredBankName: "",
  registeredBankAccountNumber: "",
  registeredBankAccountType: "",
  registeredBankBranchCode: "",

  // Franchise details
  restaurantName: "",
  foodType: "",
  foodCompliance: "",
  alcoholService: "alcohol",
  useManualAddress: false,
  addressSearch: "",
  street: "",
  suburb: "",
  city: "",
  province: "",
  postalCode: "",
  // EES-2118: coordinates captured from the Google Places suggestion. Required for the
  // franchise to be discoverable in WhatsApp location-based search. A manually typed address
  // leaves these blank; the backend then geocodes the address server-side as a fallback.
  latitude: "",
  longitude: "",
  sameAsCompany: false,
  companyName: "",
  companyAddress: "",
  useManualCompanyAddress: false,
  companyStreet: "",
  companySuburb: "",
  companyCity: "",
  companyProvince: "",
  companyPostalCode: "",

  // Business details
  registrationNumber: "",
  taxNumber: "",
  alcoholLicense: "",
  bankName: "",
  otherBankName: "",
  accountNumber: "",
  branchCode: "",
  accountType: "savings",

  // Required documents (same set as the registration form)
  businessLicense: "",
  businessLicenseFile: null,
  taxFile: null,
  idType: "ID",
  idNumber: "",
  idFile: null,
  alcoholLicenseFile: null,
  proofOfBankingFile: null,
  foodComplianceFile: null,
  halalCertificateFile: null,

  // Co-owners captured when "Number of owners" > 1 (first owner = current user)
  additionalOwners: [],
};

const isDigits = (v) => /^\d+$/.test((v || "").trim());
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((v || "").trim());
const emptyOwner = () => ({ name: "", surname: "", email: "", phone: "" });

// Drafts are persisted in localStorage so an in-progress registration survives
// not just a page refresh but a full tab/window close and reopen. Access can
// throw in sandboxed/privacy contexts, so resolve the store defensively. The
// pure save/load/clear draft helpers live in franchiseData.js and take a store.
const draftStore = () => {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
};

// Resizes the co-owner list to (numberOfOwners - 1) entries, preserving input.
const resizeOwners = (list, total) => {
  const needed = Math.max(0, (parseInt(total, 10) || 1) - 1);
  const next = (list || []).slice(0, needed);
  while (next.length < needed) next.push(emptyOwner());
  return next;
};

const AddFranchiseWizard = ({
  open,
  onClose,
  onSubmit,
  existing = [],
  owner = null,
  // Additional verified owner profiles (from GET /api/franchises/owners),
  // rendered as read-only "Owner n — Verified" cards (REQ-7.2).
  verifiedOwners = [],
  // Re-apply mode: when set, the wizard is seeded from the rejected franchise's
  // /reapply-prefill payload and submits via /reapply (REQ-14).
  reapplyOf = null,
  reapplyPrefill = null,
}) => {
  const isReapply = !!reapplyOf;
  // Backing store for the persisted draft (localStorage; null when unavailable).
  const store = useMemo(() => draftStore(), []);
  // Stable per-mode key for the persisted in-progress draft (survives refresh).
  const storageKey = useMemo(() => draftStorageKey(reapplyOf), [reapplyOf]);
  // Hydrate once on mount so a browser refresh mid-registration doesn't wipe
  // everything the owner has typed (CNF-FRN-006 / "fields disappear on refresh").
  const initialDraft = useMemo(() => loadDraft(store, storageKey), [store, storageKey]);

  const [step, setStep] = useState(() =>
    typeof initialDraft?.step === "number" ? initialDraft.step : 0
  );
  const [form, setForm] = useState(() => {
    const of = toOwnerFields(owner);
    // Company name/address start EMPTY — the owner opts in via the
    // "Same as registered company" checkbox (unticked by default).
    const base = {
      ...emptyForm,
      ...of,
    };
    // Restore the persisted draft over the baseline. File fields were never
    // persisted (not serialisable), so they stay null and must be re-selected.
    return initialDraft?.form ? { ...base, ...initialDraft.form } : base;
  });
  const [errors, setErrors] = useState({});
  const [confirmed, setConfirmed] = useState(() => !!initialDraft?.confirmed);
  const [agreedTerms, setAgreedTerms] = useState(() => !!initialDraft?.agreedTerms);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(null); // { reference }
  const [showDiscard, setShowDiscard] = useState(false);
  // The superseded reference shown in the reapply banner (REQ-14.2).
  const supersededReference =
    reapplyPrefill?.supersededReference ||
    (typeof reapplyOf === "object" ? reapplyOf?.supersededReference : null) ||
    (typeof reapplyOf === "object" ? reapplyOf?.reference : null) ||
    null;

  const set = (key) => (e) => {
    const value = e?.target?.type === "checkbox" ? e.target.checked : e.target.value;
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
  };

  const setVal = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
  };

  // Food-compliance setter. When the owner switches away from Halal, clear the
  // Halal certificate and any stale Halal error so a hidden "required" field
  // cannot block submission (Req 2.3).
  const setFoodCompliance = (value) => {
    setForm((prev) => {
      const next = { ...prev, foodCompliance: value };
      if (value !== "Halal") {
        next.halalCertificateFile = null;
        next.__err_halalCertificateFile = undefined;
      }
      return next;
    });
    setErrors((prev) => {
      const cleared = { ...prev, foodCompliance: undefined };
      if (value !== "Halal") cleared.halalCertificateFile = undefined;
      return cleared;
    });
  };

  // Changing the number of owners resizes the co-owner list accordingly.
  const setNumberOfOwners = (value) => {
    setForm((prev) => ({
      ...prev,
      numberOfOwners: value,
      additionalOwners: resizeOwners(prev.additionalOwners, value),
    }));
    setErrors((prev) => (prev.numberOfOwners ? { ...prev, numberOfOwners: undefined } : prev));
  };

  // Updates a single co-owner field.
  const setOwnerField = (index, key, value) => {
    setForm((prev) => ({
      ...prev,
      additionalOwners: prev.additionalOwners.map((o, i) =>
        i === index ? { ...o, [key]: value } : o
      ),
    }));
    setErrors((prev) => {
      const k = `owner_${index}_${key}`;
      return prev[k] ? { ...prev, [k]: undefined } : prev;
    });
  };

  // Removes a non-primary owner card ("Remove from franchise") and keeps
  // numberOfOwners in sync with the remaining card count. This only drops the
  // owner's *association* with this new franchise in the UI — the primary
  // owner ("(You)") can never be removed, and no EasyEats account is ever
  // deleted here. The actual dropping of the association (and its audit-log
  // entry) is completed on the backend when the create/reapply endpoint runs;
  // the wizard only manages the association list locally.
  const removeOwner = (index) => {
    setForm((prev) => {
      const nextOwners = prev.additionalOwners.filter((_, i) => i !== index);
      return {
        ...prev,
        additionalOwners: nextOwners,
        numberOfOwners: String(nextOwners.length + 1),
      };
    });
    // Drop any stale validation errors keyed to the removed/shifted cards.
    setErrors((prev) => {
      const cleaned = {};
      Object.keys(prev).forEach((k) => {
        if (!/^owner_\d+_/.test(k)) cleaned[k] = prev[k];
      });
      return cleaned;
    });
  };

  // Ids of verified owner profiles the user chose to unlink ("Remove from
  // franchise"). These drive the backend `removedOwnerIds` so the owner↔franchise
  // association is dropped (and audit-logged) — the EasyEats account is never
  // deleted (REQ-7.8). The primary owner ("(You)") is never in this list.
  const [removedVerifiedIds, setRemovedVerifiedIds] = useState([]);

  // Verified owner profiles still linked (i.e. not removed by the user).
  const visibleVerifiedOwners = useMemo(
    () => (verifiedOwners || []).filter((vo) => !removedVerifiedIds.includes(vo?.id)),
    [verifiedOwners, removedVerifiedIds]
  );

  // "Remove from franchise" on a verified owner card: unlink only. Records the
  // id in removedOwnerIds (sent to the backend) and hides the card locally.
  const removeVerifiedOwner = (ownerId) => {
    if (ownerId == null) return;
    setRemovedVerifiedIds((prev) =>
      prev.includes(ownerId) ? prev : [...prev, ownerId]
    );
    setForm((prev) => ({
      ...prev,
      removedOwnerIds: prev.removedOwnerIds?.includes(ownerId)
        ? prev.removedOwnerIds
        : [...(prev.removedOwnerIds || []), ownerId],
    }));
  };

  // Compare against the seeded baseline (blank form + owner details) so that
  // pre-filled read-only owner fields don't count as user edits.
  const isDirty = useMemo(() => {
    const of = toOwnerFields(owner);
    const baseline = {
      ...emptyForm,
      ...of,
    };
    return Object.keys(emptyForm).some((k) => form[k] !== baseline[k]);
  }, [form, owner]);

  const reset = () => {
    const of = toOwnerFields(owner);
    setForm({
      ...emptyForm,
      ...of,
    });
    setErrors({});
    setStep(0);
    setRemovedVerifiedIds([]);
    setConfirmed(false);
    setAgreedTerms(false);
    setSubmitting(false);
    setSuccess(null);
    setShowDiscard(false);
    // Discard the persisted draft so a reopened/refreshed wizard starts clean.
    clearDraft(store, storageKey);
  };

  // Keep Step 1 in sync with the current user's profile. Owner details are
  // read-only, so refreshing them never clobbers user input. Company name and
  // address default to the registered company but stay editable, so we only
  // prefill them while they're still empty.
  useEffect(() => {
    const of = toOwnerFields(owner);
    setForm((prev) => {
      // Sync only the read-only profile fields (owner details + the registered
      // company reference values used by the "Same as registered company"
      // checkbox). We do NOT auto-fill the visible company name/address and do
      // NOT auto-tick "Same as registered company" — the checkbox starts
      // unticked and the owner opts in explicitly (its onChange copies the
      // registered values across).
      return {
        ...prev,
        ownerName: of.ownerName,
        ownerSurname: of.ownerSurname,
        ownerEmail: of.ownerEmail,
        ownerPhone: of.ownerPhone,
        registeredCompanyName: of.registeredCompanyName,
        registeredCompanyAddress: of.registeredCompanyAddress,
        registeredBusinessLicense: of.registeredBusinessLicense,
        registeredTaxNumber: of.registeredTaxNumber,
        registeredAlcoholLicense: of.registeredAlcoholLicense,
        registeredBankName: of.registeredBankName,
        registeredBankAccountNumber: of.registeredBankAccountNumber,
        registeredBankAccountType: of.registeredBankAccountType,
        registeredBankBranchCode: of.registeredBankBranchCode,
      };
    });
  }, [owner]);

  // Reapply mode: seed franchise + business details from the /reapply-prefill
  // payload. Owners are seeded read-only from the prefill's verified owners.
  // Documents are intentionally NOT carried over — the owner must re-upload
  // them before submitting (REQ-14.3).
  useEffect(() => {
    if (!isReapply || !reapplyPrefill) return;
    // If a persisted draft was restored for this reapply, keep the owner's
    // in-progress edits instead of re-seeding from the prefill on refresh.
    if (initialDraft?.form) return;
    const fd = reapplyPrefill.franchiseDetails || {};
    const bd = reapplyPrefill.businessDetails || {};
    const addr = fd.address || {};
    setForm((prev) => ({
      ...prev,
      restaurantName: fd.restaurantName ?? fd.name ?? prev.restaurantName,
      foodType: fd.foodType ?? prev.foodType,
      foodCompliance: fd.foodCompliance ?? prev.foodCompliance,
      alcoholService:
        (fd.alcoholService || "").toLowerCase() === "non-alcohol" ||
        (fd.alcoholService || "").toLowerCase() === "non_alcohol"
          ? "non-alcohol"
          : fd.alcoholService
          ? "alcohol"
          : prev.alcoholService,
      useManualAddress: true,
      street: addr.street ?? prev.street,
      suburb: addr.suburb ?? prev.suburb,
      city: addr.city ?? prev.city,
      province: addr.province ?? prev.province,
      postalCode: addr.postalCode ?? addr.postal_code ?? prev.postalCode,
      addressSearch: addr.fullAddress ?? addr.full_address ?? prev.addressSearch,
      companyName: bd.companyName ?? bd.company_name ?? prev.companyName,
      companyAddress:
        bd.companyFullAddress ?? bd.company_full_address ?? prev.companyAddress,
      registrationNumber:
        bd.businessLicense ?? bd.registrationNumber ?? prev.registrationNumber,
      taxNumber: bd.taxNumber ?? bd.tax_number ?? prev.taxNumber,
      alcoholLicense: bd.alcoholLicense ?? prev.alcoholLicense,
    }));
  }, [isReapply, reapplyPrefill, initialDraft?.form]);

  // CNF-FRN-006 route/navigation guard: warn before the browser unloads the
  // page while the wizard has unsaved data (REQ-9.6).
  useEffect(() => {
    if (!open || success) return undefined;
    const handler = (e) => {
      if (!isDirty) return undefined;
      e.preventDefault();
      // Chrome requires returnValue to be set to trigger the native prompt.
      e.returnValue = "";
      return "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [open, success, isDirty]);

  // Persist the in-progress draft so a browser refresh mid-registration restores
  // every typed field, the current step and the declaration checkboxes. We only
  // persist while the wizard is open with unsaved edits and before a successful
  // submit; once submitted the draft is cleared (see the submit handler) so a
  // later visit starts clean. File uploads are intentionally not persisted.
  useEffect(() => {
    if (!open || success) return;
    if (!isDirty) {
      // Nothing worth keeping (e.g. a fresh/blank wizard) — drop any stale draft.
      clearDraft(store, storageKey);
      return;
    }
    saveDraft(store, storageKey, { form, step, confirmed, agreedTerms });
  }, [open, success, isDirty, form, step, confirmed, agreedTerms, store, storageKey]);

  const requestClose = () => {
    if (success) {
      reset();
      onClose?.();
      return;
    }
    if (isDirty) {
      setShowDiscard(true);
      return;
    }
    reset();
    onClose?.();
  };

  const confirmDiscard = () => {
    reset();
    onClose?.();
  };

  /* ------------------------------ Validation ------------------------------ */
  const validateStep = (targetStep) => {
    const e = {};

    if (targetStep === 0) {
      if (!form.numberOfOwners)
        e.numberOfOwners = MSG.required("Number of owners");

      // Each additional owner must have full contact details.
      (form.additionalOwners || []).forEach((o, i) => {
        if (!o.name.trim()) e[`owner_${i}_name`] = MSG.required("Name");
        if (!o.surname.trim()) e[`owner_${i}_surname`] = MSG.required("Surname");
        if (!o.email.trim()) e[`owner_${i}_email`] = MSG.required("Email");
        else if (!isEmail(o.email)) e[`owner_${i}_email`] = "Enter a valid email address";
        if (!o.phone.trim()) e[`owner_${i}_phone`] = MSG.required("Contact number");
        else if (!isValidSAPhone(o.phone)) e[`owner_${i}_phone`] = "Enter a valid South African phone number";
      });
    }

    if (targetStep === 1) {
      if (!form.restaurantName.trim())
        e.restaurantName = MSG.required("Name of restaurant");
      else {
        const err = nameValidationError(form.restaurantName, "Restaurant name");
        if (err) e.restaurantName = err;
      }
      if (!form.foodType) e.foodType = MSG.required("Type of food");

      if (!form.foodCompliance) e.foodCompliance = MSG.required("Food compliance");

      if (form.useManualAddress) {
        if (!form.street.trim()) e.street = MSG.required("Street address");
        if (!form.city.trim()) e.city = MSG.required("City");
        if (!form.postalCode.trim()) e.postalCode = MSG.required("Postal code");
      } else if (!form.addressSearch.trim()) {
        e.addressSearch = MSG.required("Street address");
      }

      if (!form.companyName.trim())
        e.companyName = MSG.required("Company name");
      else {
        const err = nameValidationError(form.companyName, "Company name");
        if (err) e.companyName = err;
      }
      if (form.useManualCompanyAddress) {
        if (!form.companyStreet.trim()) e.companyStreet = MSG.required("Street address");
        if (!form.companyCity.trim()) e.companyCity = MSG.required("City");
        if (!form.companyPostalCode.trim()) e.companyPostalCode = MSG.required("Postal code");
      } else if (!form.companyAddress.trim()) {
        e.companyAddress = MSG.required("Address of the company");
      }
    }

    if (targetStep === 2) {
      if (!form.registrationNumber.trim())
        e.registrationNumber = MSG.required("Company registration number");
      else if (!BUSINESS_LICENSE_REGEX.test(form.registrationNumber.trim()))
        e.registrationNumber =
          "Registration number must be in format YYYY/NNNNNN/07 (e.g. 2024/123456/07)";

      if (form.alcoholService === "alcohol" && !form.alcoholLicense.trim())
        e.alcoholLicense = MSG.alcoholLicense;

      if (!form.bankName) e.bankName = MSG.required("Bank name");
      if (form.bankName === "Other" && !form.otherBankName.trim())
        e.otherBankName = MSG.required("Bank name");

      const rule = BANK_RULES[form.bankName];
      const acc = (form.accountNumber || "").trim();
      if (!acc) e.accountNumber = MSG.required("Account number");
      else if (!isDigits(acc)) e.accountNumber = MSG.digitsOnly("Account number");
      else if (rule && (acc.length < rule.min || acc.length > rule.max)) {
        e.accountNumber =
          rule.min === rule.max
            ? `${form.bankName} account number must be ${rule.min} digits`
            : `${form.bankName} account number must be ${rule.min}–${rule.max} digits`;
      }

      if (!form.accountType) e.accountType = MSG.required("Account type");

      const branch = (form.branchCode || "").trim();
      if (!branch) e.branchCode = MSG.required("Branch code");
      else if (!isDigits(branch)) e.branchCode = MSG.digitsOnly("Branch code");
      else if (rule && branch !== rule.branch)
        e.branchCode = `Branch code for ${form.bankName} must be ${rule.branch}`;

      // Tax number is OPTIONAL (FR-569): only validate the format when the
      // owner actually provides a value.
      if (form.taxNumber.trim() && !isValidSATaxNumber(form.taxNumber))
        e.taxNumber = "Invalid South African tax number";

      // Documents: the design (REQ-8.7) requires the Food Compliance certificate
      // (PDF ≤10MB). The alcohol license document is additionally required only
      // when alcohol service is selected. Other supporting documents remain
      // optional uploads.
      if (!form.foodComplianceFile)
        e.foodComplianceFile = MSG.required("Food compliance certificate");

      if (form.alcoholService === "alcohol" && !form.alcoholLicenseFile)
        e.alcoholLicenseFile = MSG.required("Alcohol license document");

      // Halal certificate is required only when the restaurant is Halal (Req 3.1).
      if (isHalalSelected(form) && !form.halalCertificateFile)
        e.halalCertificateFile = MSG.halalCertificate;
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const goNext = () => {
    if (!validateStep(step)) return;
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };
  const goBack = () => setStep((s) => Math.max(s - 1, 0));

  /* ------------------------------ Duplicate ------------------------------ */
  const normalise = (s) => (s || "").trim().toLowerCase().replace(/\s+/g, " ");
  const resolvedAddress = form.useManualAddress
    ? [form.street, form.suburb, form.city, form.province, form.postalCode]
        .filter(Boolean)
        .join(", ")
    : form.addressSearch;

  const isDuplicate = useMemo(() => {
    const reapplyId = typeof reapplyOf === "object" ? reapplyOf?.id : reapplyOf;
    return (existing || []).some(
      (f) =>
        // Exclude the applicant's own superseded record and the franchise
        // currently being re-applied (REQ-9.8 / REQ-14.10).
        !f.supersededReference &&
        f.id !== reapplyId &&
        normalise(f.name) === normalise(form.restaurantName) &&
        normalise(f.address) === normalise(resolvedAddress)
    );
  }, [existing, form.restaurantName, resolvedAddress, reapplyOf]);

  const bankLabel = form.bankName === "Other" ? form.otherBankName : form.bankName;

  /* -------------------------------- Submit -------------------------------- */
  const handleSubmit = async () => {
    if (!confirmed || !agreedTerms || isDuplicate || submitting) return;
    setSubmitting(true);

    try {
      const reference = await Promise.resolve(
      onSubmit?.({
        name: form.restaurantName,
        address: resolvedAddress,
        street: form.street || resolvedAddress,
        suburb: form.suburb,
        city: form.city,
        province: form.province,
        postalCode: form.postalCode,
        // EES-2118: forward captured coordinates (blank when manually typed). The backend
        // geocodes the address server-side when these are absent.
        latitude: form.latitude || null,
        longitude: form.longitude || null,
        email: form.ownerEmail,
        phone: form.ownerPhone,
        numberOfOwners: form.numberOfOwners,
        additionalOwners: form.additionalOwners,
        removedOwnerIds: form.removedOwnerIds || [],
        ownerName: form.ownerName,
        ownerSurname: form.ownerSurname,
        foodType: form.foodType,
        alcoholService: form.alcoholService,
        companyName: form.companyName,
        companyAddress: form.companyAddress,
        registrationNumber: form.registrationNumber,
        taxNumber: form.taxNumber,
        alcoholLicense: form.alcoholLicense,
        bankName: bankLabel,
        accountNumber: form.accountNumber,
        accountType: form.accountType,
        branchCode: form.branchCode,
        documents: {
          businessLicense: {
            number: form.registrationNumber,
            file: form.businessLicenseFile,
          },
          tax: { number: form.taxNumber, file: form.taxFile },
          identity: {
            file: form.idFile,
          },
          proofOfBanking: { file: form.proofOfBankingFile },
          foodCompliance: { file: form.foodComplianceFile },
          alcohol: {
            number: form.alcoholLicense,
            file: form.alcoholLicenseFile,
          },
          // Halal certificate — only carried when the restaurant is Halal
          // (Req 5.1/5.2). Null otherwise so the uploader skips it.
          halal: { file: isHalalSelected(form) ? form.halalCertificateFile : null },
        },
      })
      );

      // Only reached when the save succeeds. Drop the persisted draft so a
      // refresh after submission doesn't resurrect an already-submitted form.
      clearDraft(store, storageKey);
      setSuccess({ reference: reference || "EE-FRN-PENDING" });
    } catch {
      // Error toast is surfaced by the parent; keep the form so data isn't lost.
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={(v) => (!v ? requestClose() : null)}>
        <DialogContent
          className="w-full max-w-[calc(100%-2rem)] gap-0 overflow-hidden rounded-2xl border-0 bg-white p-0 sm:max-w-2xl [&>button]:hidden"
          onEscapeKeyDown={(e) => {
            e.preventDefault();
            requestClose();
          }}
          onInteractOutside={(e) => {
            // Google Places renders its suggestions dropdown (.pac-container)
            // in a portal on document.body — outside the dialog. Clicking a
            // suggestion must NOT trigger the discard/close guard.
            const node = e.detail?.originalEvent?.target || e.target;
            if (node?.closest?.(".pac-container")) {
              e.preventDefault();
              return;
            }
            e.preventDefault();
            requestClose();
          }}
          onPointerDownOutside={(e) => {
            const node = e.detail?.originalEvent?.target || e.target;
            if (node?.closest?.(".pac-container")) {
              e.preventDefault();
            }
          }}
        >
          <DialogDescription className="sr-only">
            Add a new franchise to your profile in four steps: owner details,
            franchise details, business details, and review.
          </DialogDescription>
          {success ? (
            <SuccessScreen
              reference={success.reference}
              onDone={() => {
                reset();
                onClose?.();
              }}
            />
          ) : (
            <>
              <Header onClose={requestClose} isReapply={isReapply} />
              <Stepper step={step} />

              <div className="max-h-[58vh] overflow-y-auto px-6 py-6 sm:px-8">
                {step === 0 && (
                  <OwnerDetailsStep
                    form={form}
                    errors={errors}
                    setNumberOfOwners={setNumberOfOwners}
                    setOwnerField={setOwnerField}
                    removeOwner={removeOwner}
                    verifiedOwners={visibleVerifiedOwners}
                    removeVerifiedOwner={removeVerifiedOwner}
                    isReapply={isReapply}
                    supersededReference={supersededReference}
                  />
                )}
                {step === 1 && (
                  <FranchiseDetailsStep form={form} set={set} setVal={setVal} setFoodCompliance={setFoodCompliance} errors={errors} />
                )}
                {step === 2 && (
                  <BusinessDetailsStep form={form} set={set} setVal={setVal} errors={errors} />
                )}
                {step === 3 && (
                  <ReviewStep form={form} bankLabel={bankLabel} isDuplicate={isDuplicate} />
                )}
              </div>

              <Footer
                step={step}
                confirmed={confirmed}
                setConfirmed={setConfirmed}
                agreedTerms={agreedTerms}
                setAgreedTerms={setAgreedTerms}
                submitting={submitting}
                canSubmit={confirmed && agreedTerms && !isDuplicate}
                onCancel={requestClose}
                onBack={goBack}
                onNext={goNext}
                onSubmit={handleSubmit}
              />
            </>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={showDiscard}
        title="Discard this franchise application?"
        message="All entered information will be lost."
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        tone="danger"
        onConfirm={confirmDiscard}
        onCancel={() => setShowDiscard(false)}
      />
    </>
  );
};

export default AddFranchiseWizard;

/* ----------------------------- Chrome ----------------------------- */

const Header = ({ onClose, isReapply }) => (
  <div className="relative border-b border-slate-100 px-8 pt-6 pb-4">
    <DialogTitle className="text-center text-2xl font-bold text-slate-900">
      {isReapply ? "Re-apply for Franchise" : "Add New Franchise"}
    </DialogTitle>
    <button
      type="button"
      onClick={onClose}
      className="absolute right-5 top-5 rounded-full p-1 text-slate-400 outline-none transition-colors hover:text-slate-600 focus-visible:ring-2 focus-visible:ring-[#2563EB]"
      aria-label="Close"
    >
      <X className="h-5 w-5" />
    </button>
  </div>
);

const Stepper = ({ step }) => (
  <div className="flex items-center justify-center gap-1 px-6 py-5 sm:gap-2 sm:px-8">
    {STEPS.map((s, i) => {
      const done = i < step;
      const active = i === step;
      return (
        <div key={s.id} className="flex items-center">
          <div className="flex flex-col items-center" aria-current={active ? "step" : undefined}>
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold transition-colors ${
                done || active
                  ? "bg-[#2563EB] text-white"
                  : "border border-slate-300 bg-white text-slate-400"
              } ${active ? "ring-4 ring-blue-100" : ""}`}
            >
              {done ? <Check className="h-4 w-4" strokeWidth={3} /> : s.id + 1}
            </div>
            <span
              className={`mt-1.5 whitespace-nowrap text-xs font-medium ${
                active ? "text-[#2563EB]" : "text-slate-500"
              }`}
            >
              {s.label}
            </span>
          </div>
          {i < STEPS.length - 1 && (
            <div
              className={`mx-1 mb-5 h-0.5 w-8 sm:w-12 ${
                done ? "bg-[#2563EB]" : "bg-slate-200"
              }`}
            />
          )}
        </div>
      );
    })}
  </div>
);

/* ------------------------------- Step 1 ------------------------------- */

const OwnerDetailsStep = ({
  form,
  errors,
  setNumberOfOwners,
  setOwnerField,
  removeOwner,
  verifiedOwners = [],
  removeVerifiedOwner,
  isReapply = false,
  supersededReference = null,
}) => (
  <div className="space-y-5">
    {/* Reapply banner citing the superseded reference (REQ-14.2). */}
    {isReapply && (
      <div
        role="status"
        className="flex items-start gap-2 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-sm text-[#B45309]"
      >
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          You're re-applying for application{" "}
          <span className="font-semibold">
            {supersededReference || "your previous submission"}
          </span>
          . Your previous details have been pre-filled — update what needs
          fixing and resubmit. A new reference will be issued on submission.
        </span>
      </div>
    )}

    {/* REQ-13 banner — exact spec wording (FR-565). */}
    <div className="flex items-start gap-2 rounded-xl bg-blue-50 px-4 py-3 text-sm text-slate-600">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
      <span>
        These details come from the verified owner profiles linked to your
        business. Owners can update their own profile details from their
        EasyEats account at any time. Removing an owner only removes their link
        to this franchise — their EasyEats account stays active.
      </span>
    </div>

    {/*
      The wizard is passed only the CURRENT user's verified profile via the
      `owner` prop (→ toOwnerFields). There is no endpoint today that supplies
      the full list of all verified owners linked to the business, so we render
      the current user as the read-only primary "(You)" card and treat any
      additional owners as editable "New" owner cards driven by the
      "Number of owners" count. If/when a verified-owners list is passed to the
      component, those extra verified owners can be rendered as further
      read-only "Owner n — Verified" cards here. No new backend call is invented.
    */}
    <div className="space-y-4 rounded-xl border border-slate-200 p-4">
      <div className="flex items-center gap-2">
        <p className="text-sm font-semibold text-slate-700">Owner 1 (You) — Verified</p>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2 py-0.5 text-xs font-medium text-[#047857]">
          <Check className="h-3 w-3" strokeWidth={3} /> Verified
        </span>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field label="Name" valid={!!form.ownerName}>
          <input value={form.ownerName} readOnly className={`${inputClasses({ valid: !!form.ownerName })} bg-slate-50`} />
        </Field>
        <Field label="Surname" valid={!!form.ownerSurname}>
          <input value={form.ownerSurname} readOnly className={`${inputClasses({ valid: !!form.ownerSurname })} bg-slate-50`} />
        </Field>
        <Field label="Email" valid={!!form.ownerEmail}>
          <input value={form.ownerEmail} readOnly className={`${inputClasses({ valid: !!form.ownerEmail })} bg-slate-50`} />
        </Field>
        <Field label="Contact Number">
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1 rounded-full border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm text-slate-600">
              🇿🇦 {OWNER_PROFILE.dialCode}
            </span>
            <div className="relative flex-1">
              <input value={form.ownerPhone} readOnly className={`${inputClasses({ valid: !!form.ownerPhone })} bg-slate-50`} />
              {!!form.ownerPhone && (
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#34D399]">
                  <Check className="h-4 w-4" strokeWidth={3} />
                </span>
              )}
            </div>
          </div>
        </Field>
      </div>
    </div>

    {/* Additional verified owner profiles linked to the business (REQ-7.2).
        Rendered as read-only "Owner n — Verified" cards. Each carries a
        "Remove from franchise" action that unlinks the owner from THIS franchise
        only — the EasyEats account is never deleted (REQ-7.6/7.8). */}
    {(verifiedOwners || []).map((vo, i) => {
      const name = vo?.name ?? vo?.firstName ?? "";
      const surname = vo?.surname ?? vo?.lastName ?? "";
      const email = vo?.email ?? "";
      const phone = stripDialCode(vo?.phone ?? vo?.phoneNumber ?? "");
      const canRemove = !!removeVerifiedOwner && vo?.id != null;
      return (
        <div
          key={vo?.id ?? vo?.email ?? i}
          data-testid="verified-owner-card"
          className="space-y-4 rounded-xl border border-slate-200 p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold text-slate-700">
                Owner {i + 2} — Verified
              </p>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2 py-0.5 text-xs font-medium text-[#047857]">
                <Check className="h-3 w-3" strokeWidth={3} /> Verified
              </span>
            </div>
            {canRemove && (
              <button
                type="button"
                onClick={() => removeVerifiedOwner(vo.id)}
                className="text-xs font-medium text-[#B91C1C] hover:underline"
              >
                Remove from franchise
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="Name" valid={!!name}>
              <input value={name} readOnly className={`${inputClasses({ valid: !!name })} bg-slate-50`} />
            </Field>
            <Field label="Surname" valid={!!surname}>
              <input value={surname} readOnly className={`${inputClasses({ valid: !!surname })} bg-slate-50`} />
            </Field>
            <Field label="Email" valid={!!email}>
              <input value={email} readOnly className={`${inputClasses({ valid: !!email })} bg-slate-50`} />
            </Field>
            <Field label="Contact Number">
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1 rounded-full border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm text-slate-600">
                  🇿🇦 {OWNER_PROFILE.dialCode}
                </span>
                <div className="relative flex-1">
                  <input value={phone} readOnly className={`${inputClasses({ valid: !!phone })} bg-slate-50`} />
                </div>
              </div>
            </Field>
          </div>
        </div>
      );
    })}

    <div className="max-w-[48%]">
      <Field label="Number of owners" required error={errors.numberOfOwners} valid={!!form.numberOfOwners}>
        <select
          value={form.numberOfOwners}
          onChange={(e) => setNumberOfOwners(e.target.value)}
          className={inputClasses({ valid: !!form.numberOfOwners, invalid: !!errors.numberOfOwners })}
        >
          <option value="">Select</option>
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <option key={n} value={String(n)}>
              {n}
            </option>
          ))}
        </select>
      </Field>
    </div>

    {form.additionalOwners.length > 0 && (
      <div className="space-y-5 pt-2">
        <SectionLabel>ADDITIONAL OWNERS</SectionLabel>
        {form.additionalOwners.map((o, i) => (
          <div key={i} className="space-y-4 rounded-xl border border-slate-200 p-4">
            <div className="flex items-start justify-between">
              <p className="text-sm font-semibold text-slate-700">Owner {i + 2}</p>
              {/*
                "Remove from franchise" drops this owner's association with the
                new franchise only. It never deletes the owner's EasyEats
                account; the association drop + its audit-log entry are completed
                on the backend when the create/reapply endpoint runs.
              */}
              <button
                type="button"
                onClick={() => removeOwner(i)}
                className="text-xs font-medium text-[#B91C1C] hover:underline"
              >
                Remove from franchise
              </button>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Field label="Name" required error={errors[`owner_${i}_name`]} valid={!!o.name && !errors[`owner_${i}_name`]}>
                <input
                  value={o.name}
                  onChange={(e) => setOwnerField(i, "name", e.target.value)}
                  className={inputClasses({ valid: !!o.name && !errors[`owner_${i}_name`], invalid: !!errors[`owner_${i}_name`] })}
                />
              </Field>
              <Field label="Surname" required error={errors[`owner_${i}_surname`]} valid={!!o.surname && !errors[`owner_${i}_surname`]}>
                <input
                  value={o.surname}
                  onChange={(e) => setOwnerField(i, "surname", e.target.value)}
                  className={inputClasses({ valid: !!o.surname && !errors[`owner_${i}_surname`], invalid: !!errors[`owner_${i}_surname`] })}
                />
              </Field>
              <Field label="Email" required error={errors[`owner_${i}_email`]} valid={!!o.email && !errors[`owner_${i}_email`]}>
                <input
                  type="email"
                  value={o.email}
                  onChange={(e) => setOwnerField(i, "email", e.target.value)}
                  className={inputClasses({ valid: !!o.email && !errors[`owner_${i}_email`], invalid: !!errors[`owner_${i}_email`] })}
                />
              </Field>
              <Field label="Contact Number" required error={errors[`owner_${i}_phone`]} valid={!!o.phone && !errors[`owner_${i}_phone`]}>
                <div className="flex items-center gap-2">
                  <span className="flex items-center gap-1 rounded-full border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm text-slate-600">
                    🇿🇦 {OWNER_PROFILE.dialCode}
                  </span>
                  <div className="relative flex-1">
                    <input
                      value={o.phone}
                      onChange={(e) => setOwnerField(i, "phone", e.target.value.replace(/\D/g, ""))}
                      inputMode="numeric"
                      className={inputClasses({ valid: !!o.phone && !errors[`owner_${i}_phone`], invalid: !!errors[`owner_${i}_phone`] })}
                    />
                  </div>
                </div>
              </Field>
            </div>
          </div>
        ))}
      </div>
    )}
  </div>
);

/* ------------------------------- Step 2 ------------------------------- */

const FranchiseDetailsStep = ({ form, set, setVal, setFoodCompliance, errors }) => {
  const hasRegisteredCompany = !!(
    form.registeredCompanyName || form.registeredCompanyAddress
  );

  // Updates one manual company-address part and rebuilds the combined
  // `companyAddress` string (which validation + submit consume), so entering
  // the parts keeps the single address field in sync.
  const setCompanyAddressPart = (key, value) => {
    setVal(key, value);
    const parts = {
      companyStreet: form.companyStreet,
      companySuburb: form.companySuburb,
      companyCity: form.companyCity,
      companyProvince: form.companyProvince,
      companyPostalCode: form.companyPostalCode,
      [key]: value,
    };
    const combined = [
      parts.companyStreet,
      parts.companySuburb,
      parts.companyCity,
      parts.companyProvince,
      parts.companyPostalCode,
    ]
      .map((p) => (p || "").trim())
      .filter(Boolean)
      .join(", ");
    setVal("companyAddress", combined);
  };

  return (
  <div className="space-y-6">
    <SectionLabel>RESTAURANT INFORMATION</SectionLabel>

    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <Field label="Name of restaurant" required error={errors.restaurantName} valid={!!form.restaurantName}>
        <input
          value={form.restaurantName}
          onChange={set("restaurantName")}
          placeholder="e.g. Itani's Kitchen — Fourways"
          className={inputClasses({ valid: !!form.restaurantName, invalid: !!errors.restaurantName })}
        />
      </Field>
      <Field label="Type of food" required error={errors.foodType}>
        <select
          value={form.foodType}
          onChange={set("foodType")}
          className={inputClasses({ valid: !!form.foodType, invalid: !!errors.foodType })}
        >
          <option value="">Select type</option>
          {FOOD_TYPES.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </Field>
    </div>

    <Field label="Alcohol service" required>
      <div className="flex gap-3">
        <Radio active={form.alcoholService === "alcohol"} onClick={() => setVal("alcoholService", "alcohol")} label="Alcohol" />
        <Radio active={form.alcoholService === "non-alcohol"} onClick={() => setVal("alcoholService", "non-alcohol")} label="Non-alcohol" />
      </div>
    </Field>

    <Field label="Food compliance" required error={errors.foodCompliance}>
      <div className="flex gap-3">
        <Radio active={form.foodCompliance === "Halal"} onClick={() => setFoodCompliance("Halal")} label="Halal" />
        <Radio active={form.foodCompliance === "Non-Halal"} onClick={() => setFoodCompliance("Non-Halal")} label="Non-Halal" />
      </div>
    </Field>

    {!form.useManualAddress ? (
      <Field label="Street address" required error={errors.addressSearch} valid={!!form.addressSearch}>
        <GoogleAddressInput
          apiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY}
          defaultValue={form.addressSearch}
          onSelect={(place) => {
            const comps = place?.addressComponents || [];
            const get = (type) => comps.find((c) => c.types?.includes(type))?.longText || "";
            const getShort = (type) => comps.find((c) => c.types?.includes(type))?.shortText || "";

            const streetNumber = get("street_number");
            const route = get("route");
            const suburb = get("sublocality") || get("sublocality_level_1") || get("neighborhood");
            const city = get("locality") || get("administrative_area_level_2");
            const province = getShort("administrative_area_level_1") || get("administrative_area_level_1");
            const postal = get("postal_code");
            const street = [streetNumber, route].filter(Boolean).join(" ");

            // Persist both the display string and the parsed components so the
            // review/submit steps have structured address data.
            setVal("addressSearch", place?.formattedAddress || street || form.addressSearch);
            if (street) setVal("street", street);
            if (suburb) setVal("suburb", suburb);
            if (city) setVal("city", city);
            if (province) setVal("province", province);
            if (postal) setVal("postalCode", postal);

            // EES-2118: capture the coordinates of the chosen suggestion. A Google
            // geometry.location exposes lat/lng as functions. Without this, a picked
            // address was saved with no coordinates and the franchise never appeared in
            // WhatsApp location-based discovery.
            const loc = place?.geometry?.location || place?.location || null;
            const lat = typeof loc?.lat === "function" ? loc.lat() : loc?.lat;
            const lng = typeof loc?.lng === "function" ? loc.lng() : loc?.lng;
            if (lat != null && lng != null) {
              setVal("latitude", String(lat));
              setVal("longitude", String(lng));
            }
          }}
        />
        <button
          type="button"
          onClick={() => {
            // Switching to manual entry invalidates the picked coordinates; clear them so a
            // stale lat/lon from a previous search can't be submitted with a hand-typed address.
            setVal("latitude", "");
            setVal("longitude", "");
            setVal("useManualAddress", true);
          }}
          className="mt-2 text-sm font-medium text-[#2563EB] hover:underline"
        >
          Enter address manually
        </button>
      </Field>
    ) : (
      <div className="space-y-4">
        <Field label="Street address" required error={errors.street} valid={!!form.street}>
          <input value={form.street} onChange={set("street")} className={inputClasses({ valid: !!form.street, invalid: !!errors.street })} />
        </Field>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field label="Suburb">
            <input value={form.suburb} onChange={set("suburb")} className={inputClasses({})} />
          </Field>
          <Field label="City" required error={errors.city} valid={!!form.city}>
            <input value={form.city} onChange={set("city")} className={inputClasses({ valid: !!form.city, invalid: !!errors.city })} />
          </Field>
          <Field label="Province">
            <input value={form.province} onChange={set("province")} className={inputClasses({})} />
          </Field>
          <Field label="Postal code" required error={errors.postalCode} valid={!!form.postalCode}>
            <input value={form.postalCode} onChange={set("postalCode")} className={inputClasses({ valid: !!form.postalCode, invalid: !!errors.postalCode })} />
          </Field>
        </div>
        <button
          type="button"
          onClick={() => setVal("useManualAddress", false)}
          className="text-sm font-medium text-[#2563EB] hover:underline"
        >
          Search for address instead
        </button>
      </div>
    )}

    <div className="space-y-4">
      <SectionLabel>COMPANY INFORMATION</SectionLabel>

      {hasRegisteredCompany ? (
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={form.sameAsCompany}
            onChange={(e) => {
              const checked = e.target.checked;
              setVal("sameAsCompany", checked);
              if (checked) {
                setVal("companyName", form.registeredCompanyName || "");
                setVal("companyAddress", form.registeredCompanyAddress || "");
                // Also populate the Business Details fields from the registered
                // company. Documents are intentionally NOT pre-filled — the user
                // must upload them again.
                if (form.registeredBusinessLicense)
                  setVal("registrationNumber", form.registeredBusinessLicense);
                if (form.registeredTaxNumber)
                  setVal("taxNumber", form.registeredTaxNumber);
                if (form.registeredAlcoholLicense)
                  setVal("alcoholLicense", form.registeredAlcoholLicense);

                // Populate banking details from the registered company.
                if (form.registeredBankName) {
                  if (BANK_OPTIONS.includes(form.registeredBankName)) {
                    setVal("bankName", form.registeredBankName);
                    setVal("otherBankName", "");
                  } else {
                    setVal("bankName", "Other");
                    setVal("otherBankName", form.registeredBankName);
                  }
                }
                if (form.registeredBankAccountNumber)
                  setVal("accountNumber", form.registeredBankAccountNumber);
                if (form.registeredBankBranchCode)
                  setVal("branchCode", form.registeredBankBranchCode);
                if (form.registeredBankAccountType) {
                  const t = form.registeredBankAccountType.toLowerCase();
                  setVal(
                    "accountType",
                    ["cheque", "savings", "transmission"].includes(t)
                      ? t
                      : "savings"
                  );
                }
              } else {
                // Unticking clears the company fields the checkbox populated so
                // the owner can enter their own values from a clean state.
                setVal("companyName", "");
                setVal("companyAddress", "");
              }
            }}
            className="h-4 w-4 rounded border-slate-300"
          />
          Same as registered company
        </label>
      ) : (
        <div className="flex items-start gap-2 rounded-xl bg-blue-50 px-4 py-3 text-sm text-slate-600">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
          <span>
            No registered company found on your profile. Please enter your
            company details below.
          </span>
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field label="Company name" required error={errors.companyName} valid={!!form.companyName}>
          <input value={form.companyName} onChange={set("companyName")} className={inputClasses({ valid: !!form.companyName, invalid: !!errors.companyName })} />
        </Field>
        <Field label="Address of the company" required error={errors.companyAddress} valid={!!form.companyAddress}>
          {!form.useManualCompanyAddress ? (
            <>
              <GoogleAddressInput
                apiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY}
                defaultValue={form.companyAddress}
                onSelect={(place) => {
                  const addr =
                    place?.formattedAddress ||
                    place?.name ||
                    "";
                  if (addr) setVal("companyAddress", addr);
                }}
              />
              <button
                type="button"
                onClick={() => setVal("useManualCompanyAddress", true)}
                className="mt-2 text-sm font-medium text-[#2563EB] hover:underline"
              >
                Enter address manually
              </button>
            </>
          ) : (
            <div className="space-y-4">
              <Field label="Street address" required error={errors.companyStreet} valid={!!form.companyStreet}>
                <input
                  value={form.companyStreet}
                  onChange={(e) => setCompanyAddressPart("companyStreet", e.target.value)}
                  className={inputClasses({ valid: !!form.companyStreet, invalid: !!errors.companyStreet })}
                />
              </Field>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Field label="Suburb">
                  <input
                    value={form.companySuburb}
                    onChange={(e) => setCompanyAddressPart("companySuburb", e.target.value)}
                    className={inputClasses({})}
                  />
                </Field>
                <Field label="City" required error={errors.companyCity} valid={!!form.companyCity}>
                  <input
                    value={form.companyCity}
                    onChange={(e) => setCompanyAddressPart("companyCity", e.target.value)}
                    className={inputClasses({ valid: !!form.companyCity, invalid: !!errors.companyCity })}
                  />
                </Field>
                <Field label="Province">
                  <input
                    value={form.companyProvince}
                    onChange={(e) => setCompanyAddressPart("companyProvince", e.target.value)}
                    className={inputClasses({})}
                  />
                </Field>
                <Field label="Postal code" required error={errors.companyPostalCode} valid={!!form.companyPostalCode}>
                  <input
                    value={form.companyPostalCode}
                    onChange={(e) => setCompanyAddressPart("companyPostalCode", e.target.value)}
                    className={inputClasses({ valid: !!form.companyPostalCode, invalid: !!errors.companyPostalCode })}
                  />
                </Field>
              </div>
              <button
                type="button"
                onClick={() => setVal("useManualCompanyAddress", false)}
                className="text-sm font-medium text-[#2563EB] hover:underline"
              >
                Search for address instead
              </button>
            </div>
          )}
        </Field>
      </div>
    </div>
  </div>
  );
};

/* ------------------------------- Step 3 ------------------------------- */

const BusinessDetailsStep = ({ form, set, setVal, errors }) => {
  const alcoholDisabled = form.alcoholService !== "alcohol";

  // Validates a picked file (PDF + ≤10MB) then stores it, or surfaces an error
  // under the matching `__err_<key>` field.
  const pickFile = (key) => (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== "application/pdf") {
      setVal(key, null);
      e.target.value = "";
      setVal(`__err_${key}`, MSG.pdfOnly);
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setVal(key, null);
      e.target.value = "";
      setVal(`__err_${key}`, MSG.fileTooLarge);
      return;
    }
    // Defensive: only accept files that pass the pure predicate (PDF ≤10MB).
    if (!isDocumentAccepted(file)) {
      setVal(key, null);
      e.target.value = "";
      setVal(`__err_${key}`, MSG.pdfOnly);
      return;
    }
    setVal(`__err_${key}`, "");
    setVal(key, file);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field label="Company registration number" required error={errors.registrationNumber} valid={!!form.registrationNumber && !errors.registrationNumber}>
          <input value={form.registrationNumber} onChange={set("registrationNumber")} placeholder="2024/123456/07" className={inputClasses({ valid: !!form.registrationNumber && !errors.registrationNumber, invalid: !!errors.registrationNumber })} />
        </Field>
        <Field label="Tax number" error={errors.taxNumber} valid={!!form.taxNumber && !errors.taxNumber} hint="Optional">
          <input value={form.taxNumber} onChange={set("taxNumber")} placeholder="10-digit tax number (optional)" className={inputClasses({ valid: !!form.taxNumber && !errors.taxNumber, invalid: !!errors.taxNumber })} />
        </Field>
      </div>

      <Field
        label="Alcohol license"
        required={!alcoholDisabled}
        error={errors.alcoholLicense}
        valid={!alcoholDisabled && !!form.alcoholLicense}
        hint={alcoholDisabled ? "Not required for non-alcohol service." : undefined}
      >
        <input
          value={form.alcoholLicense}
          onChange={set("alcoholLicense")}
          disabled={alcoholDisabled}
          placeholder="Example: GPL/LIQ/2024/001234"
          className={`${inputClasses({ valid: !alcoholDisabled && !!form.alcoholLicense, invalid: !!errors.alcoholLicense })} ${alcoholDisabled ? "cursor-not-allowed bg-slate-50 text-slate-400" : ""}`}
        />
      </Field>

      <SectionLabel>BANKING DETAILS</SectionLabel>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field label="Name of bank" required error={errors.bankName} valid={!!form.bankName && form.bankName !== "Other"}>
          <select
            value={form.bankName}
            onChange={(e) => {
              const bank = e.target.value;
              setVal("bankName", bank);
              // Auto-fill the universal branch code for the selected bank.
              const rule = BANK_RULES[bank];
              setVal("branchCode", rule ? rule.branch : "");
              if (bank !== "Other") setVal("otherBankName", "");
            }}
            className={inputClasses({ valid: !!form.bankName && form.bankName !== "Other", invalid: !!errors.bankName })}
          >
            <option value="">Select bank</option>
            {BANK_OPTIONS.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>
        </Field>
        <Field label="Account number" required error={errors.accountNumber} valid={!!form.accountNumber && !errors.accountNumber}>
          <input
            value={form.accountNumber}
            onChange={(e) => {
              const rule = BANK_RULES[form.bankName];
              const max = rule ? rule.max : 13;
              setVal("accountNumber", e.target.value.replace(/\D/g, "").slice(0, max));
            }}
            inputMode="numeric"
            className={inputClasses({ valid: !!form.accountNumber && !errors.accountNumber, invalid: !!errors.accountNumber })}
          />
        </Field>
      </div>

      {form.bankName === "Other" && (
        <Field label="Enter bank name" required error={errors.otherBankName} valid={!!form.otherBankName}>
          <input value={form.otherBankName} onChange={set("otherBankName")} className={inputClasses({ valid: !!form.otherBankName, invalid: !!errors.otherBankName })} />
        </Field>
      )}

      <div className="max-w-[48%]">
        <Field
          label="Branch code"
          required
          error={errors.branchCode}
          valid={!!form.branchCode && !errors.branchCode}
          hint={
            BANK_RULES[form.bankName]
              ? "Auto-filled for the selected bank."
              : undefined
          }
        >
          <input
            value={form.branchCode}
            onChange={(e) => setVal("branchCode", e.target.value.replace(/\D/g, ""))}
            inputMode="numeric"
            readOnly={!!BANK_RULES[form.bankName]}
            className={`${inputClasses({ valid: !!form.branchCode && !errors.branchCode, invalid: !!errors.branchCode })} ${BANK_RULES[form.bankName] ? "bg-slate-50" : ""}`}
          />
        </Field>
      </div>

      <Field label="Account type" required error={errors.accountType} valid={!!form.accountType && !errors.accountType}>
        {/* FR-020: approved business account-type labels in a dropdown. The
            displayed label is the business label; the stored value stays the
            canonical lowercase cheque/savings/transmission so validation, the
            submission payload, and the review summary are unaffected. */}
        <select
          value={form.accountType}
          onChange={(e) => setVal("accountType", e.target.value)}
          className={inputClasses({ valid: !!form.accountType && !errors.accountType, invalid: !!errors.accountType })}
        >
          <option value="cheque">Business Current / Cheque</option>
          <option value="savings">Business Savings</option>
          <option value="transmission">Business Transmission</option>
        </select>
      </Field>

      <SectionLabel>DOCUMENTS</SectionLabel>

      {/* Food compliance certificate — the required document (REQ-8.7). */}
      <DocUpload
        title="Food compliance certificate"
        required
        file={form.foodComplianceFile}
        error={form.__err_foodComplianceFile || errors.foodComplianceFile}
        onPick={pickFile("foodComplianceFile")}
        onRemove={() => setVal("foodComplianceFile", null)}
      />

      {/* Halal certificate — shown and required only when the restaurant is
          Halal (Section 4.5.4 / Req 2.1, 2.2, 3.1). */}
      {isHalalSelected(form) && (
        <DocUpload
          title="Halal certificate"
          required
          file={form.halalCertificateFile}
          error={form.__err_halalCertificateFile || errors.halalCertificateFile}
          onPick={pickFile("halalCertificateFile")}
          onRemove={() => setVal("halalCertificateFile", null)}
        />
      )}

      {/* Optional supporting documents */}
      <DocUpload
        title="Business license (optional)"
        file={form.businessLicenseFile}
        error={form.__err_businessLicenseFile || errors.businessLicenseFile}
        onPick={pickFile("businessLicenseFile")}
        onRemove={() => setVal("businessLicenseFile", null)}
      />

      <DocUpload
        title="Tax document (optional)"
        file={form.taxFile}
        error={form.__err_taxFile || errors.taxFile}
        onPick={pickFile("taxFile")}
        onRemove={() => setVal("taxFile", null)}
      />

      <DocUpload
        title="ID document (optional)"
        file={form.idFile}
        error={form.__err_idFile || errors.idFile}
        onPick={pickFile("idFile")}
        onRemove={() => setVal("idFile", null)}
      />

      <DocUpload
        title="Proof of banking (optional)"
        file={form.proofOfBankingFile}
        error={form.__err_proofOfBankingFile || errors.proofOfBankingFile}
        onPick={pickFile("proofOfBankingFile")}
        onRemove={() => setVal("proofOfBankingFile", null)}
      />

      {/* Alcohol license document — required only for alcohol service */}
      {!alcoholDisabled && (
        <DocUpload
          title="Alcohol license document"
          required
          file={form.alcoholLicenseFile}
          error={form.__err_alcoholLicenseFile || errors.alcoholLicenseFile}
          onPick={pickFile("alcoholLicenseFile")}
          onRemove={() => setVal("alcoholLicenseFile", null)}
        />
      )}
    </div>
  );
};

/* Reusable PDF drop-zone + selected-file chip used for every required document. */
const DocUpload = ({ title, required, file, error, onPick, onRemove }) => (
  <div className="space-y-2">
    <label className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-6 text-center transition-colors hover:border-[#2563EB] ${error ? "border-[#F87171]" : "border-slate-300"}`}>
      <UploadCloud className="h-6 w-6 text-slate-400" />
      <span className="text-sm font-semibold text-slate-700">
        {title} {required && <span className="text-[#EF4444]">*</span>}
      </span>
      <span className="text-xs text-slate-500">
        PDF only • Max 10MB • Drag and drop or{" "}
        <span className="font-semibold text-[#2563EB]">browse files</span>
      </span>
      <input type="file" accept="application/pdf" onChange={onPick} className="hidden" />
    </label>
    {error && <p role="alert" className="text-xs font-medium text-[#B91C1C]">{error}</p>}
    {file && (
      <div className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-500">
            <FileText className="h-4 w-4" />
          </span>
          <div>
            <p className="text-sm font-medium text-slate-800">{file.name}</p>
            <p className="text-xs text-slate-400">{(file.size / 1024).toFixed(1)} KB</p>
          </div>
        </div>
        <button type="button" onClick={onRemove} className="text-slate-400 hover:text-slate-600" aria-label={`Remove ${title}`}>
          <X className="h-4 w-4" />
        </button>
      </div>
    )}
  </div>
);

/* ------------------------------- Step 4 ------------------------------- */

const ReviewStep = ({ form, bankLabel, isDuplicate }) => {
  const address = form.useManualAddress
    ? [form.street, form.suburb, form.city, form.province, form.postalCode].filter(Boolean).join(", ")
    : form.addressSearch;

  const franchise = [
    ["Restaurant", form.restaurantName || "—"],
    ["Type of food", form.foodType || "—"],
    ["Food compliance", form.foodCompliance || "—"],
    ["Alcohol service", form.alcoholService === "alcohol" ? "Alcohol" : "Non-alcohol"],
    ["Street address", address || "—"],
    ["Company name", form.companyName || "—"],
    ["Company address", form.companyAddress || "—"],
  ];

  const ownerRows = [
    ["Number of owners", form.numberOfOwners || "—"],
    ...form.additionalOwners.map((o, i) => [
      `Owner ${i + 2}`,
      [`${o.name} ${o.surname}`.trim(), o.email, o.phone && `${OWNER_PROFILE.dialCode}${o.phone}`]
        .filter(Boolean)
        .join(" · ") || "—",
    ]),
  ];
  const business = [
    ["Registration number", form.registrationNumber || "—"],
    ["Tax number", form.taxNumber || "—"],
    ["Alcohol license", form.alcoholLicense || "—"],
    ["Bank", bankLabel || "—"],
    ["Account number", form.accountNumber || "—"],
    ["Account type", form.accountType ? form.accountType.charAt(0).toUpperCase() + form.accountType.slice(1) : "—"],
    ["Branch code", form.branchCode || "—"],
  ];

  const documents = [
    ["Business license", form.businessLicenseFile?.name || "—"],
    ["Tax document", form.taxFile?.name || "—"],
    ["ID document", form.idFile?.name || "—"],
    ["Proof of banking", form.proofOfBankingFile?.name || "—"],
    ["Food compliance certificate", form.foodComplianceFile?.name || "—"],
    // Halal certificate row only when the restaurant is Halal (Req 6.1/6.2).
    ...(isHalalSelected(form)
      ? [["Halal certificate", form.halalCertificateFile?.name || "—"]]
      : []),
    ["Alcohol license document", form.alcoholLicenseFile?.name || "—"],
  ];

  return (
    <div className="space-y-5">
      {isDuplicate && (
        <div className="flex items-start gap-2 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-sm text-[#B45309]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{MSG.duplicate}</span>
        </div>
      )}
      <ReviewCard title="Owner Details" rows={ownerRows} />
      <ReviewCard rows={franchise} />
      <ReviewCard title="Business Details" rows={business} />
      <ReviewCard title="Required Documents" rows={documents} />
    </div>
  );
};

const ReviewCard = ({ title, rows }) => (
  <div className="rounded-2xl border border-slate-200 p-5">
    {title && <h4 className="mb-3 text-base font-bold text-slate-900">{title}</h4>}
    <div className="divide-y divide-slate-100">
      {rows.map(([k, v]) => (
        <div key={k} className="grid grid-cols-3 gap-4 py-2.5">
          <span className="col-span-1 text-xs font-semibold uppercase tracking-wide text-slate-400">{k}</span>
          <span className="col-span-2 text-sm text-slate-800">{v}</span>
        </div>
      ))}
    </div>
  </div>
);

/* ------------------------------ Success ------------------------------ */

// Success screen showing ONLY the reference message, the Jira explainer, and a
// "Done" action — no "View next steps" element (REQ-10.5/10.6).
const SuccessScreen = ({ reference, onDone }) => (
  <div className="flex flex-col items-center px-8 py-10 text-center">
    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#ECFDF5] text-[#10B981]">
      <CheckCircle2 className="h-9 w-9" />
    </div>
    <h3 className="mt-5 text-2xl font-bold text-slate-900">Application submitted</h3>
    <p className="mt-3 max-w-md text-sm text-slate-600">
      Your franchise has been submitted for review. Reference:{" "}
      <span className="font-semibold text-slate-900">{reference}</span>. You will
      be notified once it is approved. It will not be active until then.
    </p>
    <p className="mt-3 max-w-md text-sm text-slate-500">
      Our admin team has been notified via Jira with all your submitted
      information and documents.
    </p>
    <Button onClick={onDone} className="mt-6 rounded-full bg-[#2563EB] px-8 hover:bg-[#1D4ED8]">
      Done
    </Button>
  </div>
);

/* ------------------------------- Footer ------------------------------- */

const Footer = ({ step, confirmed, setConfirmed, agreedTerms, setAgreedTerms, submitting, canSubmit, onCancel, onBack, onNext, onSubmit }) => {
  const isReview = step === STEPS.length - 1;
  return (
    <div className="space-y-4 border-t border-slate-100 px-6 py-5 sm:px-8">
      {isReview && (
        <>
          <label className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            I confirm the information provided is accurate and complete.
          </label>
          <label className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={agreedTerms}
              onChange={(e) => setAgreedTerms(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            <span>
              I have read and agree to the{" "}
              <a
                href="/terms-and-conditions"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[#2563EB] underline"
              >
                Terms and Conditions
              </a>
              .
            </span>
          </label>
        </>
      )}
      <div className="flex items-center justify-between">
        <Button variant="outline" onClick={onCancel} disabled={submitting} className="rounded-full border-[#2563EB] px-6 text-[#2563EB] hover:bg-blue-50 hover:text-[#1D4ED8]">
          Cancel
        </Button>
        <div className="flex gap-3">
          {step > 0 && (
            <Button variant="outline" onClick={onBack} disabled={submitting} className="rounded-full border-[#2563EB] px-6 text-[#2563EB] hover:bg-blue-50 hover:text-[#1D4ED8]">
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
          )}
          {!isReview ? (
            <Button onClick={onNext} className="rounded-full bg-[#2563EB] px-6 hover:bg-[#1D4ED8]">
              Next <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button onClick={onSubmit} disabled={!canSubmit || submitting} className="rounded-full bg-[#2563EB] px-8 hover:bg-[#1D4ED8] disabled:opacity-50">
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Submitting…
                </>
              ) : (
                "Submit"
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

/* ------------------------------- Shared ------------------------------- */

const SectionLabel = ({ children }) => (
  <p className="text-xs font-bold uppercase tracking-wide text-slate-400">{children}</p>
);

const Radio = ({ active, onClick, label }) => (
  <button
    type="button"
    role="radio"
    aria-checked={active}
    onClick={onClick}
    className={`flex items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-medium transition-colors ${
      active ? "border-[#2563EB] bg-blue-50 text-[#1D4ED8]" : "border-slate-300 bg-white text-slate-600 hover:border-slate-400"
    }`}
  >
    <span className={`flex h-4 w-4 items-center justify-center rounded-full border ${active ? "border-[#2563EB]" : "border-slate-400"}`}>
      {active && <span className="h-2 w-2 rounded-full bg-[#2563EB]" />}
    </span>
    {label}
  </button>
);
