import { useEffect, useMemo, useState } from "react";
import api from "../../lib/api";
import { authStorage } from "../../lib/authStorage";
import { DialogContent, DialogTitle, DialogDescription } from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import GoogleAddressInput from "./GoogleAddressInput";

const BANK_RULES = {
  FNB: { branch: "250655", min: 9, max: 11 },
  ABSA: { branch: "632005", min: 9, max: 11 },
  "Standard Bank": { branch: "051001", min: 9, max: 11 },
  Capitec: { branch: "470010", min: 10, max: 10 },
  "Capitec Business": { branch: "450105", min: 9, max: 10 },
  Nedbank: { branch: "198765", min: 9, max: 11 },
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
  phone_number: "+27",
  operating_status: "inactive",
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
  tax_number: "",
  tax_file: null,
  id_type: "ID",
  id_number: "",
  id_file: null,
  alcohol_license: "",
  alcohol_license_file: null,
  bank_name: "",
  bank_account_type: "",
  bank_account_number: "",
  bank_branch_code: "",
};

const isValidSATaxNumber = (tax) =>
  /^\d{10}$/.test(tax) && !tax.startsWith("0");

const isValidAlcoholLicense = (license) => {
  if (!license) return true;
  return /^[A-Za-z0-9\/-]{6,12}$/.test(license);
};

const isValidPassportNumber = (passport) =>
  /^[A-Z0-9]{6,12}$/i.test((passport || "").trim());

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

const getStatusColor = (status) => {
  switch ((status || "").toLowerCase()) {
    case "active":
      return "bg-green-100 text-green-700";
    case "pending":
      return "bg-yellow-100 text-yellow-700";
    case "inactive":
    default:
      return "bg-gray-100 text-gray-700";
  }
};

export default function FranchiseWizard({
  initialManagerName = "",
  initialManagerEmail = "",
  initialManagerPhone = "+27",
  onComplete,
  onBackToAccount,
}) {
  const [form, setForm] = useState({ ...emptyForm });
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [uiStep, setUiStep] = useState(0);
  const [loading, setLoading] = useState(false);

  const userRole = authStorage.get("role") || "";
  const isAdmin = userRole === "ADMINISTRATOR";
  const canChangeStatus = isAdmin;

  useEffect(() => {
    setForm((p) => ({
      ...p,
      manager_name: initialManagerName || p.manager_name,
      email: initialManagerEmail || p.email,
      phone_number: initialManagerPhone || p.phone_number,
      operating_status: canChangeStatus ? p.operating_status || "inactive" : "inactive",
    }));
  }, [initialManagerName, initialManagerEmail, initialManagerPhone, canChangeStatus]);

  const uiSteps = useMemo(
    () => [
      { id: 0, title: "Franchise & Store" },
      { id: 1, title: "Manager & Licenses" },
      { id: 2, title: "Operating Hours" },
      { id: 3, title: "Bank & Documents" },
      { id: 4, title: "Review & Submit" },
    ],
    []
  );
  const UI_TOTAL_STEPS = uiSteps.length;

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === "phone_number") {
      let digits = value.replace(/\D/g, "");
      if (digits.startsWith("0")) digits = digits.slice(1);
      if (digits.startsWith("27")) digits = digits.slice(2);
      digits = digits.slice(0, 9);
      setForm((p) => ({ ...p, phone_number: "+27" + digits }));
      return;
    }

    if (name === "bank_account_number") {
      setForm((p) => ({ ...p, bank_account_number: value.replace(/\D/g, "") }));
      return;
    }

    setForm((p) => ({ ...p, [name]: value }));
  };

  const handleComplianceFileUpload = (e, type) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== "application/pdf") {
      alert("Only PDF documents are allowed.");
      e.target.value = "";
      return;
    }

    setForm((p) => ({ ...p, [type]: file }));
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
      if (!form.business_license_file)
        return alert("Business License document is required."), false;

      if (!form.tax_number.trim())
        return alert("Tax Number is required."), false;
      if (!isValidSATaxNumber(form.tax_number))
        return alert("Invalid South African Tax Number."), false;
      if (!form.tax_file) return alert("Tax document is required."), false;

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

      if (!form.id_file)
        return (
          alert(
            form.id_type === "PASSPORT"
              ? "Passport document is required."
              : "ID document is required."
          ),
          false
        );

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

  const uploadDocument = async (franchiseId, file, documentType) => {
    if (!file) return;
    const formData = new FormData();
    formData.append("file", file);
    formData.append("documentType", documentType);

    await api.post(`/api/franchises/${franchiseId}/documents`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  };

  const handleSubmitFinal = async () => {
    if (!acceptTerms) {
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
        operating_status: canChangeStatus ? form.operating_status : "inactive",
        latitude: form.latitude ? Number(form.latitude) : null,
        longitude: form.longitude ? Number(form.longitude) : null,
        food_type: form.food_type,
        food_compliance: form.food_compliance,
        business_license: form.business_license,
        alcohol_license: form.alcohol_license,
        tax_number: form.tax_number,
        id_number: form.id_number,
        id_type: form.id_type,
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

      const res = await api.post("/api/franchises", payload);
      const franchiseId = res.data?.id;
      if (!franchiseId) throw new Error("Franchise created but id missing.");

      await uploadDocument(franchiseId, form.business_license_file, "BUSINESS_LICENSE");
      await uploadDocument(franchiseId, form.tax_file, "TAX");
      await uploadDocument(franchiseId, form.id_file, "ID");
      if (form.alcohol_license_file)
        await uploadDocument(franchiseId, form.alcohol_license_file, "ALCOHOL");

      alert("Franchise created successfully!");
      onComplete?.(res.data);
      authStorage.remove("token");
      authStorage.remove("role");
      window.location.href = "/login";
    } catch (err) {
      console.error(err?.response || err);
      alert(err?.response?.data?.message || "Save failed. Check console.");
    } finally {
      setLoading(false);
    }
  };

  const formatTimeRange = (open, close) => (!open || !close ? "—" : `${open} - ${close}`);

  const docLabel = (file) => (file ? file.name : "—");

  const reviewItems = useMemo(() => {
    const addr = `${form.street}, ${form.suburb}, ${form.city}, ${form.province}${
      form.postal_code ? `, ${form.postal_code}` : ""
    }`;
    const bankRule = form.bank_name ? BANK_RULES[form.bank_name] : null;
    return { address: addr, bankBranch: bankRule?.branch || form.bank_branch_code || "" };
  }, [form]);

  return (
    <DialogContent
      className="max-w-4xl p-0 overflow-hidden bg-white"
      aria-describedby={undefined}
      onPointerDownOutside={(e) => {
        const target = e.detail?.originalEvent?.target || e.target;
        if (target?.closest?.(".pac-container")) {
          e.preventDefault();
        }
      }}
      onFocusOutside={(e) => {
        const target = e.detail?.originalEvent?.target || e.target;
        if (target?.closest?.(".pac-container")) {
          e.preventDefault();
        }
      }}
      onInteractOutside={(e) => {
        const target = e.detail?.originalEvent?.target || e.target;
        if (target?.closest?.(".pac-container")) {
          e.preventDefault();
        }
      }}
    >
      <DialogTitle className="sr-only">Franchise Registration</DialogTitle>
      <DialogDescription className="sr-only">Register franchise with steps</DialogDescription>

      <div className="p-6 border-b bg-white flex items-start justify-between">
        <div>
          <h2 className="text-lg font-semibold text-[#0D1317]">Franchise Registration</h2>
          <p className="text-sm text-gray-500 mt-1">Complete the franchise registration steps.</p>
        </div>
      </div>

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
                      active || done ? "bg-[#035BA4] text-white" : "bg-gray-100 text-gray-500",
                    ].join(" ")}
                  >
                    {s.id + 1}
                  </div>
                  <p className="mt-2 text-[11px] text-center leading-tight text-gray-700">{s.title}</p>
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

      <div className="p-6 bg-white max-h-[68vh] overflow-y-auto space-y-8">
        {uiStep === 0 && (
          <>
            <div className="space-y-4">
              <h3 className="text-xl font-semibold text-[#0D1317]">Franchise Details</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700">Franchise name</label>
                  <Input className="mt-1" name="name" value={form.name} onChange={handleChange} placeholder="Enter franchise name" />
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700">Operating Status</label>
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
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                  {!canChangeStatus && (
                    <p className="text-xs text-gray-500 mt-1">Operating status can only be changed by an Administrator.</p>
                  )}
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700">Service type</label>
                  <Select value={form.service_type} onValueChange={(v) => setForm((p) => ({ ...p, service_type: v }))}>
                    <SelectTrigger className="mt-1 bg-white">
                      <SelectValue placeholder="Select service type" />
                    </SelectTrigger>
                    <SelectContent className="bg-white">
                      <SelectItem value="Delivery">Delivery</SelectItem>
                      <SelectItem value="Collect">Collect</SelectItem>
                      <SelectItem value="Delivery & Collect">Delivery + Collect</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700">Type of food</label>
                  <Select value={form.food_type} onValueChange={(v) => setForm((p) => ({ ...p, food_type: v }))}>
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
                <label className="text-sm font-medium text-gray-700">Halal status</label>
                <div className="mt-2 flex items-center gap-6">
                  <label className="flex items-center gap-2 text-sm text-gray-700">
                    <input type="radio" name="food_compliance" value="Halal" checked={form.food_compliance === "Halal"} onChange={handleChange} />
                    Halal
                  </label>
                  <label className="flex items-center gap-2 text-sm text-gray-700">
                    <input type="radio" name="food_compliance" value="Non-Halal" checked={form.food_compliance === "Non-Halal"} onChange={handleChange} />
                    Non-Halal
                  </label>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-[#0D1317]">Store Address</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="text-sm font-medium text-gray-700">Street</label>
                  <GoogleAddressInput
                    apiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY}
                    defaultValue={form.street}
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

                      const lat = place?.location?.lat?.();
                      const lng = place?.location?.lng?.();

                      setForm((p) => ({
                        ...p,
                        street: [streetNumber, route].filter(Boolean).join(" ") || p.street,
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
                  <Input className="mt-1 bg-white" name="suburb" value={form.suburb} onChange={handleChange} placeholder="Enter suburb" />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">City</label>
                  <Input className="mt-1 bg-white" name="city" value={form.city} onChange={handleChange} placeholder="Enter city" />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Province</label>
                  <Input className="mt-1 bg-white" name="province" value={form.province} onChange={handleChange} placeholder="Enter province" />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Postal code</label>
                  <Input className="mt-1 bg-white" name="postal_code" value={form.postal_code} onChange={handleChange} placeholder="Enter postal code" />
                </div>
              </div>
            </div>
          </>
        )}

        {uiStep === 1 && (
          <div className="space-y-6">
            <div className="space-y-3">
              <h3 className="text-xl font-semibold text-[#0D1317]">Manager & Licenses</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="text-sm font-medium text-gray-700">Manager Name</label>
                  <Input className="mt-1" name="manager_name" value={form.manager_name} onChange={handleChange} placeholder="Enter manager name" />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Manager Email</label>
                  <Input className="mt-1" type="email" name="email" value={form.email} onChange={handleChange} placeholder="name@example.com" />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Manager Phone</label>
                  <Input className="mt-1" name="phone_number" value={form.phone_number} onChange={handleChange} placeholder="+27XXXXXXXXX" />
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="text-sm font-semibold text-gray-700">Licenses & Documents</h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700">Business License Number</label>
                  <Input className="mt-1" name="business_license" value={form.business_license} onChange={handleChange} placeholder="YYYY/NNNNNN/07" />
                  <label className="text-sm font-medium text-gray-700 mt-3 block">Upload Business License (PDF)</label>
                  <input type="file" onChange={(e) => handleComplianceFileUpload(e, "business_license_file")} className="mt-1 w-full border rounded-md px-3 py-2 bg-white text-sm" />
                  <p className="text-xs text-gray-600 mt-1">{docLabel(form.business_license_file)}</p>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700">Tax Number</label>
                  <Input
                    className="mt-1"
                    name="tax_number"
                    value={form.tax_number}
                    onChange={(e) => setForm((p) => ({ ...p, tax_number: e.target.value.replace(/\D/g, "").slice(0, 10) }))}
                    placeholder="10-digit SARS Tax Number"
                  />
                  <label className="text-sm font-medium text-gray-700 mt-3 block">Upload Tax Document (PDF)</label>
                  <input type="file" onChange={(e) => handleComplianceFileUpload(e, "tax_file")} className="mt-1 w-full border rounded-md px-3 py-2 bg-white text-sm" />
                  <p className="text-xs text-gray-600 mt-1">{docLabel(form.tax_file)}</p>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700">ID Type</label>
                  <Select
                    value={form.id_type}
                    onValueChange={(v) => setForm((p) => ({ ...p, id_type: v, id_number: "", id_file: null }))}
                  >
                    <SelectTrigger className="mt-1 bg-white border border-gray-300">
                      <SelectValue placeholder="Select ID type" />
                    </SelectTrigger>
                    <SelectContent className="bg-white">
                      <SelectItem value="ID">South African ID</SelectItem>
                      <SelectItem value="PASSPORT">Passport</SelectItem>
                    </SelectContent>
                  </Select>

                  <label className="text-sm font-medium text-gray-700 mt-3 block">{form.id_type === "PASSPORT" ? "Passport Number" : "ID Number"}</label>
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
                        setForm((p) => ({ ...p, id_number: raw.replace(/\D/g, "").slice(0, 13) }));
                      }
                    }}
                    placeholder={form.id_type === "PASSPORT" ? "e.g. A1234567" : "13-digit South African ID"}
                  />

                  <label className="text-sm font-medium text-gray-700 mt-3 block">Upload {form.id_type === "PASSPORT" ? "Passport" : "ID"} Document (PDF)</label>
                  <input type="file" onChange={(e) => handleComplianceFileUpload(e, "id_file")} className="mt-1 w-full border rounded-md px-3 py-2 bg-white text-sm" />
                  <p className="text-xs text-gray-600 mt-1">{docLabel(form.id_file)}</p>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700">Alcohol License (Optional)</label>
                  <Input
                    className="mt-1"
                    name="alcohol_license"
                    value={form.alcohol_license}
                    onChange={(e) => {
                      const value = e.target.value.toUpperCase().replace(/[^A-Z0-9\/-]/g, "");
                      setForm((p) => ({ ...p, alcohol_license: value.slice(0, 12) }));
                    }}
                    placeholder="e.g. ABC/12345"
                  />
                  <label className="text-sm font-medium text-gray-700 mt-3 block">Upload Alcohol License (PDF)</label>
                  <input type="file" onChange={(e) => handleComplianceFileUpload(e, "alcohol_license_file")} className="mt-1 w-full border rounded-md px-3 py-2 bg-white text-sm" />
                  <p className="text-xs text-gray-600 mt-1">{docLabel(form.alcohol_license_file)}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {uiStep === 2 &&
          (() => {
            const rows = [
              { key: "mon", label: "Monday", openKey: "mon_fri_open", closeKey: "mon_fri_close" },
              { key: "tue", label: "Tuesday", openKey: "mon_fri_open", closeKey: "mon_fri_close" },
              { key: "wed", label: "Wednesday", openKey: "mon_fri_open", closeKey: "mon_fri_close" },
              { key: "thu", label: "Thursday", openKey: "mon_fri_open", closeKey: "mon_fri_close" },
              { key: "fri", label: "Friday", openKey: "mon_fri_open", closeKey: "mon_fri_close" },
              { key: "sat", label: "Saturday", openKey: "saturday_open", closeKey: "saturday_close" },
              { key: "sun", label: "Sunday", openKey: "sunday_open", closeKey: "sunday_close" },
              { key: "pub", label: "Public Holiday", openKey: "public_open", closeKey: "public_close" },
            ];

            const getVal = (k) => form[k] || "";
            const setVal = (k, v) => setForm((p) => ({ ...p, [k]: v }));
            const isClosed = (openKey, closeKey) => !getVal(openKey) && !getVal(closeKey);

            const setClosed = (openKey, closeKey, closed) => {
              if (closed) setForm((p) => ({ ...p, [openKey]: "", [closeKey]: "" }));
              else
                setForm((p) => ({
                  ...p,
                  [openKey]: p[openKey] || "09:00",
                  [closeKey]: p[closeKey] || "22:00",
                }));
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
                  <h3 className="text-xl font-semibold text-[#0D1317]">Operating Hours</h3>
                  <label className="flex items-center gap-2 text-sm text-gray-700 select-none">
                    <input type="checkbox" checked={sameEveryDay} onChange={(e) => applySameHours(e.target.checked)} />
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
                        <div key={r.key} className="grid grid-cols-[1.2fr_.6fr_1fr_1fr] gap-3 px-4 py-3 items-center">
                          <div className="text-sm font-medium text-[#0D1317]">{r.label}</div>
                          <div>
                            <input type="checkbox" checked={closed} onChange={(e) => setClosed(r.openKey, r.closeKey, e.target.checked)} />
                          </div>
                          <div>
                            <Input type="time" className="bg-white" value={getVal(r.openKey)} disabled={closed} onChange={(e) => setVal(r.openKey, e.target.value)} />
                          </div>
                          <div>
                            <Input type="time" className="bg-white" value={getVal(r.closeKey)} disabled={closed} onChange={(e) => setVal(r.closeKey, e.target.value)} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <p className="text-xs text-gray-500">Tick "Closed" for non-trading days. You can set different hours for weekends.</p>
              </div>
            );
          })()}

        {uiStep === 3 && (
          <div className="space-y-4">
            <h3 className="text-xl font-semibold text-[#0D1317]">Bank & Documents</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-700">Bank</label>
                <Select
                  value={form.bank_name}
                  onValueChange={(v) => {
                    const rule = BANK_RULES[v];
                    setForm((p) => ({ ...p, bank_name: v, bank_branch_code: rule?.branch || "" }));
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
                <label className="text-sm font-medium text-gray-700">Account Type</label>
                <Select value={form.bank_account_type} onValueChange={(v) => setForm((p) => ({ ...p, bank_account_type: v }))}>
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
                <label className="text-sm font-medium text-gray-700">Account Number</label>
                <Input className="mt-1" name="bank_account_number" value={form.bank_account_number} onChange={handleChange} placeholder="e.g. 1234567890" />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">Branch Code</label>
                <Input className="mt-1 bg-gray-50" name="bank_branch_code" value={form.bank_branch_code} readOnly />
              </div>
            </div>
          </div>
        )}

        {uiStep === 4 && (
          <div className="space-y-6">
            <h3 className="text-xl font-semibold text-[#0D1317]">Review & Submit</h3>

            <div className="rounded-lg border bg-white p-4 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-gray-500">Franchise Name</p>
                  <p className="text-sm text-[#0D1317]">{form.name || "—"}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Status</p>
                  <span className={`inline-flex mt-1 px-3 py-1 text-xs font-medium rounded-full ${getStatusColor(form.operating_status)}`}>
                    {canChangeStatus ? form.operating_status : "inactive"}
                  </span>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Service Type</p>
                  <p className="text-sm text-[#0D1317]">{form.service_type || "—"}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Food Type</p>
                  <p className="text-sm text-[#0D1317]">{form.food_type || "—"}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Food Compliance</p>
                  <p className="text-sm text-[#0D1317]">{form.food_compliance || "—"}</p>
                </div>
                <div className="md:col-span-2">
                  <p className="text-xs text-gray-500">Address</p>
                  <p className="text-sm text-[#0D1317]">{reviewItems.address || "—"}</p>
                </div>
              </div>

              <div className="pt-2 border-t">
                <p className="text-sm font-semibold text-[#0D1317]">Manager</p>
                <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-gray-500">Name</p>
                    <p className="text-sm text-[#0D1317]">{form.manager_name || "—"}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Email</p>
                    <p className="text-sm text-[#0D1317] break-all">{form.email || "—"}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Phone</p>
                    <p className="text-sm text-[#0D1317]">{form.phone_number || "—"}</p>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t">
                <p className="text-sm font-semibold text-[#0D1317]">Compliance Documents</p>
                <div className="mt-2 space-y-2">
                  <div className="flex items-center justify-between rounded-lg border bg-gray-50 px-4 py-3">
                    <div>
                      <p className="text-sm font-medium text-[#0D1317]">Business License</p>
                      <p className="text-xs text-gray-500">{form.business_license_file?.name || "—"}</p>
                    </div>
                    <p className="text-xs text-gray-600">{form.business_license || "—"}</p>
                  </div>

                  <div className="flex items-center justify-between rounded-lg border bg-gray-50 px-4 py-3">
                    <div>
                      <p className="text-sm font-medium text-[#0D1317]">Tax</p>
                      <p className="text-xs text-gray-500">{form.tax_file?.name || "—"}</p>
                    </div>
                    <p className="text-xs text-gray-600">{form.tax_number || "—"}</p>
                  </div>

                  <div className="flex items-center justify-between rounded-lg border bg-gray-50 px-4 py-3">
                    <div>
                      <p className="text-sm font-medium text-[#0D1317]">{form.id_type === "PASSPORT" ? "Passport" : "ID"}</p>
                      <p className="text-xs text-gray-500">{form.id_file?.name || "—"}</p>
                    </div>
                    <p className="text-xs text-gray-600">{form.id_number || "—"}</p>
                  </div>

                  <div className="flex items-center justify-between rounded-lg border bg-gray-50 px-4 py-3">
                    <div>
                      <p className="text-sm font-medium text-[#0D1317]">Alcohol (Optional)</p>
                      <p className="text-xs text-gray-500">{form.alcohol_license_file?.name || "—"}</p>
                    </div>
                    <p className="text-xs text-gray-600">{form.alcohol_license || "—"}</p>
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
                    <p className="text-sm text-[#0D1317]">{form.bank_account_type || "—"}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Account Number</p>
                    <p className="text-sm text-[#0D1317]">{form.bank_account_number || "—"}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Branch Code</p>
                    <p className="text-sm text-[#0D1317]">{reviewItems.bankBranch || "—"}</p>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t flex items-start gap-3">
                <input type="checkbox" id="terms" checked={acceptTerms} onChange={(e) => setAcceptTerms(e.target.checked)} className="mt-1" />
                <label htmlFor="terms" className="text-sm text-gray-700">
                  I agree to the{" "}
                  <a href="/terms-and-conditions" target="_blank" rel="noreferrer" className="text-blue-600 underline">
                    Terms & Conditions
                  </a>
                </label>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="p-4 border-t bg-white flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={uiStep === 0 ? onBackToAccount : prevStep}>
            ← {uiStep === 0 ? "Back to Account" : "Previous"}
          </Button>

          {uiStep === UI_TOTAL_STEPS - 1 && (
            <Button variant="outline" onClick={() => setUiStep(0)}>
              Edit
            </Button>
          )}
        </div>

        <Button
          className="bg-[#035BA4] hover:bg-[#024a8a]"
          disabled={loading}
          onClick={() => {
            if (uiStep < UI_TOTAL_STEPS - 1) nextStep();
            else handleSubmitFinal();
          }}
        >
          {uiStep === UI_TOTAL_STEPS - 1 ? (loading ? "Processing..." : "Submit") : "Next →"}
        </Button>
      </div>
    </DialogContent>
  );
}
