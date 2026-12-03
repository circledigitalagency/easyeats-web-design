import { useEffect, useMemo, useState } from "react";
import { Plus, Pencil, Clock, Mail, Store, RotateCcw } from "lucide-react";
import api from "../../../lib/api";
import { Button } from "../../ui/button";
import StatusBadge from "./StatusBadge";
import AddFranchiseWizard from "./AddFranchiseWizard";
import EditHoursModal from "./EditHoursModal";
import EditDetailsModal from "./EditDetailsModal";
import { ToastProvider, useToasts } from "./primitives";
import {
  STATUS,
  summariseWeekly,
  formatDateTime,
  nextReference,
  hoursCellValue,
  HALAL_DOCUMENT_TYPE,
} from "./franchiseData";

// Maps a raw /api/franchises row into the shape the redesigned list expects.
const mapApiFranchise = (f) => {
  // Prefer the canonical `status` field from the owner-facing DTO
  // (PENDING_REVIEW | ACTIVE | REJECTED). Fall back to the legacy raw
  // operating_status only when the canonical field is absent (pre-Task 3).
  const canonical = (f.status || "").toUpperCase();
  let status;
  if (canonical) {
    status =
      canonical === "ACTIVE"
        ? STATUS.ACTIVE
        : canonical === "REJECTED"
        ? STATUS.REJECTED
        : STATUS.PENDING; // PENDING_REVIEW or anything else
  } else {
    const rawStatus = (f.operating_status || f.operatingStatus || "").toLowerCase();
    status =
      rawStatus === "active" || rawStatus === "open" || rawStatus === "approved"
        ? STATUS.ACTIVE
        : rawStatus === "rejected" || rawStatus === "declined"
        ? STATUS.REJECTED
        : STATUS.PENDING;
  }

  const buildWindow = (o, c) => (o && c ? [{ open: o, close: c }] : []);
  const weekly =
    status === STATUS.ACTIVE
      ? [
          { day: "mon", open: !!f.mon_fri_open, windows: buildWindow(f.mon_fri_open, f.mon_fri_close) },
          { day: "tue", open: !!f.mon_fri_open, windows: buildWindow(f.mon_fri_open, f.mon_fri_close) },
          { day: "wed", open: !!f.mon_fri_open, windows: buildWindow(f.mon_fri_open, f.mon_fri_close) },
          { day: "thu", open: !!f.mon_fri_open, windows: buildWindow(f.mon_fri_open, f.mon_fri_close) },
          { day: "fri", open: !!f.mon_fri_open, windows: buildWindow(f.mon_fri_open, f.mon_fri_close) },
          { day: "sat", open: !!f.saturday_open, windows: buildWindow(f.saturday_open, f.saturday_close) },
          { day: "sun", open: !!f.sunday_open, windows: buildWindow(f.sunday_open, f.sunday_close) },
        ]
      : null;

  // Map the owner-facing list-DTO fields (backend Task 11). The canonical
  // DTO uses camelCase (submissionReference/submittedAt/supersededReference/
  // lastUpdated/ownerEmail); snake_case fallbacks are kept for resilience.
  const reference =
    f.submissionReference ?? f.submission_reference ?? f.reference ?? null;
  const submittedRaw = f.submittedAt ?? f.submitted_at ?? f.submitted_on ?? null;
  const submittedOn = submittedRaw ? formatDateTime(submittedRaw) : null;
  const lastUpdatedRaw =
    f.lastUpdated ?? f.last_updated ?? f.updatedAt ?? f.updated_at ?? null;
  const supersededReference =
    f.supersededReference ?? f.superseded_reference ?? null;
  // The rejection-reason note is addressed to the owner's registered email;
  // the DTO never carries the decline reason itself (REQ-13.4/13.5).
  const email = f.ownerEmail ?? f.owner_email ?? f.email ?? "";

  return {
    id: f.id,
    name: f.name || "Unnamed franchise",
    address:
      f.full_address ||
      [f.street, f.suburb, f.city, f.province, f.postal_code || f.postalCode]
        .filter(Boolean)
        .join(", "),
    email,
    status,
    weekly: weekly && weekly.some((d) => d.windows.length) ? weekly : null,
    special: [],
    lastUpdated: lastUpdatedRaw ? formatDateTime(lastUpdatedRaw) : formatDateTime(),
    reference,
    submittedOn,
    supersededReference,
  };
};

// Extracts the registered company (name + address) from the current user's
// franchises. Handles both camelCase and snake_case shapes and falls back to
// building the address from its parts when a full address isn't provided.
const deriveCompany = (rawFranchises) => {
  for (const f of rawFranchises || []) {
    const cd = f?.companyDetails || f?.company_details;
    if (!cd) continue;

    const name = cd.companyName || cd.company_name || "";
    const address =
      cd.companyFullAddress ||
      cd.company_full_address ||
      [
        cd.companyStreet || cd.company_street,
        cd.companySuburb || cd.company_suburb,
        cd.companyCity || cd.company_city,
        cd.companyProvince || cd.company_province,
        cd.companyPostalCode || cd.company_postal_code,
      ]
        .filter(Boolean)
        .join(", ");

    const businessLicense = cd.businessLicense || cd.business_license || "";
    const taxNumber = cd.taxNumber || cd.tax_number || "";
    const alcoholLicense = cd.alcoholLicense || cd.alcohol_license || "";

    // Bank details live alongside company details on the same franchise.
    const bd = f?.bankDetails || f?.bank_details || {};
    const bankName = bd.bankName || bd.bank_name || "";
    const bankAccountNumber = bd.bankAccountNumber || bd.bank_account_number || "";
    const bankAccountType = bd.bankAccountType || bd.bank_account_type || "";
    const bankBranchCode = bd.bankBranchCode || bd.bank_branch_code || "";

    if (name || address || businessLicense || taxNumber || alcoholLicense || bankName) {
      return {
        companyName: name,
        companyAddress: address,
        businessLicense,
        taxNumber,
        alcoholLicense,
        bankName,
        bankAccountNumber,
        bankAccountType,
        bankBranchCode,
      };
    }
  }
  return null;
};

const FranchiseInner = () => {
  const toast = useToasts();
  const [franchises, setFranchises] = useState([]);
  const [loading, setLoading] = useState(true);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  // Edit franchise details (FR-598): { of: franchiseRow, detail: rawDetail|null }
  const [editingDetails, setEditingDetails] = useState(null);
  const [owner, setOwner] = useState(null);
  const [company, setCompany] = useState(null);
  const [verifiedOwners, setVerifiedOwners] = useState([]);
  // Reapply state: { of: franchiseRow, prefill: ReapplyPrefillDto } when open.
  const [reapply, setReapply] = useState(null);

  const loadOwner = async () => {
    try {
      const res = await api.get("/api/users/me");
      const me = res.data || null;
      setOwner(me);
      // Company details now come directly from /api/users/me (sourced from the
      // owner's franchise on the backend).
      if (me?.companyName || me?.companyAddress) {
        setCompany({
          companyName: me.companyName || "",
          companyAddress: me.companyAddress || "",
          businessLicense: me.businessLicense || "",
          taxNumber: me.taxNumber || "",
          alcoholLicense: me.alcoholLicense || "",
        });
      }
    } catch (err) {
      console.error("Failed to load owner profile.", err);
    }
  };

  const loadFranchises = async () => {
    setLoading(true);
    try {
      const res = await api.get("/api/franchises");
      const raw = res.data || [];
      // Reflect real API data — an empty array renders the empty state.
      setFranchises(raw.map(mapApiFranchise));

      // Fallback: if the owner profile didn't include company details, derive
      // them from a franchise detail (the list endpoint omits companyDetails).
      loadCompanyFromDetail(raw);
    } catch (err) {
      console.error("Failed to load franchises.", err);
      toast.error("We couldn't load your franchises. Please try again.");
      setFranchises([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetches franchise detail(s) to obtain company details when the profile
  // didn't provide them. Tries each franchise until one returns company info.
  const loadCompanyFromDetail = async (rawFranchises) => {
    const ids = (rawFranchises || [])
      .map((f) => f?.id)
      .filter((id) => id != null && !String(id).startsWith("local-"));

    for (const id of ids) {
      try {
        const res = await api.get(`/api/franchises/${id}`);
        const derived = deriveCompany([res.data]);
        if (derived && (derived.companyName || derived.companyAddress || derived.businessLicense)) {
          setCompany((prev) => prev || derived);
          return;
        }
      } catch (err) {
        console.error(`[FRANCHISE] Failed to load detail for ${id}.`, err);
      }
    }
  };

  // Loads the additional verified owner profiles linked to the business. These
  // render as read-only "Owner n — Verified" cards in the wizard (REQ-7.2).
  const loadVerifiedOwners = async () => {
    try {
      const res = await api.get("/api/franchises/owners");
      setVerifiedOwners(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Failed to load verified owners.", err);
      setVerifiedOwners([]);
    }
  };

  useEffect(() => {
    loadFranchises();
    loadOwner();
    loadVerifiedOwners();
  }, []);

  const visible = franchises;

  // Merge the user profile with the registered company derived from franchises.
  const ownerWithCompany = useMemo(() => {
    if (!owner && !company) return null;
    return {
      ...(owner || {}),
      registeredCompanyName: company?.companyName,
      registeredCompanyAddress: company?.companyAddress,
      registeredBusinessLicense: company?.businessLicense,
      registeredTaxNumber: company?.taxNumber,
      registeredAlcoholLicense: company?.alcoholLicense,
      registeredBankName: company?.bankName,
      registeredBankAccountNumber: company?.bankAccountNumber,
      registeredBankAccountType: company?.bankAccountType,
      registeredBankBranchCode: company?.bankBranchCode,
    };
  }, [owner, company]);

  // Uploads one document (PDF) against a franchise; ignored when no file.
  const uploadDocument = async (franchiseId, file, documentType) => {
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    fd.append("documentType", documentType);
    await api.post(`/api/franchises/${franchiseId}/documents`, fd, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  };

  // Uploads the wizard's documents against a franchise (best-effort). Only the
  // Food Compliance certificate is mandatory in the wizard; the rest are
  // optional supporting uploads.
  const uploadDraftDocuments = async (franchiseId, documents) => {
    if (!franchiseId || !documents) return;
    try {
      await uploadDocument(franchiseId, documents.foodCompliance?.file, "FOOD_COMPLIANCE");
      await uploadDocument(franchiseId, documents.businessLicense?.file, "BUSINESS_LICENSE");
      await uploadDocument(franchiseId, documents.tax?.file, "TAX_CERTIFICATE");
      await uploadDocument(franchiseId, documents.identity?.file, "ID_DOCUMENT");
      await uploadDocument(franchiseId, documents.alcohol?.file, "ALCOHOL_LICENSE");
      await uploadDocument(franchiseId, documents.proofOfBanking?.file, "PROOF_OF_BANKING");
      // Halal certificate — only present when the restaurant is Halal; the
      // uploader no-ops on a null file (Req 5.1/5.2).
      await uploadDocument(franchiseId, documents.halal?.file, HALAL_DOCUMENT_TYPE);
    } catch (docErr) {
      console.error("Document upload failed (submission saved).", docErr);
    }
  };

  // Maps the wizard draft into the backend FranchiseSubmissionRequest shape.
  const toSubmissionRequest = (draft) => ({
    restaurantName: draft.name,
    foodType: draft.foodType,
    alcoholService: draft.alcoholService === "alcohol" ? "Alcohol" : "Non-alcohol",
    address: {
      street: draft.street || draft.address || "",
      suburb: draft.suburb || "",
      city: draft.city || "",
      province: draft.province || "",
      postalCode: draft.postalCode || "",
      fullAddress: draft.address || draft.street || "",
      // EES-2118: forward captured coordinates (null when typed manually). The backend
      // geocodes the fullAddress server-side when these are null so the franchise is always
      // discoverable in WhatsApp.
      latitude: draft.latitude != null && draft.latitude !== "" ? Number(draft.latitude) : null,
      longitude: draft.longitude != null && draft.longitude !== "" ? Number(draft.longitude) : null,
    },
    company: {
      companyName: draft.companyName || "",
      companyFullAddress: draft.companyAddress || "",
    },
    registrationNumber: draft.registrationNumber || "",
    taxNumber: draft.taxNumber || "",
    alcoholLicense: draft.alcoholLicense || "",
    banking: {
      bankName: draft.bankName || "",
      bankAccountNumber: draft.accountNumber || "",
      bankAccountType: draft.accountType || "",
      bankBranchCode: draft.branchCode || "",
    },
    numberOfOwners: parseInt(draft.numberOfOwners, 10) || 1,
    additionalOwners: (draft.additionalOwners || []).map((o) => ({
      name: o.name?.trim() || "",
      surname: o.surname?.trim() || "",
      email: o.email?.trim() || "",
      phoneNumber: o.phone ? `+27${o.phone}` : "",
    })),
    removedOwnerIds: draft.removedOwnerIds || [],
    accuracyDeclared: true,
    termsAccepted: true,
  });

  // Submits a brand-new franchise application via POST /api/franchises/submit
  // (or POST /api/franchises/{id}/reapply in reapply mode). Uploads documents,
  // refreshes the list, and returns the server-issued reference for the
  // success screen.
  const handleAdded = async (draft) => {
    const payload = toSubmissionRequest(draft);
    const reapplyId = reapply?.of?.id;
    const url = reapplyId
      ? `/api/franchises/${reapplyId}/reapply`
      : "/api/franchises/submit";

    try {
      const res = await api.post(url, payload);
      const franchiseId = res.data?.franchiseId ?? res.data?.franchise?.id;
      const reference = res.data?.reference || nextReference();

      await uploadDraftDocuments(franchiseId, draft.documents);
      await loadFranchises();
      return reference;
    } catch (err) {
      console.error("Failed to submit franchise.", err);
      toast.error(
        err?.response?.data?.message ||
          "Something went wrong. Your information has been kept — please try again."
      );
      throw err;
    }
  };

  // Reapply on a REJECTED franchise: fetch the /reapply-prefill payload, seed
  // the wizard in reapply mode, and submit via /reapply on completion.
  const handleReapply = async (franchise) => {
    if (!franchise?.id) {
      setReapply({ of: franchise, prefill: null });
      setWizardOpen(true);
      return;
    }
    try {
      const res = await api.get(`/api/franchises/${franchise.id}/reapply-prefill`);
      setReapply({ of: franchise, prefill: res.data || null });
    } catch (err) {
      console.error("Failed to load reapply prefill.", err);
      toast.error(
        err?.response?.data?.message ||
          "We couldn't load your previous application. Please try again."
      );
      setReapply({ of: franchise, prefill: null });
    }
    setWizardOpen(true);
  };

  // Maps the editor's weekly/special model into the backend OperatingHoursDto.
  const toOperatingHoursDto = (weekly, special) => {
    const DAY_ENUM = {
      mon: "MONDAY",
      tue: "TUESDAY",
      wed: "WEDNESDAY",
      thu: "THURSDAY",
      fri: "FRIDAY",
      sat: "SATURDAY",
      sun: "SUNDAY",
    };
    return {
      days: (weekly || []).map((d) => ({
        day: DAY_ENUM[d.day] || String(d.day || "").toUpperCase(),
        open: !!d.open,
        shifts: d.open
          ? (d.windows || []).map((w) => ({ open: w.open, close: w.close }))
          : [],
      })),
      special: (special || []).map((s) => ({
        date: s.date,
        open: !s.closed,
        shifts: s.closed ? [] : [{ open: s.open, close: s.close }],
      })),
    };
  };

  // Persists operating hours for the ACTIVE franchise being edited via
  // PUT /api/franchises/{id}/operating-hours, surfacing backend validation
  // errors, then refreshes the list + last-updated timestamp.
  const handleSaveHours = async ({ weekly, special }) => {
    const id = editing?.id;
    const dto = toOperatingHoursDto(weekly, special);
    try {
      await api.put(`/api/franchises/${id}/operating-hours`, dto);
      // Optimistically reflect the change while the list refresh completes.
      setFranchises((prev) =>
        prev.map((f) =>
          f.id === id ? { ...f, weekly, special, lastUpdated: formatDateTime() } : f
        )
      );
      setEditing(null);
      toast.success("Operating hours updated successfully.");
      await loadFranchises();
    } catch (err) {
      console.error("Failed to save operating hours.", err);
      toast.error(
        err?.response?.data?.message ||
          "Something went wrong. Your information has been kept — please try again."
      );
      // Re-throw so the modal can keep the editor open with the entered data.
      throw err;
    }
  };

  // Opens the "✎ Edit" franchise-details form for an ACTIVE franchise
  // (FR-598/599/600, REQ-3). Fetches the franchise detail so company + banking
  // fields pre-populate (the list endpoint omits them); the modal opens
  // immediately and re-seeds once the detail arrives.
  const handleEditDetails = async (franchise) => {
    setEditingDetails({ of: franchise, detail: null });
    if (!franchise?.id || String(franchise.id).startsWith("local-")) return;
    try {
      const res = await api.get(`/api/franchises/${franchise.id}`);
      setEditingDetails({ of: franchise, detail: res.data || null });
    } catch (err) {
      console.error("Failed to load franchise detail for editing.", err);
      // Keep the modal open with whatever the list row provided.
    }
  };

  // Persists edited franchise + business details via PUT /api/franchises/{id}
  // (updateActiveFranchise). The lifecycle service rejects non-ACTIVE edits and
  // leaves owner details / status untouched (REQ-3.11). Refreshes the list +
  // last-updated timestamp on success (REQ-3.5/3.6/12.5).
  const handleSaveDetails = async (dto) => {
    const id = editingDetails?.of?.id;
    try {
      await api.put(`/api/franchises/${id}`, dto);
      setEditingDetails(null);
      toast.success("Franchise details updated successfully.");
      await loadFranchises();
    } catch (err) {
      console.error("Failed to save franchise details.", err);
      toast.error(
        err?.response?.data?.message ||
          "Something went wrong. Your information has been kept — please try again."
      );
      // Re-throw so the modal stays open with the entered data.
      throw err;
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6FB]">
      <div className="mx-auto max-w-[80rem] px-6 py-8">
        <Header onAdd={() => setWizardOpen(true)} />

        <div className="mt-6 rounded-2xl bg-white shadow-sm ring-1 ring-slate-100">
          {loading ? (
            <LoadingState />
          ) : visible.length === 0 ? (
            <EmptyState onAdd={() => setWizardOpen(true)} />
          ) : (
            <FranchiseList
              rows={visible}
              onEdit={(f) => setEditing(f)}
              onEditDetails={handleEditDetails}
              onReapply={handleReapply}
            />
          )}
        </div>
      </div>

      <AddFranchiseWizard
        open={wizardOpen}
        existing={franchises}
        owner={ownerWithCompany}
        verifiedOwners={verifiedOwners}
        reapplyOf={reapply?.of || null}
        reapplyPrefill={reapply?.prefill || null}
        onClose={() => {
          setWizardOpen(false);
          setReapply(null);
        }}
        onSubmit={handleAdded}
      />

      {editing && (
        <EditHoursModal
          open={!!editing}
          franchise={editing}
          onClose={() => setEditing(null)}
          onSave={handleSaveHours}
        />
      )}

      {editingDetails && (
        <EditDetailsModal
          open={!!editingDetails}
          franchise={editingDetails.of}
          detail={editingDetails.detail}
          owner={ownerWithCompany}
          onClose={() => setEditingDetails(null)}
          onSave={handleSaveDetails}
        />
      )}
    </div>
  );
};

// Wrap so toasts are available to the whole feature.
const FranchiseRedesign = () => (
  <ToastProvider>
    <FranchiseInner />
  </ToastProvider>
);

export default FranchiseRedesign;

/* ------------------------------- Header ------------------------------- */

const Header = ({ onAdd }) => (
  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
    <div>
      <h1 className="text-3xl font-bold text-slate-900">My Franchises</h1>
      <p className="mt-1 text-sm text-slate-500">
        Manage your franchises, add new ones, and keep operating hours up to date
      </p>
    </div>
    <Button onClick={onAdd} className="rounded-full bg-[#2563EB] px-6 py-5 text-sm font-semibold hover:bg-[#1D4ED8]">
      <Plus className="h-4 w-4" /> Add New Franchise
    </Button>
  </div>
);

/* --------------------------- List (table + cards) --------------------------- */

const FranchiseList = ({ rows, onEdit, onEditDetails, onReapply }) => (
  <>
    {/* Desktop table (≥ md) */}
    <div className="hidden overflow-x-auto md:block">
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b border-slate-100 text-left">
            {["Restaurant", "Status", "Operating hours", "Last updated", ""].map((h) => (
              <th key={h} className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-400">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((f) => (
            <FranchiseRow
              key={f.id}
              f={f}
              onEdit={onEdit}
              onEditDetails={onEditDetails}
              onReapply={onReapply}
            />
          ))}
        </tbody>
      </table>
    </div>

    {/* Mobile cards (< md) */}
    <div className="divide-y divide-slate-100 md:hidden">
      {rows.map((f) => (
        <FranchiseCard
          key={f.id}
          f={f}
          onEdit={onEdit}
          onEditDetails={onEditDetails}
          onReapply={onReapply}
        />
      ))}
    </div>
  </>
);

// Shared per-status content pieces. Uses the pure hoursCellValue helper so the
// column value is consistent with the property tests (Property 10).
const HoursCell = ({ f }) => {
  const value = hoursCellValue(f);
  if (value === "—")
    return (
      <span data-testid="hours-cell" className="text-sm text-slate-400">
        —
      </span>
    );
  if (value === "Not set yet")
    return (
      <span data-testid="hours-cell" className="text-sm italic text-slate-400">
        Not set yet
      </span>
    );
  return (
    <span data-testid="hours-cell" className="text-sm text-slate-600">
      {value}
    </span>
  );
};

const StatusExtra = ({ f }) => {
  if (f.status === STATUS.PENDING)
    return (
      <div className="mt-2 space-y-0.5 text-sm text-slate-500">
        {f.reference && (
          <p>Ref <span className="font-semibold text-slate-700">{f.reference}</span></p>
        )}
        {f.submittedOn && <p>Submitted {f.submittedOn}</p>}
      </div>
    );
  if (f.status === STATUS.REJECTED)
    return (
      <div className="mt-2 space-y-1">
        <p className="flex items-start gap-1.5 text-sm text-slate-500">
          <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
          The rejection reason has been emailed to {f.email || "the registered address"}.
        </p>
        {f.supersededReference && (
          <p className="text-sm text-slate-500">
            Re-applied as{" "}
            <span className="font-semibold text-slate-700">{f.supersededReference}</span>
          </p>
        )}
      </div>
    );
  return null;
};

// Reapply action shown only for REJECTED franchises. Enabled; opens the wizard
// via the onReapply handler (backend reapply is Task 11).
const ReapplyButton = ({ f, onReapply }) => {
  if (f.status !== STATUS.REJECTED) return null;
  return (
    <Button
      onClick={() => onReapply?.(f)}
      className="rounded-full bg-[#2563EB] text-sm font-semibold text-white hover:bg-[#1D4ED8]"
    >
      <RotateCcw className="h-3.5 w-3.5" /> Reapply
    </Button>
  );
};

// "✎ Edit" franchise-details action, enabled only for ACTIVE franchises
// (FR-598, REQ-3.1). Distinct from "Edit Operating Hours" so the hours editor
// stays separately reachable (REQ-3.8). Disabled with the standard hint for
// PENDING; not shown for REJECTED (which offers Reapply instead).
const EditDetailsButton = ({ f, onEditDetails }) => {
  const disabled = f.status !== STATUS.ACTIVE;
  const hint = f.status === STATUS.PENDING ? "Available once approved" : "";

  return (
    <div className="group relative inline-flex">
      <Button
        variant="outline"
        disabled={disabled}
        onClick={() => !disabled && onEditDetails?.(f)}
        title={hint || undefined}
        className="rounded-full border-[#2563EB] text-sm font-semibold text-[#2563EB] hover:bg-blue-50 hover:text-[#1D4ED8] disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-400"
      >
        <Pencil className="h-3.5 w-3.5" /> Edit
      </Button>
      {disabled && hint && (
        <span className="pointer-events-none absolute bottom-full right-0 mb-2 w-max rounded-lg bg-[#0B1526] px-2.5 py-1.5 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100">
          {hint}
        </span>
      )}
    </div>
  );
};

const EditHoursButton = ({ f, onEdit }) => {
  const disabled = f.status !== STATUS.ACTIVE;
  const hint =
    f.status === STATUS.PENDING
      ? "Available once approved"
      : f.status === STATUS.REJECTED
      ? "Not available for rejected franchises"
      : "";

  return (
    <div className="group relative inline-flex">
      <Button
        variant="outline"
        disabled={disabled}
        onClick={() => !disabled && onEdit(f)}
        title={hint || undefined}
        className="rounded-full border-[#2563EB] text-sm font-semibold text-[#2563EB] hover:bg-blue-50 hover:text-[#1D4ED8] disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-400"
      >
        <Clock className="h-3.5 w-3.5" /> Edit Operating Hours
      </Button>
      {disabled && hint && (
        <span className="pointer-events-none absolute bottom-full right-0 mb-2 w-max rounded-lg bg-[#0B1526] px-2.5 py-1.5 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100">
          {hint}
        </span>
      )}
    </div>
  );
};

// Chooses the right action(s) per status:
//  - REJECTED → Reapply (REQ-14.1)
//  - ACTIVE   → "✎ Edit" (franchise details, FR-598) + "Edit Operating Hours"
//               (kept separately reachable, REQ-3.8)
//  - PENDING  → both disabled with the "Available once approved" hint (REQ-3.9)
const RowActions = ({ f, onEdit, onEditDetails, onReapply }) =>
  f.status === STATUS.REJECTED ? (
    <ReapplyButton f={f} onReapply={onReapply} />
  ) : (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <EditDetailsButton f={f} onEditDetails={onEditDetails} />
      <EditHoursButton f={f} onEdit={onEdit} />
    </div>
  );

const FranchiseRow = ({ f, onEdit, onEditDetails, onReapply }) => (
  <tr data-testid="franchise-row" className="border-b border-slate-50 align-top last:border-0">
    <td className="px-6 py-5">
      <p data-testid="franchise-name" className="font-semibold text-slate-900">{f.name}</p>
      <p data-testid="franchise-address" className="mt-1 max-w-[220px] text-sm text-slate-500">{f.address}</p>
      {f.status === STATUS.PENDING && (
        <p className="mt-2 text-sm italic text-[#B45309]">Not open for orders yet</p>
      )}
    </td>
    <td className="px-6 py-5">
      <StatusBadge status={f.status} />
      <StatusExtra f={f} />
    </td>
    <td className="px-6 py-5">
      <div className="max-w-[220px]">
        <HoursCell f={f} />
      </div>
    </td>
    <td data-testid="franchise-last-updated" className="px-6 py-5 text-sm text-slate-500">{f.lastUpdated}</td>
    <td className="px-6 py-5 text-right">
      <span data-testid="franchise-action">
        <RowActions f={f} onEdit={onEdit} onEditDetails={onEditDetails} onReapply={onReapply} />
      </span>
    </td>
  </tr>
);

const FranchiseCard = ({ f, onEdit, onEditDetails, onReapply }) => (
  <div className="space-y-3 p-5">
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="font-semibold text-slate-900">{f.name}</p>
        <p className="mt-1 text-sm text-slate-500">{f.address}</p>
      </div>
      <StatusBadge status={f.status} />
    </div>
    <StatusExtra f={f} />
    {f.status === STATUS.PENDING && (
      <p className="text-sm italic text-[#B45309]">Not open for orders yet</p>
    )}
    <div className="text-sm">
      <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">Operating hours</span>
      <div className="mt-1"><HoursCell f={f} /></div>
    </div>
    <p className="text-xs text-slate-400">Last updated {f.lastUpdated}</p>
    <RowActions f={f} onEdit={onEdit} onEditDetails={onEditDetails} onReapply={onReapply} />
  </div>
);

/* ------------------------------- States ------------------------------- */

const LoadingState = () => (
  <div className="space-y-3 p-6">
    {[0, 1, 2].map((i) => (
      <div key={i} className="h-16 animate-pulse rounded-xl bg-slate-100" />
    ))}
  </div>
);

const EmptyState = ({ onAdd }) => (
  <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-50 text-[#2563EB]">
      <Store className="h-6 w-6" />
    </div>
    <h3 className="mt-4 text-lg font-semibold text-slate-900">No additional franchises yet</h3>
    <p className="mt-1 max-w-sm text-sm text-slate-500">
      Add your first additional franchise to start managing operating hours and orders.
    </p>
    <Button onClick={onAdd} className="mt-5 rounded-full bg-[#2563EB] px-6 hover:bg-[#1D4ED8]">
      <Plus className="h-4 w-4" /> Add your first additional franchise
    </Button>
  </div>
);


