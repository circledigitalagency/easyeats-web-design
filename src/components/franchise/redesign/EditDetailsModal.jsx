import { useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "../../ui/dialog";
import { Button } from "../../ui/button";
import { ConfirmDialog } from "./primitives";
import { FOOD_TYPES } from "./franchiseData";

// EditDetailsModal — the "✎ Edit" entry point for an ACTIVE franchise
// (FR-598/599/600, REQ-3.1/3.2/3.4/3.5/3.8). It edits franchise details
// (name, food type, alcohol service, address) and business details (company,
// registration/tax, banking) using the same fields captured at registration.
// Owner details are read-only (REQ-3.3). The Operating Hours editor stays a
// separate action on the list (REQ-3.8). On Save the parent PUTs the payload
// to /api/franchises/{id} (updateActiveFranchise) and refreshes the list +
// last-updated timestamp (REQ-3.5/3.6/12.5).
//
// This is a minimal, wiring-focused edit form: it maps directly onto the
// existing FranchiseDto fields the backend `updateActiveFranchise` consumes and
// reuses the same validation rules the wizard applies for the touched fields.

const inputClasses = (invalid) =>
  `w-full rounded-lg border px-3 py-2 text-sm text-slate-800 outline-none transition-colors ${
    invalid
      ? "border-[#F87171] focus:border-[#F87171]"
      : "border-slate-200 focus:border-[#2563EB]"
  }`;

const Field = ({ label, children, error, required }) => (
  <label className="block">
    <span className="mb-1 block text-sm font-medium text-slate-700">
      {label}
      {required && <span className="text-[#B91C1C]"> *</span>}
    </span>
    {children}
    {error && <span className="mt-1 block text-xs text-[#B91C1C]">{error}</span>}
  </label>
);

// Builds the initial form model from a franchise detail payload. Accepts both
// the redesigned list row shape and the raw /api/franchises/{id} detail shape.
const initialFromFranchise = (detail = {}) => {
  const cd = detail.companyDetails || detail.company_details || {};
  const bd = detail.bankDetails || detail.bank_details || {};
  return {
    name: detail.name || "",
    foodType: detail.food_type || detail.foodType || "",
    alcoholService:
      (detail.alcohol_service || detail.alcoholService || "")
        .toString()
        .toLowerCase()
        .includes("non")
        ? "Non-alcohol"
        : detail.alcohol_service || detail.alcoholService
        ? "Alcohol"
        : "",
    street: detail.street || "",
    suburb: detail.suburb || "",
    city: detail.city || "",
    province: detail.province || "",
    postalCode: detail.postal_code || detail.postalCode || "",
    fullAddress: detail.full_address || detail.address || "",
    companyName: cd.companyName || cd.company_name || "",
    companyAddress: cd.companyFullAddress || cd.company_full_address || "",
    registrationNumber:
      cd.registrationNumber || cd.registration_number || cd.businessLicense || cd.business_license || "",
    taxNumber: cd.taxNumber || cd.tax_number || "",
    alcoholLicense: cd.alcoholLicense || cd.alcohol_license || "",
    bankName: bd.bankName || bd.bank_name || "",
    bankAccountNumber: bd.bankAccountNumber || bd.bank_account_number || "",
    bankAccountType: bd.bankAccountType || bd.bank_account_type || "",
    bankBranchCode: bd.bankBranchCode || bd.bank_branch_code || "",
  };
};

// Maps the edit form back into the FranchiseDto shape the backend expects
// (matches FranchiseMapper.updateEntity field names).
const toFranchiseDto = (form, source = {}) => ({
  // Preserve identity + status; the lifecycle service enforces ACTIVE-only and
  // ignores owner/status changes, but we never send a status to be safe.
  id: source.id,
  name: form.name?.trim(),
  food_type: form.foodType,
  alcohol_service: form.alcoholService,
  street: form.street?.trim(),
  suburb: form.suburb?.trim(),
  city: form.city?.trim(),
  province: form.province?.trim(),
  postal_code: form.postalCode?.trim(),
  full_address: form.fullAddress?.trim() || form.street?.trim(),
  companyDetails: {
    companyName: form.companyName?.trim(),
    companyFullAddress: form.companyAddress?.trim(),
    registrationNumber: form.registrationNumber?.trim(),
    taxNumber: form.taxNumber?.trim(),
    alcoholLicense: form.alcoholLicense?.trim(),
  },
  bankDetails: {
    bankName: form.bankName?.trim(),
    bankAccountNumber: form.bankAccountNumber?.trim(),
    bankAccountType: form.bankAccountType?.trim(),
    bankBranchCode: form.bankBranchCode?.trim(),
  },
});

const validate = (form) => {
  const errors = {};
  if (!form.name?.trim()) errors.name = "Restaurant name is required";
  if (!form.registrationNumber?.trim())
    errors.registrationNumber = "Company registration number is required";
  // Alcohol license required only when alcohol service is selected (REQ-8.4).
  if (form.alcoholService === "Alcohol" && !form.alcoholLicense?.trim())
    errors.alcoholLicense =
      "Alcohol license is required when alcohol service is selected";
  return errors;
};

const EditDetailsModal = ({ open, franchise, detail, owner, onClose, onSave }) => {
  // Prefer the richer detail payload (company/bank) when available, falling
  // back to the list row.
  const seed = useMemo(
    () => initialFromFranchise(detail || franchise || {}),
    [detail, franchise]
  );

  const [form, setForm] = useState(seed);
  const [baseline, setBaseline] = useState(() => JSON.stringify(seed));
  const [saving, setSaving] = useState(false);
  const [showLeave, setShowLeave] = useState(false);
  const [touched, setTouched] = useState(false);

  // Re-seed when the detail arrives (parent fetches it asynchronously).
  useEffect(() => {
    setForm(seed);
    setBaseline(JSON.stringify(seed));
  }, [seed]);

  const errors = useMemo(() => validate(form), [form]);
  const isValid = Object.keys(errors).length === 0;
  const isDirty = JSON.stringify(form) !== baseline;

  const setVal = (key, value) => {
    setTouched(true);
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const requestClose = () => {
    if (isDirty) {
      setShowLeave(true);
      return;
    }
    onClose?.();
  };

  const persist = async () => {
    if (!isValid || saving) return;
    setSaving(true);
    try {
      await Promise.resolve(onSave?.(toFranchiseDto(form, franchise || detail)));
      // Parent closes on success.
    } catch {
      // Backend rejected — keep the form open with entered data (REQ-10.7).
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={(o) => !o && requestClose()}>
        <DialogContent
          className="max-h-[90vh] w-full max-w-[calc(100%-2rem)] overflow-y-auto rounded-2xl border-0 bg-white p-0 shadow-xl sm:max-w-2xl [&>button]:hidden"
          onInteractOutside={(e) => e.preventDefault()}
        >
          <DialogTitle className="sr-only">Edit franchise details</DialogTitle>
          <DialogDescription className="sr-only">
            Edit the details and business information of your active franchise.
          </DialogDescription>

          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Edit franchise details</h2>
              <p className="text-sm text-slate-500">
                Update your franchise and business information. Operating hours are edited separately.
              </p>
            </div>
            <button
              type="button"
              onClick={requestClose}
              className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="space-y-6 px-6 py-5">
            {/* Owner details — read-only (REQ-3.3). */}
            <section>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                Owner (read-only)
              </h3>
              <div className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600">
                {(owner?.name || owner?.firstName || "") +
                  " " +
                  (owner?.surname || owner?.lastName || "")}
                {owner?.email ? ` · ${owner.email}` : ""}
                <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                  Verified
                </span>
              </div>
            </section>

            {/* Franchise details */}
            <section className="space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Franchise details
              </h3>
              <Field label="Restaurant name" error={touched && errors.name} required>
                <input
                  value={form.name}
                  onChange={(e) => setVal("name", e.target.value)}
                  className={inputClasses(touched && !!errors.name)}
                />
              </Field>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Type of food">
                  <select
                    value={form.foodType}
                    onChange={(e) => setVal("foodType", e.target.value)}
                    className={inputClasses(false)}
                  >
                    <option value="">Select…</option>
                    {FOOD_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Alcohol service">
                  <select
                    value={form.alcoholService}
                    onChange={(e) => setVal("alcoholService", e.target.value)}
                    className={inputClasses(false)}
                  >
                    <option value="">Select…</option>
                    <option value="Alcohol">Alcohol</option>
                    <option value="Non-alcohol">Non-alcohol</option>
                  </select>
                </Field>
              </div>
              <Field label="Street address">
                <input
                  value={form.street}
                  onChange={(e) => setVal("street", e.target.value)}
                  className={inputClasses(false)}
                />
              </Field>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Suburb">
                  <input
                    value={form.suburb}
                    onChange={(e) => setVal("suburb", e.target.value)}
                    className={inputClasses(false)}
                  />
                </Field>
                <Field label="City">
                  <input
                    value={form.city}
                    onChange={(e) => setVal("city", e.target.value)}
                    className={inputClasses(false)}
                  />
                </Field>
                <Field label="Province">
                  <input
                    value={form.province}
                    onChange={(e) => setVal("province", e.target.value)}
                    className={inputClasses(false)}
                  />
                </Field>
                <Field label="Postal code">
                  <input
                    value={form.postalCode}
                    onChange={(e) => setVal("postalCode", e.target.value.replace(/\D/g, "").slice(0, 4))}
                    inputMode="numeric"
                    className={inputClasses(false)}
                  />
                </Field>
              </div>
            </section>

            {/* Business details */}
            <section className="space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Business details
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Company name">
                  <input
                    value={form.companyName}
                    onChange={(e) => setVal("companyName", e.target.value)}
                    className={inputClasses(false)}
                  />
                </Field>
                <Field label="Company address">
                  <input
                    value={form.companyAddress}
                    onChange={(e) => setVal("companyAddress", e.target.value)}
                    className={inputClasses(false)}
                  />
                </Field>
                <Field
                  label="Registration number"
                  error={touched && errors.registrationNumber}
                  required
                >
                  <input
                    value={form.registrationNumber}
                    onChange={(e) => setVal("registrationNumber", e.target.value)}
                    className={inputClasses(touched && !!errors.registrationNumber)}
                  />
                </Field>
                <Field label="Tax number">
                  <input
                    value={form.taxNumber}
                    onChange={(e) => setVal("taxNumber", e.target.value)}
                    className={inputClasses(false)}
                  />
                </Field>
                <Field label="Alcohol license" error={touched && errors.alcoholLicense}>
                  <input
                    value={form.alcoholLicense}
                    onChange={(e) => setVal("alcoholLicense", e.target.value)}
                    className={inputClasses(touched && !!errors.alcoholLicense)}
                  />
                </Field>
              </div>

              <h4 className="pt-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                Banking
              </h4>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Bank name">
                  <input
                    value={form.bankName}
                    onChange={(e) => setVal("bankName", e.target.value)}
                    className={inputClasses(false)}
                  />
                </Field>
                <Field label="Account number">
                  <input
                    value={form.bankAccountNumber}
                    onChange={(e) => setVal("bankAccountNumber", e.target.value.replace(/\D/g, ""))}
                    inputMode="numeric"
                    className={inputClasses(false)}
                  />
                </Field>
                <Field label="Branch code">
                  <input
                    value={form.bankBranchCode}
                    onChange={(e) => setVal("bankBranchCode", e.target.value.replace(/\D/g, ""))}
                    inputMode="numeric"
                    className={inputClasses(false)}
                  />
                </Field>
                <Field label="Account type">
                  <select
                    value={form.bankAccountType}
                    onChange={(e) => setVal("bankAccountType", e.target.value)}
                    className={inputClasses(false)}
                  >
                    <option value="">Select…</option>
                    <option value="Cheque">Cheque</option>
                    <option value="Savings">Savings</option>
                    <option value="Transmission">Transmission</option>
                  </select>
                </Field>
              </div>
            </section>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 px-6 py-4">
            <Button
              variant="outline"
              onClick={requestClose}
              className="rounded-full text-sm font-semibold"
            >
              Cancel
            </Button>
            <Button
              onClick={persist}
              disabled={!isValid || saving || !isDirty}
              className="rounded-full bg-[#2563EB] px-6 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={showLeave}
        title="Discard changes?"
        message="You have unsaved changes. Leave without saving?"
        confirmLabel="Leave without saving"
        cancelLabel="Keep editing"
        onConfirm={() => {
          setShowLeave(false);
          onClose?.();
        }}
        onCancel={() => setShowLeave(false)}
      />
    </>
  );
};

export default EditDetailsModal;
