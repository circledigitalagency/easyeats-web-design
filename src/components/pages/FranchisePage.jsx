import { useEffect, useMemo, useRef, useState } from "react";
import {
  Eye,
  MapPin,
  Mail,
  Phone,
  User,
  Pencil,
  Trash2,
  MoreVertical,
  Building2,
  FileText,
  Landmark,
  Clock,
  Search,
  Filter,
  Plus,
} from "lucide-react";
import api from "../../lib/api";
import { authStorage } from "../../lib/authStorage";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import ReactGoogleAutocomplete from "react-google-autocomplete";

const BANK_RULES = {
  FNB: { branch: "250655", min: 9, max: 11 },
  ABSA: { branch: "632005", min: 9, max: 11 },
  "Standard Bank": { branch: "051001", min: 9, max: 11 },
  Capitec: { branch: "470010", min: 10, max: 10 },
  "Capitec Business": { branch: "450105", min: 9, max: 10 },
  Nedbank: { branch: "198765", min: 9, max: 11 },
};

const DOC_TYPES = {
  BUSINESS: "BUSINESS_LICENSE",
  TAX: "TAX",
  ID: "ID",
  ALCOHOL: "ALCOHOL",
};

const BUSINESS_LICENSE_REGEX = /^\d{4}\/\d{6}\/07$/;

const emptyForm = {
  name: "",
  service_type: "",
  food_type: "",
  food_compliance: "",

  street: "",
  suburb: "",
  city: "",
  province: "",
  postal_code: "",
  latitude: "",
  longitude: "",

  manager_name: "",
  email: "",
  phone_number: "",
  operating_status: "suspended",

  mon_fri_open: "",
  mon_fri_close: "",
  saturday_open: "",
  saturday_close: "",
  sunday_open: "",
  sunday_close: "",
  public_open: "",
  public_close: "",

  same_hours_every_day: false,

  business_license: "",
  business_license_file: null,
  existing_business_file: null,

  tax_number: "",
  tax_file: null,
  existing_tax_file: null,

  id_type: "ID",
  id_number: "",
  id_file: null,
  existing_id_file: null,

  alcohol_license: "",
  alcohol_license_file: null,
  existing_alcohol_file: null,

  bank_name: "",
  bank_account_type: "",
  bank_account_number: "",
  bank_branch_code: "",
};

const isValidSATaxNumber = (tax) =>
  /^\d{10}$/.test(tax) && !tax.startsWith("0");

const isValidAlcoholLicense = (license) => {
  if (!license) return true;
  const regex = /^[A-Za-z0-9\/-]{6,12}$/;
  return regex.test(license);
};

const isValidSouthAfricanID = (id) => {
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

const isValidPassportNumber = (passport) =>
  /^[A-Z0-9]{6,12}$/i.test((passport || "").trim());

const getStatusColor = (status) => {
  switch ((status || "").toLowerCase()) {
    case "active":
      return "bg-green-100 text-green-700";
    case "pending":
      return "bg-yellow-100 text-yellow-700";
    case "suspended":
    default:
      return "bg-gray-100 text-gray-700";
  }
};

const FranchisePage = () => {
  const [franchises, setFranchises] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [viewingFranchise, setViewingFranchise] = useState(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);

  const [viewDocs, setViewDocs] = useState([]);
  const [docsLoading, setDocsLoading] = useState(false);

  const [form, setForm] = useState({ ...emptyForm });
  const [acceptTerms, setAcceptTerms] = useState(false);

  const [uiStep, setUiStep] = useState(0);

  const [openMenuId, setOpenMenuId] = useState(null);

  const [statusFilter, setStatusFilter] = useState("all");

  const ITEMS_PER_PAGE = 6;
  const [pageIndex, setPageIndex] = useState(0);

  const userRole = (authStorage.get("role") || "").toUpperCase();
  const isAdmin = userRole === "ADMINISTRATOR";
  const canChangeStatus = isAdmin;

  const isEditing = !!editingId;

  const streetAutoRef = useRef(null);
  const [streetQuery, setStreetQuery] = useState("");

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") setOpenMenuId(null);
    };

    const onClickOutside = () => setOpenMenuId(null);

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("click", onClickOutside);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("click", onClickOutside);
    };
  }, []);

  const uiSteps = useMemo(
    () => [
      { id: 0, title: "Franchise" },
      { id: 1, title: "Manager & Licenses" },
      { id: 2, title: "Operating Hours" },
      { id: 3, title: "Bank & Documents" },
      { id: 4, title: "Review & Submit" },
    ],
    []
  );

  const UI_TOTAL_STEPS = uiSteps.length;

  const resetForm = () => {
    setForm({ ...emptyForm, operating_status: "suspended" });
    setStreetQuery("");
    setAcceptTerms(false);
    setEditingId(null);
    setUiStep(0);
    setShowForm(false);
  };

  const fetchFranchises = async () => {
    setLoading(true);
    try {
      const res = await api.get("/api/franchises");
      setFranchises(res.data || []);
    } catch (err) {
      console.error(err);
      alert("Failed to fetch franchises.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFranchises();
  }, []);

  useEffect(() => {
    setPageIndex(0);
  }, [search, franchises, statusFilter]);

  useEffect(() => {
    setStreetQuery(form.street || "");
  }, [form.street, showForm, uiStep, editingId]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === "phone_number") {
      let cleaned = value.replace(/[^0-9]/g, "");
      if (!cleaned.startsWith("27")) cleaned = "27" + cleaned;
      cleaned = "+" + cleaned;
      cleaned = cleaned.substring(0, 12);
      setForm((prev) => ({ ...prev, phone_number: cleaned }));
      return;
    }

    if (name === "bank_account_number") {
      setForm((prev) => ({
        ...prev,
        bank_account_number: value.replace(/\D/g, ""),
      }));
      return;
    }

    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleComplianceFileUpload = (e, type) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== "application/pdf") {
      alert("Only PDF documents are allowed.");
      e.target.value = "";
      return;
    }

    setForm((prev) => ({ ...prev, [type]: file }));
  };

  const openDoc = async (doc) => {
    try {
      const url = doc?.url;
      if (!url) return;

      const res = await api.get(url, {
        responseType: "blob",
        headers: { Accept: "application/pdf" },
      });

      const contentType = res.headers?.["content-type"] || "application/pdf";
      const blob = new Blob([res.data], { type: contentType });
      const blobUrl = URL.createObjectURL(blob);

      window.open(blobUrl, "_blank", "noopener,noreferrer");
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
    } catch (e) {
      console.error(
        "openDoc failed:",
        e?.response?.status,
        e?.response?.data || e
      );
      alert(
        "You are not authorized to view this document (or it failed to load)."
      );
    }
  };

  const canGoNext = () => {
    if (uiStep === 0) {
      if (!form.name.trim()) return alert("Franchise Name is required."), false;
      if (!form.service_type) return alert("Service Type is required."), false;
      if (!form.food_type) return alert("Food Type is required."), false;
      if (!form.food_compliance)
        return (
          alert("Please select food compliance (Halal or Non-Halal)."), false
        );

      if (!form.street.trim()) return alert("Street is required."), false;
      if (!form.suburb.trim()) return alert("Suburb is required."), false;
      if (!form.city.trim()) return alert("City is required."), false;
      if (!form.province.trim()) return alert("Province is required."), false;
      return true;
    }

    if (uiStep === 1) {
      if (!form.manager_name.trim())
        return alert("Manager Name is required."), false;
      if (!form.email.trim()) return alert("Manager Email is required."), false;
      if (
        !form.phone_number.trim() ||
        !form.phone_number.startsWith("+27") ||
        form.phone_number.length !== 12
      ) {
        return (
          alert("Valid Phone Number is required (format: +27XXXXXXXXX)."), false
        );
      }

      if (!form.business_license.trim())
        return alert("Business License Number is required."), false;
      if (!BUSINESS_LICENSE_REGEX.test(form.business_license)) {
        return (
          alert(
            "Business License must be in format YYYY/NNNNNN/07 (e.g. 2024/123456/07)."
          ),
          false
        );
      }
      if (!form.business_license_file && !form.existing_business_file) {
        return alert("Business License document is required."), false;
      }

      if (!form.tax_number.trim())
        return alert("Tax Number is required."), false;
      if (!isValidSATaxNumber(form.tax_number))
        return alert("Invalid South African Tax Number."), false;
      if (!form.tax_file && !form.existing_tax_file) {
        return alert("Tax document is required."), false;
      }

      if (!form.id_type)
        return alert("Please select ID type (ID or Passport)."), false;

      if (!form.id_number.trim())
        return (
          alert(
            form.id_type === "PASSPORT"
              ? "Passport Number is required."
              : "ID Number is required."
          ),
          false
        );

      if (form.id_type === "PASSPORT") {
        if (!isValidPassportNumber(form.id_number))
          return (
            alert("Invalid Passport Number (6–12 letters/numbers)."), false
          );
      } else {
        if (!isValidSouthAfricanID(form.id_number))
          return alert("Invalid South African ID Number."), false;
      }

      if (!form.id_file && !form.existing_id_file) {
        return (
          alert(
            form.id_type === "PASSPORT"
              ? "Passport document is required."
              : "ID document is required."
          ),
          false
        );
      }

      if (!isValidAlcoholLicense(form.alcohol_license))
        return alert("Invalid Alcohol License."), false;
      return true;
    }

    if (uiStep === 2) {
      if (!form.mon_fri_open || !form.mon_fri_close)
        return alert("Please enter Mon–Fri operating hours."), false;
      return true;
    }

    if (uiStep === 3) {
      if (!form.bank_name) return alert("Bank is required."), false;
      if (!form.bank_account_type)
        return alert("Account type is required."), false;

      const rule = BANK_RULES[form.bank_name];
      if (!rule) return alert("Invalid bank selected."), false;

      const acc = (form.bank_account_number || "").replace(/\s+/g, "");
      if (!/^\d+$/.test(acc))
        return alert("Account number must contain only digits."), false;
      if (acc.length < rule.min || acc.length > rule.max) {
        return (
          alert(
            `${form.bank_name} account number must be ${rule.min}-${rule.max} digits.`
          ),
          false
        );
      }
      if (form.bank_branch_code !== rule.branch) {
        return (
          alert(`Branch code for ${form.bank_name} must be ${rule.branch}.`),
          false
        );
      }
      return true;
    }

    return true;
  };

  const nextStep = () => {
    if (!canGoNext()) return;
    setUiStep((s) => Math.min(s + 1, UI_TOTAL_STEPS - 1));
  };

  const prevStep = () => setUiStep((s) => Math.max(s - 1, 0));

  const uploadDocument = async (franchiseId, file, documentType, meta = {}) => {
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);
    formData.append("documentType", documentType);

    if (meta.idNumber) formData.append("idNumber", meta.idNumber);
    if (meta.taxNumber) formData.append("taxNumber", meta.taxNumber);
    if (meta.alcoholLicense)
      formData.append("alcoholLicense", meta.alcoholLicense);
    if (meta.businessLicense)
      formData.append("businessLicense", meta.businessLicense);

    await api.post(`/api/franchises/${franchiseId}/documents`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  };

  const updateDocumentMetadata = async (franchiseId, documentId, payload) => {
    if (!franchiseId || !documentId) return;

    await api.put(
      `/api/franchises/${franchiseId}/documents/${documentId}`,
      payload,
      { headers: { "Content-Type": "application/json" } }
    );
  };

  const pickLatestByType = (docs) => {
    const byType = {};
    (docs || []).forEach((d) => {
      if (!d?.documentType) return;
      const cur = byType[d.documentType];
      if (!cur) byType[d.documentType] = d;
      else {
        const curId = Number(cur.id ?? 0);
        const newId = Number(d.id ?? 0);
        if (newId > curId) byType[d.documentType] = d;
      }
    });
    return byType;
  };

  const loadDocumentsForEdit = async (franchiseId) => {
    try {
      const res = await api.get(`/api/franchises/${franchiseId}/documents`);
      const docs = res.data || [];
      const byType = pickLatestByType(docs);

      const businessDoc = byType[DOC_TYPES.BUSINESS];
      const taxDoc = byType[DOC_TYPES.TAX];
      const alcoholDoc = byType[DOC_TYPES.ALCOHOL];
      const idDoc = byType[DOC_TYPES.ID];

      const idNum = idDoc?.idNumber || "";
      const inferredIdType =
        idNum && String(idNum).trim().length === 13 ? "ID" : "PASSPORT";

      setForm((prev) => ({
        ...prev,

        business_license: businessDoc?.businessLicense || "",
        tax_number: taxDoc?.taxNumber || "",
        alcohol_license: alcoholDoc?.alcoholLicense || "",
        id_number: idDoc?.idNumber || "",

        id_type: idNum ? inferredIdType : prev.id_type,

        existing_business_file: businessDoc
          ? {
              id: businessDoc.id,
              name: businessDoc.originalFilename,
              url: businessDoc.url,
            }
          : null,
        existing_tax_file: taxDoc
          ? { id: taxDoc.id, name: taxDoc.originalFilename, url: taxDoc.url }
          : null,
        existing_id_file: idDoc
          ? { id: idDoc.id, name: idDoc.originalFilename, url: idDoc.url }
          : null,
        existing_alcohol_file: alcoholDoc
          ? {
              id: alcoholDoc.id,
              name: alcoholDoc.originalFilename,
              url: alcoholDoc.url,
            }
          : null,
      }));
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddOrUpdate = async () => {
    if (!isEditing && !acceptTerms) {
      alert("You must accept the Terms & Conditions to continue.");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        name: form.name,
        service_type: form.service_type,
        street: form.street,
        suburb: form.suburb,
        city: form.city,
        province: form.province,
        postal_code: form.postal_code,
        full_address: `${form.street}, ${form.suburb}, ${form.city}, ${form.province}, ${form.postal_code}`,
        email: form.email,
        phone_number: form.phone_number,
        manager_name: form.manager_name,
        operating_status: canChangeStatus ? form.operating_status : "suspended",

        latitude: form.latitude ? Number(form.latitude) : null,
        longitude: form.longitude ? Number(form.longitude) : null,

        food_type: form.food_type,
        food_compliance: form.food_compliance,

        mon_fri_open: form.mon_fri_open || null,
        mon_fri_close: form.mon_fri_close || null,
        saturday_open: form.saturday_open || null,
        saturday_close: form.saturday_close || null,
        sunday_open: form.sunday_open || null,
        sunday_close: form.sunday_close || null,
        public_open: form.public_open || null,
        public_close: form.public_close || null,

        bankDetails: {
          bankName: form.bank_name,
          bankAccountNumber: form.bank_account_number,
          bankAccountType: form.bank_account_type,
          bankBranchCode: form.bank_branch_code,
        },
      };

      let franchiseId;

      if (editingId) {
        await api.put(`/api/franchises/${editingId}`, payload);
        franchiseId = editingId;

        if (canChangeStatus) {
          try {
            await api.patch(`/api/franchises/${editingId}/status`, {
              operating_status: form.operating_status,
            });
          } catch (e) {
            console.error(
              "Status PATCH blocked (403). Franchise update succeeded, status change denied.",
              e?.response?.status,
              e?.response?.data
            );
          }
        }
      } else {
        if (isAdmin) {
          const res = await api.post("/api/franchises", payload);
          franchiseId = res.data?.id;

          if (canChangeStatus) {
            try {
              await api.patch(`/api/franchises/${franchiseId}/status`, {
                operating_status: form.operating_status,
              });
            } catch (e) {
              console.error(
                "Status PATCH blocked (403). Franchise created, status change denied.",
                e?.response?.status,
                e?.response?.data
              );
            }
          }
        } else {
          const res = await api.post("/api/franchises/me/create", payload);
          franchiseId = res.data?.id;
        }
      }

      if (form.business_license_file) {
        await uploadDocument(
          franchiseId,
          form.business_license_file,
          DOC_TYPES.BUSINESS,
          { businessLicense: form.business_license }
        );
      } else if (isEditing && form.existing_business_file?.id) {
        await updateDocumentMetadata(franchiseId, form.existing_business_file.id, {
          documentType: DOC_TYPES.BUSINESS,
          businessLicense: form.business_license,
        });
      }

      // TAX
      if (form.tax_file) {
        await uploadDocument(franchiseId, form.tax_file, DOC_TYPES.TAX, {
          taxNumber: form.tax_number,
        });
      } else if (isEditing && form.existing_tax_file?.id) {
        await updateDocumentMetadata(franchiseId, form.existing_tax_file.id, {
          documentType: DOC_TYPES.TAX,
          taxNumber: form.tax_number,
        });
      }

      if (form.id_file) {
        await uploadDocument(franchiseId, form.id_file, DOC_TYPES.ID, {
          idNumber: form.id_number,
        });
      } else if (isEditing && form.existing_id_file?.id) {
        await updateDocumentMetadata(franchiseId, form.existing_id_file.id, {
          documentType: DOC_TYPES.ID,
          idNumber: form.id_number,
        });
      }

      if (form.alcohol_license_file) {
        await uploadDocument(
          franchiseId,
          form.alcohol_license_file,
          DOC_TYPES.ALCOHOL,
          { alcoholLicense: form.alcohol_license }
        );
      } else if (isEditing && form.existing_alcohol_file?.id) {
        await updateDocumentMetadata(franchiseId, form.existing_alcohol_file.id, {
          documentType: DOC_TYPES.ALCOHOL,
          alcoholLicense: form.alcohol_license,
        });
      }

      alert(editingId ? "Franchise updated!" : "Franchise added!");
      resetForm();
      fetchFranchises();
    } catch (err) {
      console.error(err?.response || err);
      alert("Save failed. Check console.");
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = async (f) => {
    setForm({
      ...emptyForm,
      name: f.name || "",
      service_type: f.service_type || f.serviceType || "",
      food_type: f.food_type || f.foodType || "",
      food_compliance: f.food_compliance || f.foodCompliance || "",

      street: f.street || "",
      suburb: f.suburb || "",
      city: f.city || "",
      province: f.province || "",
      postal_code: f.postal_code || f.postalCode || "",
      latitude: f.latitude != null ? String(f.latitude) : "",
      longitude: f.longitude != null ? String(f.longitude) : "",

      manager_name: f.manager_name || f.managerName || "",
      email: f.email || "",
      phone_number: f.phone_number || f.phoneNumber || "",
      operating_status: canChangeStatus
        ? (f.operating_status || f.operatingStatus || "suspended").toLowerCase()
        : "suspended",

      mon_fri_open: f.mon_fri_open || f.monFriOpen || "",
      mon_fri_close: f.mon_fri_close || f.monFriClose || "",
      saturday_open: f.saturday_open || f.saturdayOpen || "",
      saturday_close: f.saturday_close || f.saturdayClose || "",
      sunday_open: f.sunday_open || f.sundayOpen || "",
      sunday_close: f.sunday_close || f.sundayClose || "",
      public_open: f.public_open || f.publicOpen || "",
      public_close: f.public_close || f.publicClose || "",

      business_license: "",
      existing_business_file: null,

      tax_number: "",
      existing_tax_file: null,

      id_type: "ID",
      id_number: "",
      existing_id_file: null,

      alcohol_license: "",
      existing_alcohol_file: null,

      bank_name: f.bankDetails?.bankName || "",
      bank_account_number: f.bankDetails?.bankAccountNumber || "",
      bank_account_type: f.bankDetails?.bankAccountType || "",
      bank_branch_code: f.bankDetails?.bankBranchCode || "",
    });

    setStreetQuery(f.street || "");

    setAcceptTerms(false);
    setEditingId(f.id);
    setUiStep(0);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });

    if (f?.id) await loadDocumentsForEdit(f.id);

    if (!canChangeStatus) {
      setForm((p) => ({ ...p, operating_status: "suspended" }));
    }
  };

  const handleDelete = async (id) => {
    if (!isAdmin) {
      alert("Forbidden: Only an Administrator can delete a franchise.");
      return;
    }

    if (!window.confirm("Delete this franchise?")) return;
    setLoading(true);
    try {
      await api.delete(`/api/franchises/${id}`);
      alert("Franchise deleted.");
      fetchFranchises();
    } catch (err) {
      console.error(err);
      alert("Delete failed.");
    } finally {
      setLoading(false);
    }
  };

  const filtered = useMemo(() => {
    const q = (search || "").toLowerCase();
    return (franchises || []).filter((f) => {
      const matchesSearch =
        f.name?.toLowerCase().includes(q) ||
        f.city?.toLowerCase().includes(q) ||
        f.manager_name?.toLowerCase().includes(q) ||
        f.managerName?.toLowerCase().includes(q);

      const status = (
        f.operating_status ||
        f.operatingStatus ||
        "suspended"
      ).toLowerCase();
      const matchesStatus =
        statusFilter === "all" ? true : status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [franchises, search, statusFilter]);

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil((filtered?.length || 0) / ITEMS_PER_PAGE)),
    [filtered]
  );

  const pageItems = useMemo(() => {
    const start = pageIndex * ITEMS_PER_PAGE;
    return (filtered || []).slice(start, start + ITEMS_PER_PAGE);
  }, [filtered, pageIndex]);

  const prevPage = () => setPageIndex((p) => Math.max(0, p - 1));
  const nextPage = () => setPageIndex((p) => Math.min(totalPages - 1, p + 1));

  const reviewItems = useMemo(() => {
    const addr = `${form.street}, ${form.suburb}, ${form.city}, ${form.province}${
      form.postal_code ? `, ${form.postal_code}` : ""
    }`;
    const bankRule = form.bank_name ? BANK_RULES[form.bank_name] : null;
    return {
      address: addr,
      bankBranch: bankRule?.branch || form.bank_branch_code || "",
    };
  }, [form]);

  const formatTimeRange = (open, close) => {
    if (!open || !close) return "—";
    return `${open} - ${close}`;
  };

  const getViewValue = (obj, snake, camel, fallback = "—") => {
    const v = obj?.[snake] ?? obj?.[camel];
    if (v === null || v === undefined || v === "") return fallback;
    return v;
  };

  const formatServiceType = (value) => {
    if (!value) return "—";
    if (Array.isArray(value)) return value.join(", ");
    return String(value)
      .replaceAll("&", ", ")
      .replaceAll("+", ", ")
      .replaceAll("/", ", ")
      .replaceAll("  ", " ")
      .trim();
  };

  const viewDocsByType = useMemo(() => pickLatestByType(viewDocs), [viewDocs]);

  const viewBusiness = viewDocsByType[DOC_TYPES.BUSINESS];
  const viewTax = viewDocsByType[DOC_TYPES.TAX];
  const viewId = viewDocsByType[DOC_TYPES.ID];
  const viewAlcohol = viewDocsByType[DOC_TYPES.ALCOHOL];

  const viewingIdType = useMemo(() => {
    const v = (viewId?.idNumber || "").trim();
    if (!v) return "ID";
    return v.length === 13 ? "ID" : "PASSPORT";
  }, [viewId]);

  const renderStep0 = () => (
    <>
      <div className="space-y-4">
        <h3 className="text-xl font-semibold text-[#0D1317]">
          Franchise Details
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-gray-700">
              Franchise name
            </label>
            <Input
              className="mt-1"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Enter franchise name"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">
              Operating Status
            </label>

            <Select
              value={form.operating_status}
              onValueChange={(v) => {
                if (!canChangeStatus) return;
                setForm((p) => ({ ...p, operating_status: v }));
              }}
              disabled={!canChangeStatus}
            >
              <SelectTrigger className="mt-1 bg-white border border-gray-300">
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent className="bg-white">
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="suspended">Suspended</SelectItem>
              </SelectContent>
            </Select>

            {!canChangeStatus && (
              <p className="text-xs text-gray-500 mt-1">
                Operating status can only be changed by an Administrator.
              </p>
            )}
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">
              Service type
            </label>
            <Select
              value={form.service_type}
              onValueChange={(v) => setForm((p) => ({ ...p, service_type: v }))}
            >
              <SelectTrigger className="mt-1 bg-white">
                <SelectValue placeholder="Select service type" />
              </SelectTrigger>
              <SelectContent className="bg-white">
                <SelectItem value="Delivery">Delivery</SelectItem>
                <SelectItem value="Collect">Collect</SelectItem>
                <SelectItem value="Delivery & Collect">
                  Delivery + Collect
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">
              Type of food
            </label>
            <Select
              value={form.food_type}
              onValueChange={(v) => setForm((p) => ({ ...p, food_type: v }))}
            >
              <SelectTrigger className="mt-1 bg-white">
                <SelectValue placeholder="Select food type" />
              </SelectTrigger>
              <SelectContent className="bg-white">
                <SelectItem value="Seafood">Seafood</SelectItem>
                <SelectItem value="Fast Food">Fast Food</SelectItem>
                <SelectItem value="Traditional">Traditional</SelectItem>
                <SelectItem value="Shisanyama">Shisanyama</SelectItem>
                <SelectItem value="Pizza">Pizza</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="pt-1">
          <label className="text-sm font-medium text-gray-700">
            Halal status
          </label>
          <div className="mt-2 flex items-center gap-6">
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="radio"
                name="food_compliance"
                value="Halal"
                checked={form.food_compliance === "Halal"}
                onChange={handleChange}
              />
              Halal
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="radio"
                name="food_compliance"
                value="Non-Halal"
                checked={form.food_compliance === "Non-Halal"}
                onChange={handleChange}
              />
              Non-Halal
            </label>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-[#0D1317]">
          Franchise Address
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="text-sm font-medium text-gray-700">Street</label>

            <ReactGoogleAutocomplete
              apiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY}
              options={{
                types: ["address"],
                componentRestrictions: { country: "za" },
              }}
              className="mt-1 w-full border rounded-md px-3 py-2 bg-white text-sm"
              placeholder="Search street address..."
              ref={streetAutoRef}
              value={streetQuery}
              onChange={(e) => {
                const v = e.target.value;
                setStreetQuery(v);
                setForm((p) => ({ ...p, street: v }));
              }}
              onPlaceSelected={(place) => {
                const comps = place?.address_components || [];

                const get = (type) =>
                  comps.find((c) => c.types.includes(type))?.long_name || "";
                const getShort = (type) =>
                  comps.find((c) => c.types.includes(type))?.short_name || "";

                const streetNumber = get("street_number");
                const route = get("route");
                const suburb =
                  get("sublocality") ||
                  get("sublocality_level_1") ||
                  get("neighborhood");
                const city =
                  get("locality") || get("administrative_area_level_2");
                const province =
                  getShort("administrative_area_level_1") ||
                  get("administrative_area_level_1");
                const postal = get("postal_code");

                const lat = place?.geometry?.location?.lat?.();
                const lng = place?.geometry?.location?.lng?.();

                const streetValue = [streetNumber, route]
                  .filter(Boolean)
                  .join(" ");

                setStreetQuery(streetValue || streetQuery);

                setForm((p) => ({
                  ...p,
                  street: streetValue || p.street,
                  suburb: suburb || p.suburb,
                  city: city || p.city,
                  province: province || p.province,
                  postal_code: postal || p.postal_code,
                  latitude: lat != null ? String(lat) : p.latitude,
                  longitude: lng != null ? String(lng) : p.longitude,
                }));
              }}
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">Suburb</label>
            <Input
              className="mt-1 bg-white"
              name="suburb"
              value={form.suburb}
              onChange={handleChange}
              placeholder="Enter suburb"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">City</label>
            <Input
              className="mt-1 bg-white"
              name="city"
              value={form.city}
              onChange={handleChange}
              placeholder="Enter city"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">
              Province
            </label>
            <Input
              className="mt-1 bg-white"
              name="province"
              value={form.province}
              onChange={handleChange}
              placeholder="Enter province"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">
              Postal code
            </label>
            <Input
              className="mt-1 bg-white"
              name="postal_code"
              value={form.postal_code}
              onChange={handleChange}
              placeholder="Enter postal code"
            />
          </div>

          <div className="grid grid-cols-2 gap-3"></div>
        </div>
      </div>
    </>
  );

  const renderStep1 = () => (
    <div className="space-y-6">
      <div className="space-y-3">
        <h3 className="text-xl font-semibold text-[#0D1317]">
          Manager & Licenses
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="text-sm font-medium text-gray-700">
              Manager Name
            </label>
            <Input
              className="mt-1"
              name="manager_name"
              value={form.manager_name}
              onChange={handleChange}
              placeholder="Enter manager name"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700">
              Manager Email
            </label>
            <Input
              className="mt-1"
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="name@example.com"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700">
              Manager Phone
            </label>
            <Input
              className="mt-1"
              name="phone_number"
              value={form.phone_number}
              onChange={handleChange}
              placeholder="+27XXXXXXXXX"
            />
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <h4 className="text-sm font-semibold text-gray-700">
          Licenses & Documents
        </h4>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-gray-700">
              Business License Number
            </label>
            <Input
              className="mt-1"
              name="business_license"
              value={form.business_license}
              onChange={handleChange}
              placeholder="YYYY/NNNNNN/07"
            />
            <label className="text-sm font-medium text-gray-700 mt-3 block">
              Upload Business License (PDF)
            </label>
            <input
              type="file"
              onChange={(e) =>
                handleComplianceFileUpload(e, "business_license_file")
              }
              className="mt-1 w-full border rounded-md px-3 py-2 bg-white text-sm"
            />
            {form.business_license_file && (
              <p className="text-xs text-gray-600 mt-1">
                {form.business_license_file.name}
              </p>
            )}
            {form.existing_business_file && !form.business_license_file && (
              <div className="mt-1 flex items-center justify-between gap-2">
                <p className="text-xs text-green-600 truncate">
                  Existing: {form.existing_business_file.name}
                </p>
                {form.existing_business_file.url && (
                  <button
                    type="button"
                    onClick={() =>
                      openDoc({ url: form.existing_business_file.url })
                    }
                    className="text-xs px-2 py-1 rounded bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap"
                  >
                    View
                  </button>
                )}
              </div>
            )}
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">
              Tax Number
            </label>
            <Input
              className="mt-1"
              name="tax_number"
              value={form.tax_number}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  tax_number: e.target.value.replace(/\D/g, "").slice(0, 10),
                }))
              }
              placeholder="10-digit SARS Tax Number"
            />
            <label className="text-sm font-medium text-gray-700 mt-3 block">
              Upload Tax Document (PDF)
            </label>
            <input
              type="file"
              onChange={(e) => handleComplianceFileUpload(e, "tax_file")}
              className="mt-1 w-full border rounded-md px-3 py-2 bg-white text-sm"
            />
            {form.tax_file && (
              <p className="text-xs text-gray-600 mt-1">{form.tax_file.name}</p>
            )}
            {form.existing_tax_file && !form.tax_file && (
              <div className="mt-1 flex items-center justify-between gap-2">
                <p className="text-xs text-green-600 truncate">
                  Existing: {form.existing_tax_file.name}
                </p>
                {form.existing_tax_file.url && (
                  <button
                    type="button"
                    onClick={() => openDoc({ url: form.existing_tax_file.url })}
                    className="text-xs px-2 py-1 rounded bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap"
                  >
                    View
                  </button>
                )}
              </div>
            )}
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">ID Type</label>
            <Select
              value={form.id_type}
              onValueChange={(v) =>
                setForm((p) => ({
                  ...p,
                  id_type: v,
                  id_number: "",
                  id_file: null,
                }))
              }
            >
              <SelectTrigger className="mt-1 bg-white border border-gray-300">
                <SelectValue placeholder="Select ID type" />
              </SelectTrigger>
              <SelectContent className="bg-white">
                <SelectItem value="ID">South African ID</SelectItem>
                <SelectItem value="PASSPORT">Passport</SelectItem>
              </SelectContent>
            </Select>

            <label className="text-sm font-medium text-gray-700 mt-3 block">
              {form.id_type === "PASSPORT" ? "Passport Number" : "ID Number"}
            </label>
            <Input
              className="mt-1"
              name="id_number"
              value={form.id_number}
              onChange={(e) => {
                const raw = e.target.value;
                if (form.id_type === "PASSPORT") {
                  const value = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
                  setForm((p) => ({ ...p, id_number: value.slice(0, 12) }));
                } else {
                  setForm((p) => ({
                    ...p,
                    id_number: raw.replace(/\D/g, "").slice(0, 13),
                  }));
                }
              }}
              placeholder={
                form.id_type === "PASSPORT"
                  ? "e.g. A1234567"
                  : "13-digit South African ID"
              }
            />

            <label className="text-sm font-medium text-gray-700 mt-3 block">
              Upload {form.id_type === "PASSPORT" ? "Passport" : "ID"} Document
              (PDF)
            </label>
            <input
              type="file"
              onChange={(e) => handleComplianceFileUpload(e, "id_file")}
              className="mt-1 w-full border rounded-md px-3 py-2 bg-white text-sm"
            />
            {form.id_file && (
              <p className="text-xs text-gray-600 mt-1">{form.id_file.name}</p>
            )}
            {form.existing_id_file && !form.id_file && (
              <div className="mt-1 flex items-center justify-between gap-2">
                <p className="text-xs text-green-600 truncate">
                  Existing: {form.existing_id_file.name}
                </p>
                {form.existing_id_file.url && (
                  <button
                    type="button"
                    onClick={() => openDoc({ url: form.existing_id_file.url })}
                    className="text-xs px-2 py-1 rounded bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap"
                  >
                    View
                  </button>
                )}
              </div>
            )}
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">
              Alcohol License (Optional)
            </label>
            <Input
              className="mt-1"
              name="alcohol_license"
              value={form.alcohol_license}
              onChange={(e) => {
                const value = e.target.value
                  .toUpperCase()
                  .replace(/[^A-Z0-9\/-]/g, "");
                setForm((p) => ({ ...p, alcohol_license: value.slice(0, 12) }));
              }}
              placeholder="e.g. ABC/12345"
            />
            <label className="text-sm font-medium text-gray-700 mt-3 block">
              Upload Alcohol License (PDF)
            </label>
            <input
              type="file"
              onChange={(e) =>
                handleComplianceFileUpload(e, "alcohol_license_file")
              }
              className="mt-1 w-full border rounded-md px-3 py-2 bg-white text-sm"
            />
            {form.alcohol_license_file && (
              <p className="text-xs text-gray-600 mt-1">
                {form.alcohol_license_file.name}
              </p>
            )}
            {form.existing_alcohol_file && !form.alcohol_license_file && (
              <div className="mt-1 flex items-center justify-between gap-2">
                <p className="text-xs text-green-600 truncate">
                  Existing: {form.existing_alcohol_file.name}
                </p>
                {form.existing_alcohol_file.url && (
                  <button
                    type="button"
                    onClick={() =>
                      openDoc({ url: form.existing_alcohol_file.url })
                    }
                    className="text-xs px-2 py-1 rounded bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap"
                  >
                    View
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  const renderStep2 = () => {
    const rows = [
      {
        key: "mon",
        label: "Monday",
        openKey: "mon_fri_open",
        closeKey: "mon_fri_close",
      },
      {
        key: "tue",
        label: "Tuesday",
        openKey: "mon_fri_open",
        closeKey: "mon_fri_close",
      },
      {
        key: "wed",
        label: "Wednesday",
        openKey: "mon_fri_open",
        closeKey: "mon_fri_close",
      },
      {
        key: "thu",
        label: "Thursday",
        openKey: "mon_fri_open",
        closeKey: "mon_fri_close",
      },
      {
        key: "fri",
        label: "Friday",
        openKey: "mon_fri_open",
        closeKey: "mon_fri_close",
      },
      {
        key: "sat",
        label: "Saturday",
        openKey: "saturday_open",
        closeKey: "saturday_close",
      },
      {
        key: "sun",
        label: "Sunday",
        openKey: "sunday_open",
        closeKey: "sunday_close",
      },
      {
        key: "pub",
        label: "Public Holiday",
        openKey: "public_open",
        closeKey: "public_close",
      },
    ];

    const getVal = (k) => form[k] || "";
    const setVal = (k, v) => setForm((p) => ({ ...p, [k]: v }));

    const isClosed = (openKey, closeKey) =>
      !getVal(openKey) && !getVal(closeKey);

    const setClosed = (openKey, closeKey, closed) => {
      if (closed) {
        setForm((p) => ({ ...p, [openKey]: "", [closeKey]: "" }));
      } else {
        setForm((p) => ({
          ...p,
          [openKey]: p[openKey] || "09:00",
          [closeKey]: p[closeKey] || "22:00",
        }));
      }
    };

    const applySameHours = (checked) => {
      setForm((p) => {
        const masterOpen = p.mon_fri_open || "09:00";
        const masterClose = p.mon_fri_close || "22:00";

        if (!checked) return { ...p, same_hours_every_day: false };

        return {
          ...p,
          same_hours_every_day: true,
          mon_fri_open: masterOpen,
          mon_fri_close: masterClose,
          saturday_open: masterOpen,
          saturday_close: masterClose,
          sunday_open: masterOpen,
          sunday_close: masterClose,
          public_open: masterOpen,
          public_close: masterClose,
        };
      });
    };

    const sameEveryDay = !!form.same_hours_every_day;

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-xl font-semibold text-[#0D1317]">
            Operating Hours
          </h3>

          <label className="flex items-center gap-2 text-sm text-gray-700 select-none">
            <input
              type="checkbox"
              checked={sameEveryDay}
              onChange={(e) => applySameHours(e.target.checked)}
            />
            Same hours every day
          </label>
        </div>

        <div className="rounded-lg border bg-white overflow-hidden">
          <div className="grid grid-cols-[1.2fr_.6fr_1fr_1fr] gap-3 px-4 py-3 bg-gray-50 border-b">
            <div className="text-xs font-semibold text-gray-600">Day</div>
            <div className="text-xs font-semibold text-gray-600">Closed</div>
            <div className="text-xs font-semibold text-gray-600">Open</div>
            <div className="text-xs font-semibold text-gray-600">Close</div>
          </div>

          <div className="divide-y">
            {rows.map((r) => {
              const closed = isClosed(r.openKey, r.closeKey);

              return (
                <div
                  key={r.key}
                  className="grid grid-cols-[1.2fr_.6fr_1fr_1fr] gap-3 px-4 py-3 items-center"
                >
                  <div className="text-sm font-medium text-[#0D1317]">
                    {r.label}
                  </div>

                  <div>
                    <input
                      type="checkbox"
                      checked={closed}
                      onChange={(e) =>
                        setClosed(r.openKey, r.closeKey, e.target.checked)
                      }
                    />
                  </div>

                  <div>
                    <Input
                      type="time"
                      className="bg-white"
                      value={getVal(r.openKey)}
                      disabled={closed}
                      onChange={(e) => setVal(r.openKey, e.target.value)}
                    />
                  </div>

                  <div>
                    <Input
                      type="time"
                      className="bg-white"
                      value={getVal(r.closeKey)}
                      disabled={closed}
                      onChange={(e) => setVal(r.closeKey, e.target.value)}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="text-xs text-gray-500">
          Tick "Closed" for non-trading days. You can set different hours for
          weekends.
        </p>
      </div>
    );
  };

  const renderStep3 = () => (
    <div className="space-y-4">
      <h3 className="text-xl font-semibold text-[#0D1317]">
        Bank & Documents
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="text-sm font-medium text-gray-700">Bank</label>
          <Select
            value={form.bank_name}
            onValueChange={(v) => {
              const rule = BANK_RULES[v];
              setForm((p) => ({
                ...p,
                bank_name: v,
                bank_branch_code: rule?.branch || "",
              }));
            }}
          >
            <SelectTrigger className="mt-1 bg-white">
              <SelectValue placeholder="Select Bank" />
            </SelectTrigger>
            <SelectContent className="bg-white">
              {Object.keys(BANK_RULES).map((bank) => (
                <SelectItem key={bank} value={bank}>
                  {bank}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <label className="text-sm font-medium text-gray-700">
            Account Type
          </label>
          <Select
            value={form.bank_account_type}
            onValueChange={(v) =>
              setForm((p) => ({ ...p, bank_account_type: v }))
            }
          >
            <SelectTrigger className="mt-1 bg-white">
              <SelectValue placeholder="Select Type" />
            </SelectTrigger>
            <SelectContent className="bg-white">
              <SelectItem value="Cheque">Business Current / Cheque</SelectItem>
              <SelectItem value="Savings">Business Savings</SelectItem>
              <SelectItem value="Transmission">Business Transmission</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <label className="text-sm font-medium text-gray-700">
            Account Number
          </label>
          <Input
            className="mt-1"
            name="bank_account_number"
            value={form.bank_account_number}
            onChange={handleChange}
            placeholder="e.g. 1234567890"
          />
        </div>

        <div>
          <label className="text-sm font-medium text-gray-700">
            Branch Code
          </label>
          <Input
            className="mt-1 bg-gray-50"
            name="bank_branch_code"
            value={form.bank_branch_code}
            readOnly
          />
        </div>
      </div>
    </div>
  );

  const renderStep4 = () => (
    <div className="space-y-6">
      <h3 className="text-xl font-semibold text-[#0D1317]">
        Review & Submit
      </h3>

      <div className="rounded-lg border bg-white p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-gray-500">Franchise Name</p>
            <p className="text-sm text-[#0D1317]">{form.name || "—"}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Status</p>
            <span
              className={`inline-flex mt-1 px-3 py-1 text-xs font-medium rounded-full ${getStatusColor(
                form.operating_status
              )}`}
            >
              {form.operating_status || "suspended"}
            </span>
          </div>
          <div>
            <p className="text-xs text-gray-500">Service Type</p>
            <p className="text-sm text-[#0D1317]">
              {form.service_type || "—"}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Food Type</p>
            <p className="text-sm text-[#0D1317]">{form.food_type || "—"}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Food Compliance</p>
            <p className="text-sm text-[#0D1317]">
              {form.food_compliance || "—"}
            </p>
          </div>
          <div className="md:col-span-2">
            <p className="text-xs text-gray-500">Address</p>
            <p className="text-sm text-[#0D1317]">
              {reviewItems.address || "—"}
            </p>
          </div>
        </div>

        <div className="pt-2 border-t">
          <p className="text-sm font-semibold text-[#0D1317]">Manager</p>
          <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-gray-500">Name</p>
              <p className="text-sm text-[#0D1317]">
                {form.manager_name || "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Email</p>
              <p className="text-sm text-[#0D1317] break-all">
                {form.email || "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Phone</p>
              <p className="text-sm text-[#0D1317]">
                {form.phone_number || "—"}
              </p>
            </div>
          </div>
        </div>

        <div className="pt-2 border-t">
          <p className="text-sm font-semibold text-[#0D1317]">
            Compliance Documents
          </p>
          <div className="mt-2 space-y-2">
            <div className="flex items-center justify-between rounded-lg border bg-gray-50 px-4 py-3">
              <div>
                <p className="text-sm font-medium text-[#0D1317]">
                  Business License
                </p>
                <p className="text-xs text-gray-500">
                  {form.business_license_file?.name ||
                    form.existing_business_file?.name ||
                    "—"}
                </p>
              </div>
              <p className="text-xs text-gray-600">
                {form.business_license || "—"}
              </p>
            </div>

            <div className="flex items-center justify-between rounded-lg border bg-gray-50 px-4 py-3">
              <div>
                <p className="text-sm font-medium text-[#0D1317]">Tax</p>
                <p className="text-xs text-gray-500">
                  {form.tax_file?.name || form.existing_tax_file?.name || "—"}
                </p>
              </div>
              <p className="text-xs text-gray-600">{form.tax_number || "—"}</p>
            </div>

            <div className="flex items-center justify-between rounded-lg border bg-gray-50 px-4 py-3">
              <div>
                <p className="text-sm font-medium text-[#0D1317]">
                  {form.id_type === "PASSPORT" ? "Passport" : "ID"}
                </p>
                <p className="text-xs text-gray-500">
                  {form.id_file?.name || form.existing_id_file?.name || "—"}
                </p>
              </div>
              <p className="text-xs text-gray-600">{form.id_number || "—"}</p>
            </div>

            <div className="flex items-center justify-between rounded-lg border bg-gray-50 px-4 py-3">
              <div>
                <p className="text-sm font-medium text-[#0D1317]">
                  Alcohol (Optional)
                </p>
                <p className="text-xs text-gray-500">
                  {form.alcohol_license_file?.name ||
                    form.existing_alcohol_file?.name ||
                    "—"}
                </p>
              </div>
              <p className="text-xs text-gray-600">
                {form.alcohol_license || "—"}
              </p>
            </div>
          </div>
        </div>

        <div className="pt-2 border-t">
          <p className="text-sm font-semibold text-[#0D1317]">Bank</p>
          <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-gray-500">Bank</p>
              <p className="text-sm text-[#0D1317]">{form.bank_name || "—"}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Account Type</p>
              <p className="text-sm text-[#0D1317]">
                {form.bank_account_type || "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Account Number</p>
              <p className="text-sm text-[#0D1317]">
                {form.bank_account_number || "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Branch Code</p>
              <p className="text-sm text-[#0D1317]">
                {reviewItems.bankBranch || "—"}
              </p>
            </div>
          </div>
        </div>

        <div className="pt-2 border-t flex items-start gap-3">
          <input
            type="checkbox"
            id="terms"
            checked={acceptTerms}
            onChange={(e) => setAcceptTerms(e.target.checked)}
            className="mt-1"
          />
          <label htmlFor="terms" className="text-sm text-gray-700">
            I agree to the{" "}
            <a
              href="/terms-and-conditions"
              target="_blank"
              rel="noreferrer"
              className="text-blue-600 underline"
            >
              Terms & Conditions
            </a>
          </label>
        </div>
      </div>
    </div>
  );

  return (
    <div className="container mx-auto bg-white p-4 sm:p-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0D1317]">
            Franchise Management
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage all registered restaurants and franchises
          </p>
        </div>

        {!showForm && !viewingFranchise && (
          <Button
            onClick={() => {
              setEditingId(null);
              setForm({ ...emptyForm, operating_status: "suspended" });
              setStreetQuery("");
              setAcceptTerms(false);
              setUiStep(0);
              setShowForm(true);
            }}
            className="w-full gap-2 rounded-lg bg-[#035BA4] hover:bg-[#024a8a] sm:w-auto"
          >
            <Plus className="w-4 h-4" />
            Add Franchise
          </Button>
        )}
      </div>

      <div className="flex flex-col md:flex-row md:items-center gap-3 mb-6">
        <div className="relative w-full md:w-[420px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name, city, or manager..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full border border-gray-200 bg-white rounded-lg pl-9 pr-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#035BA4]/30"
          />
        </div>

        <Button
          type="button"
          variant="outline"
          size="icon"
          className="rounded-lg border-gray-200 bg-white self-start"
          title="Filter"
          onClick={() => {}}
        >
          <Filter className="w-4 h-4 text-gray-600" />
        </Button>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full rounded-lg border border-gray-200 bg-white sm:w-48">
            <SelectValue placeholder="All Status" />
          </SelectTrigger>
          <SelectContent className="bg-white">
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="suspended">Suspended</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="mt-2 text-left text-xs text-gray-500">
        Showing {filtered.length === 0 ? 0 : pageIndex * ITEMS_PER_PAGE + 1}–
        {Math.min((pageIndex + 1) * ITEMS_PER_PAGE, filtered.length)} of{" "}
        {filtered.length}
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {pageItems.map((f) => {
          const status = (
            f.operating_status ||
            f.operatingStatus ||
            "suspended"
          ).toLowerCase();
          return (
            <div
              key={f.id}
              className="bg-white rounded-lg border border-gray-200 p-6 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between mb-4">
                <h3 className="text-lg font-semibold text-[#0D1317]">
                  {f.name}
                </h3>
                <span
                  className={`px-3 py-1 text-xs font-medium rounded-full ${getStatusColor(
                    status
                  )}`}
                >
                  {status}
                </span>
              </div>

              <div className="space-y-3 mb-4">
                <div className="flex items-start gap-2 text-sm text-gray-600">
                  <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <span>
                    {f.city || "—"}
                    {f.province ? `, ${f.province}` : ""}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <User className="w-4 h-4 flex-shrink-0" />
                  <span>{f.manager_name || f.managerName || "—"}</span>
                </div>

                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Phone className="w-4 h-4 flex-shrink-0" />
                  <span>{f.phone_number || f.phoneNumber || "—"}</span>
                </div>

                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Mail className="w-4 h-4 flex-shrink-0" />
                  <span className="break-all">{f.email || "—"}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-gray-200 pt-4">
                <Button
                  variant="outline"
                  className="flex-1 gap-2"
                  onClick={async () => {
                    setViewingFranchise(f);
                    setDocsLoading(true);
                    try {
                      const res = await api.get(
                        `/api/franchises/${f.id}/documents`
                      );
                      setViewDocs(res.data || []);
                    } catch (e) {
                      console.error(e);
                      setViewDocs([]);
                    } finally {
                      setDocsLoading(false);
                    }
                  }}
                >
                  <Eye className="w-4 h-4" />
                  View
                </Button>

                <div className="relative" onClick={(e) => e.stopPropagation()}>
                  <Button
                    variant="outline"
                    size="icon"
                    title="More"
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpenMenuId((prev) => (prev === f.id ? null : f.id));
                    }}
                  >
                    <MoreVertical className="w-4 h-4" />
                  </Button>

                  {openMenuId === f.id && (
                    <div
                      className="absolute right-0 mt-2 w-40 rounded-md border border-gray-200 bg-white shadow-md z-50 overflow-hidden"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-gray-50"
                        onClick={() => {
                          setOpenMenuId(null);
                          handleEdit(f);
                        }}
                      >
                        <Pencil className="w-4 h-4" />
                        Edit
                      </button>

                      {isAdmin && (
                        <button
                          type="button"
                          className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                          onClick={() => {
                            setOpenMenuId(null);
                            handleDelete(f.id);
                          }}
                        >
                          <Trash2 className="w-4 h-4" />
                          Delete
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 flex items-center justify-center gap-3">
        <Button variant="outline" onClick={prevPage} disabled={pageIndex === 0}>
          ← Prev
        </Button>

        <div className="flex items-center gap-2">
          {Array.from({ length: totalPages }).map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setPageIndex(i)}
              className={[
                "h-2.5 w-2.5 rounded-full transition",
                i === pageIndex ? "bg-[#035BA4]" : "bg-gray-300 hover:bg-gray-400",
              ].join(" ")}
              aria-label={`Go to page ${i + 1}`}
            />
          ))}
        </div>

        <Button
          variant="outline"
          onClick={nextPage}
          disabled={pageIndex >= totalPages - 1}
        >
          Next →
        </Button>
      </div>

      <Dialog
        open={!!viewingFranchise}
        onOpenChange={(open) => {
          if (!open) setViewingFranchise(null);
        }}
      >
        <DialogContent
          className="max-w-4xl p-0 overflow-hidden bg-white"
          aria-describedby={undefined}
        >
          <DialogTitle className="sr-only">Franchise Details</DialogTitle>
          <DialogDescription className="sr-only">
            View franchise information
          </DialogDescription>

          <div className="px-6 py-4 border-b flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-lg font-semibold text-[#0D1317] truncate">
                {viewingFranchise?.name || "Franchise Details"}
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                Complete franchise registration details
              </p>
            </div>

            <div className="flex items-center gap-2">
              {(() => {
                const status = (
                  viewingFranchise?.operating_status ||
                  viewingFranchise?.operatingStatus ||
                  "suspended"
                ).toLowerCase();
                return (
                  <span
                    className={`px-3 py-1 text-xs font-medium rounded-full ${getStatusColor(
                      status
                    )}`}
                  >
                    {status}
                  </span>
                );
              })()}
            </div>
          </div>

          {viewingFranchise && (
            <div className="p-6 space-y-8 max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                <div className="space-y-8">
                  <div>
                    <div className="flex items-center gap-2 text-[#0D1317] font-semibold">
                      <Building2 className="w-4 h-4 text-[#035BA4]" />
                      <span>Franchise Details</span>
                    </div>

                    <div className="mt-4 space-y-3">
                      <div>
                        <p className="text-xs text-gray-500">Service Type</p>
                        <p className="text-sm text-[#0D1317]">
                          {formatServiceType(
                            getViewValue(
                              viewingFranchise,
                              "service_type",
                              "serviceType"
                            )
                          )}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-500">Food Type</p>
                        <p className="text-sm text-[#0D1317]">
                          {getViewValue(
                            viewingFranchise,
                            "food_type",
                            "foodType"
                          )}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-500">Halal Status</p>
                        <span className="inline-flex mt-1 px-3 py-1 text-xs font-medium rounded-full border border-gray-200 bg-white text-[#0D1317]">
                          {getViewValue(
                            viewingFranchise,
                            "food_compliance",
                            "foodCompliance"
                          )}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center gap-2 text-[#0D1317] font-semibold">
                      <MapPin className="w-4 h-4 text-[#035BA4]" />
                      <span>Franchise Location</span>
                    </div>

                    <div className="mt-4 space-y-2">
                      <div className="text-sm font-medium text-[#0D1317]">
                        {getViewValue(viewingFranchise, "street", "street")}
                      </div>
                      <div className="text-sm text-gray-600">
                        {getViewValue(viewingFranchise, "suburb", "suburb")}
                        {getViewValue(viewingFranchise, "city", "city") !== "—"
                          ? `, ${getViewValue(
                              viewingFranchise,
                              "city",
                              "city"
                            )}`
                          : ""}
                        {getViewValue(
                          viewingFranchise,
                          "province",
                          "province"
                        ) !== "—"
                          ? `, ${getViewValue(
                              viewingFranchise,
                              "province",
                              "province"
                            )}`
                          : ""}
                        {getViewValue(
                          viewingFranchise,
                          "postal_code",
                          "postalCode"
                        ) !== "—"
                          ? `, ${getViewValue(
                              viewingFranchise,
                              "postal_code",
                              "postalCode"
                            )}`
                          : ""}
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center gap-2 text-[#0D1317] font-semibold">
                      <User className="w-4 h-4 text-[#035BA4]" />
                      <span>Branch Manager</span>
                    </div>

                    <div className="mt-4 space-y-3">
                      <div>
                        <p className="text-xs text-gray-500">Name</p>
                        <p className="text-sm text-[#0D1317]">
                          {getViewValue(
                            viewingFranchise,
                            "manager_name",
                            "managerName"
                          )}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 text-sm text-gray-700">
                        <Mail className="w-4 h-4" />
                        <span className="break-all">
                          {getViewValue(viewingFranchise, "email", "email")}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-sm text-gray-700">
                        <Phone className="w-4 h-4" />
                        <span>
                          {getViewValue(
                            viewingFranchise,
                            "phone_number",
                            "phoneNumber"
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-8">
                  <div>
                    <div className="flex items-center gap-2 text-[#0D1317] font-semibold">
                      <FileText className="w-4 h-4 text-[#035BA4]" />
                      <span>Business Licenses</span>
                    </div>

                    <div className="mt-4 space-y-3">
                      <div>
                        <p className="text-xs text-gray-500">
                          Business License Number
                        </p>
                        <p className="text-sm text-[#0D1317] font-medium">
                          {(viewBusiness?.businessLicense || "").trim() || "—"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-500">Tax Number</p>
                        <p className="text-sm text-[#0D1317] font-medium">
                          {(viewTax?.taxNumber || "").trim() || "—"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-500">
                          {viewingIdType === "PASSPORT"
                            ? "Passport Number"
                            : "ID Number"}
                        </p>
                        <p className="text-sm text-[#0D1317] font-medium">
                          {(viewId?.idNumber || "").trim() || "—"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-500">Alcohol License</p>
                        <p className="text-sm text-[#0D1317] font-medium">
                          {(viewAlcohol?.alcoholLicense || "").trim() || "—"}
                        </p>
                      </div>

                      <div className="pt-2">
                        <p className="text-xs text-gray-500 mb-2">
                          Compliance Documents
                        </p>

                        {docsLoading ? (
                          <p className="text-sm text-gray-500">
                            Loading documents...
                          </p>
                        ) : viewDocs.length === 0 ? (
                          <p className="text-sm text-gray-500">
                            No compliance documents available
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {viewDocs.map((doc) => (
                              <div
                                key={doc.id}
                                className="flex items-center justify-between rounded-lg border bg-gray-50 px-4 py-3"
                              >
                                <div className="min-w-0">
                                  <p className="text-sm font-medium text-[#0D1317]">
                                    {String(doc.documentType || "").replaceAll(
                                      "_",
                                      " "
                                    )}
                                  </p>
                                  <p className="text-xs text-gray-500 truncate">
                                    {doc.originalFilename}
                                  </p>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => openDoc(doc)}
                                  className="text-sm px-3 py-1 rounded bg-blue-600 text-white hover:bg-blue-700"
                                >
                                  View
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center gap-2 text-[#0D1317] font-semibold">
                      <Landmark className="w-4 h-4 text-[#035BA4]" />
                      <span>Bank Details</span>
                    </div>

                    <div className="mt-4 space-y-3">
                      <div>
                        <p className="text-xs text-gray-500">Bank</p>
                        <p className="text-sm text-[#0D1317] font-medium">
                          {viewingFranchise.bankDetails?.bankName || "—"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-500">Account Number</p>
                        <p className="text-sm text-[#0D1317] font-medium">
                          {viewingFranchise.bankDetails?.bankAccountNumber ||
                            "—"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-500">Account Type</p>
                        <p className="text-sm text-[#0D1317] font-medium">
                          {viewingFranchise.bankDetails?.bankAccountType || "—"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-500">Branch Code</p>
                        <p className="text-sm text-[#0D1317] font-medium">
                          {viewingFranchise.bankDetails?.bankBranchCode || "—"}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2 text-[#0D1317] font-semibold">
                  <Clock className="w-4 h-4 text-[#035BA4]" />
                  <span>Operating Hours</span>
                </div>

                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-6">
                  {[
                    [
                      "Monday",
                      "mon_fri_open",
                      "mon_fri_close",
                      "monFriOpen",
                      "monFriClose",
                    ],
                    [
                      "Tuesday",
                      "mon_fri_open",
                      "mon_fri_close",
                      "monFriOpen",
                      "monFriClose",
                    ],
                    [
                      "Wednesday",
                      "mon_fri_open",
                      "mon_fri_close",
                      "monFriOpen",
                      "monFriClose",
                    ],
                    [
                      "Thursday",
                      "mon_fri_open",
                      "mon_fri_close",
                      "monFriOpen",
                      "monFriClose",
                    ],
                    [
                      "Friday",
                      "mon_fri_open",
                      "mon_fri_close",
                      "monFriOpen",
                      "monFriClose",
                    ],
                    [
                      "Saturday",
                      "saturday_open",
                      "saturday_close",
                      "saturdayOpen",
                      "saturdayClose",
                    ],
                    [
                      "Sunday",
                      "sunday_open",
                      "sunday_close",
                      "sundayOpen",
                      "sundayClose",
                    ],
                    [
                      "Public Holiday",
                      "public_open",
                      "public_close",
                      "publicOpen",
                      "publicClose",
                    ],
                  ].map(([label, sOpen, sClose, cOpen, cClose]) => (
                    <div
                      key={label}
                      className="flex items-center justify-between"
                    >
                      <p className="text-sm font-medium text-[#0D1317]">
                        {label}
                      </p>
                      <p className="text-sm text-gray-600">
                        {formatTimeRange(
                          getViewValue(viewingFranchise, sOpen, cOpen, ""),
                          getViewValue(viewingFranchise, sClose, cClose, "")
                        )}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="p-4 border-t bg-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                className="gap-2"
                onClick={() => {
                  const f = viewingFranchise;
                  setViewingFranchise(null);
                  if (f) handleEdit(f);
                }}
              >
                <Pencil className="w-4 h-4" />
                Edit
              </Button>

              {isAdmin && (
                <Button
                  variant="outline"
                  className="gap-2 text-red-600 hover:text-red-700 hover:bg-red-50"
                  onClick={() => {
                    const f = viewingFranchise;
                    setViewingFranchise(null);
                    if (f?.id) handleDelete(f.id);
                  }}
                >
                  <Trash2 className="w-4 h-4" />
                  Delete
                </Button>
              )}
            </div>

            <Button
              className="bg-[#035BA4] hover:bg-[#024a8a]"
              onClick={() => setViewingFranchise(null)}
            >
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={showForm}
        onOpenChange={(open) => {
          if (!open) resetForm();
          else setShowForm(true);
        }}
      >
        <DialogContent
          className="max-w-4xl p-0 overflow-hidden bg-white"
          aria-describedby={undefined}
          onPointerDownOutside={(e) => {
            // Allow clicking Google Places autocomplete suggestions
            const target = e.detail?.originalEvent?.target || e.target;
            if (target?.closest?.(".pac-container")) {
              e.preventDefault();
            }
          }}
          onFocusOutside={(e) => {
            // Allow focus to move to Google Places autocomplete dropdown
            const target = e.detail?.originalEvent?.target || e.target;
            if (target?.closest?.(".pac-container")) {
              e.preventDefault();
            }
          }}
          onInteractOutside={(e) => {
            // Prevent Radix Dialog from closing when interacting with
            // Google Places autocomplete suggestions (.pac-container)
            const target = e.detail?.originalEvent?.target || e.target;
            if (target?.closest?.(".pac-container")) {
              e.preventDefault();
            }
          }}
        >
          <DialogTitle className="sr-only">Franchise Registration</DialogTitle>
          <DialogDescription className="sr-only">
            Register or edit a franchise
          </DialogDescription>

          <div className="p-6 border-b bg-white flex items-start justify-between">
            <div>
              <h2 className="text-lg font-semibold text-[#0D1317]">
                {isEditing ? "Edit Franchise" : "Add Franchise"}
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                {isEditing
                  ? "Update the franchise information below."
                  : "Complete the registration form to add a new franchise to the system."}
              </p>
            </div>
          </div>

          {!isEditing && (
            <div className="px-6 pt-5 bg-white">
              <div className="flex items-start justify-between gap-6">
                {uiSteps.map((s) => {
                  const active = uiStep === s.id;
                  const done = uiStep > s.id;
                  return (
                    <div key={s.id} className="flex-1">
                      <div className="flex flex-col items-center">
                        <div
                          className={[
                            "w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold",
                            active || done
                              ? "bg-[#035BA4] text-white"
                              : "bg-gray-100 text-gray-500",
                          ].join(" ")}
                        >
                          {s.id + 1}
                        </div>
                        <p className="mt-2 text-[11px] text-center leading-tight text-gray-700">
                          {s.title}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-2 bg-[#035BA4] transition-all duration-300"
                  style={{ width: `${((uiStep + 1) / UI_TOTAL_STEPS) * 100}%` }}
                />
              </div>
            </div>
          )}

          <div className="p-6 bg-white max-h-[68vh] overflow-y-auto space-y-8">
            {isEditing ? (
              <>
                {renderStep0()}
                <div className="border-t pt-6" />
                {renderStep1()}
                <div className="border-t pt-6" />
                {renderStep2()}
                <div className="border-t pt-6" />
                {renderStep3()}
              </>
            ) : (
              <>
                {uiStep === 0 && renderStep0()}
                {uiStep === 1 && renderStep1()}
                {uiStep === 2 && renderStep2()}
                {uiStep === 3 && renderStep3()}
                {uiStep === 4 && renderStep4()}
              </>
            )}
          </div>

          <div className="p-4 border-t bg-white flex items-center justify-between">
            {isEditing ? (
              <>
                <Button variant="outline" onClick={resetForm}>
                  Cancel
                </Button>

                <Button
                  className="bg-[#035BA4] hover:bg-[#024a8a]"
                  disabled={loading}
                  onClick={handleAddOrUpdate}
                >
                  {loading ? "Saving..." : "Save Changes"}
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="outline"
                  onClick={prevStep}
                  disabled={uiStep === 0}
                >
                  ← Previous
                </Button>

                <div className="flex items-center gap-2">
                  {uiStep === 4 && (
                    <Button variant="outline" onClick={() => setUiStep(0)}>
                      Edit
                    </Button>
                  )}

                  <Button
                    className="bg-[#035BA4] hover:bg-[#024a8a]"
                    disabled={loading}
                    onClick={() => {
                      if (uiStep < UI_TOTAL_STEPS - 1) nextStep();
                      else handleAddOrUpdate();
                    }}
                  >
                    {uiStep === UI_TOTAL_STEPS - 1
                      ? loading
                        ? "Processing..."
                        : "Submit"
                      : "Next →"}
                  </Button>
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default FranchisePage;