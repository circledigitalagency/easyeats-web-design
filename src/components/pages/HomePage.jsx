import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import ReactGoogleAutocomplete from "react-google-autocomplete";
import {
  Bike,
  Facebook,
  Twitter,
  MessageCircle,
  Menu,
  ChevronRight,
  Eye,
  EyeOff,
  X,
  Upload,
  Check,
  CircleCheck,
} from "lucide-react";
import api from "../../lib/api";
import { useAuth } from "../context/AuthContext";
import heroImage from "../../assets/image.jpeg";
import OtpVerificationModal from "../franchise/OtpVerificationModal";
import AccountRecoveryModal from "../AccountRecoveryModal";
import SupportFormSection from "./SupportFormSection";
import { useCurrentTerms } from "../../hooks/useCurrentTerms";
import { SA_ACCOUNT_TYPES } from "../../lib/saBankValidation";
import {
  resolveDraftStore,
  loadRegistrationDraft,
  saveRegistrationDraft,
  clearRegistrationDraft,
} from "../../lib/publicRegistrationDraft";

// Display labels for the approved business account types. The stored value
// (right-hand side) stays as one of SA_ACCOUNT_TYPES so validation and the
// submission payload are unaffected.
const ACCOUNT_TYPE_LABELS = {
  Cheque: "Business Current / Cheque",
  Savings: "Business Savings",
  Transmission: "Business Transmission",
};
// Ordered options derived from the canonical SA_ACCOUNT_TYPES.
const ACCOUNT_TYPE_OPTIONS = SA_ACCOUNT_TYPES.map((value) => ({
  value, // stored/submitted value
  label: ACCOUNT_TYPE_LABELS[value], // displayed business label
}));

// BR-P-166 / FR-670–673, FR-722: only approved, configured social destinations
// are shown. URLs are sourced from build configuration (owner-approved values,
// OI-01) rather than hard-coded here. A control whose URL is absent or invalid
// is hidden (FR-722) instead of pointing at a guessed destination.
const isValidHttpsUrl = (value) => {
  if (!value) return false;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
};

const SOCIAL_LINKS = [
  {
    key: "facebook",
    label: "EasyEats on Facebook",
    url: import.meta.env.VITE_SOCIAL_FACEBOOK_URL,
    icon: Facebook,
    bg: "#1877f2",
  },
  {
    key: "whatsapp",
    label: "EasyEats on WhatsApp",
    url: import.meta.env.VITE_SOCIAL_WHATSAPP_URL,
    icon: MessageCircle,
    bg: "#16a34a",
  },
  {
    key: "x",
    label: "EasyEats on X",
    url: import.meta.env.VITE_SOCIAL_X_URL,
    icon: Twitter,
    bg: "#000000",
  },
].filter((link) => isValidHttpsUrl(link.url));

const createOwner = (index = 1) => ({
  id: index,
  name: "",
  surname: "",
  email: "",
  phone_number: "+27",
  id_file: null,
});

// EES-1168 (Kenneth, 15 Oct 2026): supported South African banks and their
// read-only universal branch codes. ZA-domiciled accounts only. NO "Other" option,
// no manual bank name / branch-code override. The branch code is derived from the
// selected bank and shown read-only (leading zeros preserved — codes are strings).
// Baseline per the Franchise Page source doc; excludes Bank Windhoek, Absa-Ithala,
// HSBC and Sasfin (SA operations ceased) and Standard Chartered (unresolved status).
const BANK_RULES = {
  Absa: { branch: "632005", min: 9, max: 11 },
  "Access Bank South Africa": { branch: "410105", min: 9, max: 11 },
  "African Bank": { branch: "430000", min: 10, max: 13 },
  "Albaraka Bank": { branch: "800000", min: 9, max: 11 },
  "Bank Zero": { branch: "888000", min: 9, max: 11 },
  "Bidvest Bank": { branch: "462005", min: 9, max: 12 },
  "Capitec Bank": { branch: "470010", min: 10, max: 10 },
  "Capitec Business": { branch: "450105", min: 9, max: 10 },
  "China Construction Bank": { branch: "586666", min: 9, max: 11 },
  "Citibank South Africa": { branch: "350005", min: 9, max: 11 },
  "Discovery Bank": { branch: "679000", min: 10, max: 11 },
  "Finbond Mutual Bank": { branch: "589000", min: 9, max: 11 },
  FNB: { branch: "250655", min: 9, max: 11 },
  "Grindrod Bank": { branch: "584000", min: 9, max: 12 },
  Investec: { branch: "580105", min: 10, max: 11 },
  "JPMorgan Chase": { branch: "432000", min: 9, max: 11 },
  Nedbank: { branch: "198765", min: 9, max: 11 },
  "Postbank South Africa": { branch: "460005", min: 9, max: 11 },
  "Standard Bank": { branch: "051001", min: 9, max: 11 },
  TymeBank: { branch: "678910", min: 10, max: 12 },
};

const COUNTRY_CODES = [
  { country: "Algeria", flag: "🇩🇿", code: "+213", maxLength: 9 },
  { country: "Angola", flag: "🇦🇴", code: "+244", maxLength: 9 },
  { country: "Benin", flag: "🇧🇯", code: "+229", maxLength: 8 },
  { country: "Botswana", flag: "🇧🇼", code: "+267", maxLength: 8 },
  { country: "Burkina Faso", flag: "🇧🇫", code: "+226", maxLength: 8 },
  { country: "Burundi", flag: "🇧🇮", code: "+257", maxLength: 8 },
  { country: "Cameroon", flag: "🇨🇲", code: "+237", maxLength: 9 },
  { country: "Cape Verde", flag: "🇨🇻", code: "+238", maxLength: 7 },
  { country: "Central African Republic", flag: "🇨🇫", code: "+236", maxLength: 8 },
  { country: "Chad", flag: "🇹🇩", code: "+235", maxLength: 8 },
  { country: "Comoros", flag: "🇰🇲", code: "+269", maxLength: 7 },
  { country: "Congo", flag: "🇨🇬", code: "+242", maxLength: 9 },
  { country: "DR Congo", flag: "🇨🇩", code: "+243", maxLength: 9 },
  { country: "Djibouti", flag: "🇩🇯", code: "+253", maxLength: 8 },
  { country: "Egypt", flag: "🇪🇬", code: "+20", maxLength: 10 },
  { country: "Equatorial Guinea", flag: "🇬🇶", code: "+240", maxLength: 9 },
  { country: "Eritrea", flag: "🇪🇷", code: "+291", maxLength: 7 },
  { country: "Eswatini", flag: "🇸🇿", code: "+268", maxLength: 8 },
  { country: "Ethiopia", flag: "🇪🇹", code: "+251", maxLength: 9 },
  { country: "Gabon", flag: "🇬🇦", code: "+241", maxLength: 8 },
  { country: "Gambia", flag: "🇬🇲", code: "+220", maxLength: 7 },
  { country: "Ghana", flag: "🇬🇭", code: "+233", maxLength: 9 },
  { country: "Guinea", flag: "🇬🇳", code: "+224", maxLength: 9 },
  { country: "Guinea-Bissau", flag: "🇬🇼", code: "+245", maxLength: 7 },
  { country: "Ivory Coast", flag: "🇨🇮", code: "+225", maxLength: 10 },
  { country: "Kenya", flag: "🇰🇪", code: "+254", maxLength: 9 },
  { country: "Lesotho", flag: "🇱🇸", code: "+266", maxLength: 8 },
  { country: "Liberia", flag: "🇱🇷", code: "+231", maxLength: 8 },
  { country: "Libya", flag: "🇱🇾", code: "+218", maxLength: 9 },
  { country: "Madagascar", flag: "🇲🇬", code: "+261", maxLength: 9 },
  { country: "Malawi", flag: "🇲🇼", code: "+265", maxLength: 9 },
  { country: "Mali", flag: "🇲🇱", code: "+223", maxLength: 8 },
  { country: "Mauritania", flag: "🇲🇷", code: "+222", maxLength: 8 },
  { country: "Mauritius", flag: "🇲🇺", code: "+230", maxLength: 8 },
  { country: "Morocco", flag: "🇲🇦", code: "+212", maxLength: 9 },
  { country: "Mozambique", flag: "🇲🇿", code: "+258", maxLength: 9 },
  { country: "Namibia", flag: "🇳🇦", code: "+264", maxLength: 9 },
  { country: "Niger", flag: "🇳🇪", code: "+227", maxLength: 8 },
  { country: "Nigeria", flag: "🇳🇬", code: "+234", maxLength: 10 },
  { country: "Rwanda", flag: "🇷🇼", code: "+250", maxLength: 9 },
  { country: "Sao Tome & Principe", flag: "🇸🇹", code: "+239", maxLength: 7 },
  { country: "Senegal", flag: "🇸🇳", code: "+221", maxLength: 9 },
  { country: "Seychelles", flag: "🇸🇨", code: "+248", maxLength: 7 },
  { country: "Sierra Leone", flag: "🇸🇱", code: "+232", maxLength: 8 },
  { country: "Somalia", flag: "🇸🇴", code: "+252", maxLength: 8 },
  { country: "South Africa", flag: "🇿🇦", code: "+27", maxLength: 9 },
  { country: "South Sudan", flag: "🇸🇸", code: "+211", maxLength: 9 },
  { country: "Sudan", flag: "🇸🇩", code: "+249", maxLength: 9 },
  { country: "Tanzania", flag: "🇹🇿", code: "+255", maxLength: 9 },
  { country: "Togo", flag: "🇹🇬", code: "+228", maxLength: 8 },
  { country: "Tunisia", flag: "🇹🇳", code: "+216", maxLength: 8 },
  { country: "Uganda", flag: "🇺🇬", code: "+256", maxLength: 9 },
  { country: "Zambia", flag: "🇿🇲", code: "+260", maxLength: 9 },
  { country: "Zimbabwe", flag: "🇿🇼", code: "+263", maxLength: 9 },
];

const DEFAULT_COUNTRY_CODE = "+27";

const getCountryByPhone = (phone) => {
  const value = String(phone || "");
  return (
    COUNTRY_CODES
      .slice()
      .sort((a, b) => b.code.length - a.code.length)
      .find((country) => value.startsWith(country.code)) ||
    COUNTRY_CODES.find((country) => country.code === DEFAULT_COUNTRY_CODE)
  );
};

const normalizePhoneValue = (value, fallbackCode = DEFAULT_COUNTRY_CODE) => {
  const rawValue = String(value || "");
  const country = getCountryByPhone(rawValue) || COUNTRY_CODES.find((item) => item.code === fallbackCode);
  const localNumber = rawValue.startsWith(country.code)
    ? rawValue.slice(country.code.length)
    : rawValue.replace(/^[+]/, "");

  let digits = localNumber.replace(/[^0-9]/g, "");

  if (digits.startsWith("0")) {
    digits = digits.slice(1);
  }

  return country.code + digits.slice(0, country.maxLength);
};

const requiredMessage = (label) => `${label.charAt(0).toUpperCase() + label.slice(1)} is required`;
const invalidMessage = (label) => `Enter a valid ${label.toLowerCase()}`;

const initialFormState = {
  ownersCount: "1",
  owners: [createOwner(1)],
  name: "",
  street: "",
  suburb: "",
  city: "",
  province: "",
  postal_code: "",
  full_address: "",
  email: "",
  phone_number: "+27",
  manager_name: "",
  companyName: "",
  operating_status: "PENDING",
  latitude: "",
  longitude: "",
  food_type: "",
  food_compliance: "",
  alcohol_service: "",
  business_license: "",
  alcohol_license: "",
  tax_number: "",
  mon_fri_open: "",
  mon_fri_close: "",
  saturday_open: "",
  saturday_close: "",
  sunday_open: "",
  sunday_close: "",
  public_open: "",
  public_close: "",
  bank_name: "",
  bank_account_number: "",
  bank_account_type: "Savings",
  bank_branch_code: "",
  food_compliance_file: null,
  halal_certificate_file: null,
  tax_file: null,
  cipc_file: null,
  proof_of_banking_file: null,
  alcohol_license_file: null,
  restaurantAddressMode: "search",
  companyAddressMode: "search",
  company_full_address: "",
  company_street: "",
  company_suburb: "",
  company_city: "",
  company_province: "",
  company_postal_code: "",
};

const HomePage = ({ autoOpenLogin }) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login } = useAuth();



  // Mobile navigation menu open/closed state (FR-756).
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // A session terminated for inactivity redirects here with ?reason=timeout
  // (req 2.6). In that case present the login modal just like ?action=login.
  const wasSessionTimedOut = searchParams.get("reason") === "timeout";
  const shouldAutoOpenLogin =
    autoOpenLogin || searchParams.get("action") === "login" || wasSessionTimedOut;
  // FR-665: the membership page routes here with ?action=register to open the
  // same existing registration form.
  const shouldAutoOpenRegister = searchParams.get("action") === "register";

  // Backing store + any in-progress registration draft persisted before a
  // refresh (TC058). Resolved once; the store is null when storage is blocked.
  const draftStore = useMemo(() => resolveDraftStore(), []);
  const initialRegistrationDraft = useMemo(
    () => loadRegistrationDraft(draftStore),
    [draftStore]
  );
  const hasRegistrationDraft = !!initialRegistrationDraft?.formData;

  // Reopen the registration modal on refresh when a draft was in progress, so
  // the restored data is actually visible to the applicant.
  const [isRegisterOpen, setIsRegisterOpen] = useState(
    shouldAutoOpenRegister || hasRegistrationDraft
  );
  const [isLoginOpen, setIsLoginOpen] = useState(shouldAutoOpenLogin);
  const [step, setStep] = useState(() =>
    typeof initialRegistrationDraft?.step === "number"
      ? initialRegistrationDraft.step
      : 1
  );
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState(() =>
    initialRegistrationDraft?.formData
      ? { ...initialFormState, ...initialRegistrationDraft.formData }
      : initialFormState
  );
  const [showRegistrationSuccess, setShowRegistrationSuccess] = useState(false);
  const [stepError, setStepError] = useState("");

  // Terms & Conditions acceptance for public franchise registration.
  // The applicant must read and accept the current published T&C before the
  // franchise can be submitted (same requirement as the store owner portal).
  const [acceptTerms, setAcceptTerms] = useState(
    () => !!initialRegistrationDraft?.acceptTerms
  );
  const [confirmAccurate, setConfirmAccurate] = useState(
    () => !!initialRegistrationDraft?.confirmAccurate
  );
  const { version: termsVersion, status: termsStatus } = useCurrentTerms();
  const termsAvailable = termsStatus === "loaded";
  const termsVersionNumber = termsVersion?.versionNumber ?? null;

  const [loginValues, setLoginValues] = useState({
    identifier: "",
    password: "",
  });
  const [forgotIdentifier, setForgotIdentifier] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginInfo, setLoginInfo] = useState("");
  const [forgotError, setForgotError] = useState("");
  const [forgotInfo, setForgotInfo] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [showRecoveryModal, setShowRecoveryModal] = useState(false);
  const [loginRecoveryMode, setLoginRecoveryMode] = useState(null);
  const [rememberMe, setRememberMe] = useState(false);
  const [showOtpModal, setShowOtpModal] = useState(false);

  const restaurantStreetAutoRef = useRef(null);
  const companyStreetAutoRef = useRef(null);
  const [restaurantStreetQuery, setRestaurantStreetQuery] = useState("");
  const [companyStreetQuery, setCompanyStreetQuery] = useState("");

  const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
  const isValidPhone = (phone) => {
    const country = getCountryByPhone(phone);

    if (!country) return false;

    const localNumber = String(phone || "").replace(country.code, "");

    return new RegExp(`^[0-9]{${country.maxLength}}$`).test(localNumber);
  };
  const isValidSATaxNumber = (tax) => /^\d{10}$/.test(tax) && !tax.startsWith("0");
  const isLettersOnly = (value) => {
    const trimmed = String(value || "").trim();

    // Accepts alphabetic names with spaces, hyphens, apostrophes, and accented/international letters.
    return /^[\p{L}]+(?:[ '\-][\p{L}]+)*$/u.test(trimmed);
  };

  // Character rule only: allowed characters and overall shape, WITHOUT the
  // minimum-length rule. Kept separate so callers can distinguish a
  // "too short" failure from an "invalid character" failure and show the
  // correct message (see nameValidationError below).
  const NAME_MIN_LENGTH = 2;
  const NAME_MAX_LENGTH = 200;

  const hasValidNameCharacters = (value) => {
    const trimmed = String(value || "").trim();
    if (trimmed.length === 0) return false;
    // Must contain at least one letter/number, start with a letter/number/"(",
    // and only use the permitted characters throughout. Trailing "&" and "-"
    // are permitted (e.g. "Ribs &") — the whole set of allowed characters is
    // valid as the last character, so the message and rule agree.
    return (
      /[\p{L}\p{N}]/u.test(trimmed) &&
      /^[\p{L}\p{N}(][\p{L}\p{N} ''\u2018\u2019&\-().]*$/u.test(trimmed)
    );
  };

  const isValidRestaurantName = (value) => {
    const trimmed = String(value || "").trim();
    return (
      trimmed.length >= NAME_MIN_LENGTH &&
      trimmed.length <= NAME_MAX_LENGTH &&
      hasValidNameCharacters(trimmed)
    );
  };

  // Returns the most accurate validation message for a name-style field
  // ("restaurant name" / "company name" / "bank name"), or "" when valid.
  // Distinguishes the minimum-length failure from the permitted-character
  // failure so a valid single character no longer shows the character message.
  const nameValidationError = (value, label) => {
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

  const isValidLocationName = (value) => {
    const trimmed = String(value || "").trim();

    return (
      trimmed.length >= 2 &&
      /[\p{L}]/u.test(trimmed) &&
      !/^\d+$/.test(trimmed) &&
      /^[\p{L}]+(?:[ '\-][\p{L}]+)*$/u.test(trimmed)
    );
  };
  const isValidPostalCode = (value) => /^\d{4}$/.test(value.trim());
  const isValidCompanyReg = (value) => /^\d{4}\/\d{6,7}\/\d{2}$/.test(value.trim());
  const isValidAlcoholLicense = (value) => {
    const trimmed = String(value || "").trim().toUpperCase();

    return /^(?=.*[A-Z])(?=.*\d)[A-Z0-9/-]{5,30}$/.test(trimmed);
  };
  const isValidBranchCode = (value) => /^\d{6}$/.test(value.trim());

  const setFieldError = (key, message, nextErrors) => {
    nextErrors[key] = message;
  };

  const clearFieldError = (key) => {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  };

  const setLiveError = (key, message) => {
    setErrors((prev) => {
      const copy = { ...prev };
      if (message) {
        copy[key] = message;
      } else {
        delete copy[key];
      }
      return copy;
    });
  };

  const getOwnerLiveError = (field, value) => {
    const textValue = String(value || "").trim();

    if (field === "name") {
      if (!textValue) return requiredMessage("name");
      if (!isLettersOnly(textValue) || textValue.length < 2) return invalidMessage("name");
    }

    if (field === "surname") {
      if (!textValue) return requiredMessage("surname");
      if (!isLettersOnly(textValue) || textValue.length < 2) return invalidMessage("surname");
    }

    if (field === "email") {
      if (!textValue) return requiredMessage("email");
      if (!isValidEmail(textValue)) return invalidMessage("email");
    }

    if (field === "phone_number") {
      if (!textValue || textValue === "+27") return requiredMessage("phone number");
      if (!isValidPhone(textValue)) return invalidMessage("phone number");
    }

    return "";
  };

  const getLiveFieldError = (name, value, nextFormData = formData) => {
    const textValue = String(value || "").trim();

    if (name === "name") {
      if (!textValue) return requiredMessage("restaurant name");
      const err = nameValidationError(textValue, "Restaurant name");
      if (err) return err;
    }

    if (name === "companyName") {
      if (!textValue) return requiredMessage("company name");
      const err = nameValidationError(textValue, "Company name");
      if (err) return err;
    }

    if (name === "food_type") {
      if (!textValue) return requiredMessage("food type");
    }

    if (name === "business_license") {
      if (!textValue) return requiredMessage("company registration number");
      if (!isValidCompanyReg(textValue)) return "Enter a valid company registration number, for example 2025/827677/07";
    }

    if (name === "tax_number") {
      if (textValue && !isValidSATaxNumber(textValue)) return invalidMessage("tax number");
    }

    if (name === "alcohol_license") {
      if (nextFormData.alcohol_service === "Alcohol") {
        if (!textValue) return requiredMessage("alcohol license");
        if (!isValidAlcoholLicense(textValue)) {
          return "Enter a valid South African liquor licence number";
        }
      }
    }

    if (name === "bank_name") {
      if (!textValue) return requiredMessage("bank name");
      if (!BANK_RULES[textValue]) return invalidMessage("bank name");
    }

    if (name === "bank_account_number") {
      const bankRule = BANK_RULES[nextFormData.bank_name];
      if (!textValue) return requiredMessage("account number");
      if (!bankRule || textValue.length < bankRule.min || textValue.length > bankRule.max) return invalidMessage("account number");
    }

    if (name === "bank_branch_code") {
      if (!textValue) return requiredMessage("branch code");
      if (!isValidBranchCode(textValue)) return invalidMessage("branch code");
    }

    if (name === "street" || name === "company_street") {
      const label = name === "street" ? "street" : "company street";
      if (!textValue) return requiredMessage(label);
      if (textValue.length < 3) return invalidMessage(label);
    }

    if (name === "suburb" || name === "company_suburb") {
      const label = name === "suburb" ? "suburb" : "company suburb";
      if (!textValue) return requiredMessage(label);
      if (!isValidLocationName(textValue)) return invalidMessage(label);
    }

    if (name === "city" || name === "company_city") {
      const label = name === "city" ? "city" : "company city";
      if (!textValue) return requiredMessage(label);
      if (!isValidLocationName(textValue)) return invalidMessage(label);
    }

    if (name === "province" || name === "company_province") {
      const label = name === "province" ? "province" : "company province";
      if (!textValue) return requiredMessage(label);
      if (!isValidLocationName(textValue)) return invalidMessage(label);
    }

    if (name === "postal_code" || name === "company_postal_code") {
      const label = name === "postal_code" ? "postal code" : "company postal code";
      if (!textValue) return requiredMessage(label);
      if (!isValidPostalCode(textValue)) return invalidMessage(label);
    }

    return "";
  };

  useEffect(() => {
    if (!isRegisterOpen && !isLoginOpen && !showForgotPassword && !showRegistrationSuccess) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isRegisterOpen, isLoginOpen, showForgotPassword, showRegistrationSuccess]);

  useEffect(() => {
    setRestaurantStreetQuery(formData.street || "");
  }, [formData.street, isRegisterOpen]);

  useEffect(() => {
    setCompanyStreetQuery(formData.company_street || "");
  }, [formData.company_street, isRegisterOpen]);

  // TC058: persist the in-progress registration so a browser refresh restores
  // every typed field, the current step and the declaration checkboxes. Only
  // while the modal is open and before the success screen; uploaded documents
  // are intentionally not persisted (File objects aren't serialisable). The
  // draft is cleared on successful submit and on explicit close/discard.
  useEffect(() => {
    if (!isRegisterOpen || showRegistrationSuccess) return;
    saveRegistrationDraft(draftStore, {
      formData,
      step,
      acceptTerms,
      confirmAccurate,
    });
  }, [
    isRegisterOpen,
    showRegistrationSuccess,
    formData,
    step,
    acceptTerms,
    confirmAccurate,
    draftStore,
  ]);

  const openRegisterModal = () => {
    setAcceptTerms(false);
    setConfirmAccurate(false);
    setIsLoginOpen(false);
    setShowForgotPassword(false);
    setShowRegistrationSuccess(false);
    setIsRegisterOpen(true);
    setError("");
    setErrors({});
  };

  const closeRegisterModal = () => {
    if (loading || showOtpModal) return;
    setIsRegisterOpen(false);
    setStep(1);
    setError("");
    setErrors({});
    setFormData(initialFormState);
    setRestaurantStreetQuery("");
    setCompanyStreetQuery("");
    setAcceptTerms(false);
    setConfirmAccurate(false);
    // Explicitly closing the modal discards the in-progress draft.
    clearRegistrationDraft(draftStore);
  };

  const openLoginModal = () => {
    setIsRegisterOpen(false);
    setError("");
    setErrors({});
    setIsLoginOpen(true);
    setLoginError("");
    setLoginInfo("");
    setShowForgotPassword(false);
  };

  const closeLoginModal = () => {
    if (loginLoading) return;
    setIsLoginOpen(false);
    setLoginError("");
    setLoginInfo("");
    setShowLoginPassword(false);
    setShowForgotPassword(false);
    setForgotError("");
    setForgotInfo("");
    setRememberMe(false);
  };

  const handleModalClick = (e) => {
    e.stopPropagation();
  };

  const syncOwnersToCount = (count) => {
    const target = Number(count);

    if (!target || target < 1 || target > 5) {
      setLiveError("ownersCount", invalidMessage("number of owners"));
      return;
    }

    clearFieldError("ownersCount");

    setFormData((prev) => {
      const currentOwners = [...prev.owners];

      while (currentOwners.length < target) {
        currentOwners.push(createOwner(currentOwners.length + 1));
      }

      return {
        ...prev,
        ownersCount: String(target),
        owners: currentOwners.slice(0, target),
      };
    });
  };

  const handleChange = (e) => {
    const { name } = e.target;
    let { value } = e.target;
    setStepError("");
    clearFieldError(name);

    if (name === "ownersCount") {
      syncOwnersToCount(value);
      return;
    }

    if (name === "phone_number") {
      value = normalizePhoneValue(value);
    }

    if (name === "name") {
      value = value.replace(/[^\p{L}\p{N} ''\u2018\u2019&\-().]/gu, "").slice(0, 200);
    }

    if (name === "companyName") {
      value = value.replace(/[^\p{L}\p{N} ''\u2018\u2019&\-().]/gu, "").slice(0, 200);
    }

    if (name === "bank_account_number") {
      value = value.replace(/[^0-9]/g, "");
    }

    if (name === "bank_branch_code") {
      value = value.replace(/[^0-9]/g, "").slice(0, 6);
    }

    if (name === "postal_code" || name === "company_postal_code") {
      value = value.replace(/[^0-9]/g, "").slice(0, 4);
    }

    if (name === "tax_number") {
      value = value.replace(/[^0-9]/g, "").slice(0, 10);
    }

    if (name === "alcohol_license") {
      value = value
        .toUpperCase()
        .replace(/[^A-Z0-9/-]/g, "")
        .slice(0, 30);
    }

    setFormData((prev) => {
      const nextFormData = {
        ...prev,
        [name]: value,
      };

      if (name === "bank_name") {
        // EES-1168: branch code is derived from the selected bank (read-only); no "Other".
        const rule = BANK_RULES[value];
        nextFormData.bank_branch_code = rule?.branch || "";
        setLiveError("bank_branch_code", getLiveFieldError("bank_branch_code", nextFormData.bank_branch_code, nextFormData));
      }

      if (name === "alcohol_service") {
        setLiveError("alcohol_license", getLiveFieldError("alcohol_license", nextFormData.alcohol_license, nextFormData));
      }

      // Switching away from Halal clears the (now-hidden) Halal certificate and
      // its error so a stale required-error cannot block submission.
      if (name === "food_compliance" && value !== "Halal") {
        nextFormData.halal_certificate_file = null;
        clearFieldError("halal_certificate_file");
      }

      setLiveError(name, getLiveFieldError(name, value, nextFormData));
      return nextFormData;
    });
  };

  const handleOwnerChange = (index, field, rawValue) => {
    let value = rawValue;

    setStepError("");
    clearFieldError(`owners.${index}.${field}`);

    if (field === "phone_number") {
      value = normalizePhoneValue(rawValue);
    }

    setLiveError(`owners.${index}.${field}`, getOwnerLiveError(field, value));

    setFormData((prev) => ({
      ...prev,
      owners: prev.owners.map((owner, ownerIndex) =>
        ownerIndex === index ? { ...owner, [field]: value } : owner
      ),
    }));
  };

  const handleFileChange = (field, file) => {
    setStepError("");
    clearFieldError(field);

    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setErrors((prev) => ({
        ...prev,
        [field]: "File must be less than 10MB",
      }));
      return;
    }

    if (file.type !== "application/pdf") {
      const fieldLabels = {
        food_compliance_file: "food compliance certificate",
        halal_certificate_file: "halal certificate document",
        alcohol_license_file: "alcohol license document",
        tax_file: "tax certificate",
        cipc_file: "cipc certificate of the company",
        proof_of_banking_file: "proof of banking document",
      };

      const message = invalidMessage(fieldLabels[field] || "pdf file");
      setErrors((prev) => ({
        ...prev,
        [field]: message,
      }));
      return;
    }

    setFormData((prev) => ({
      ...prev,
      [field]: file,
    }));
  };

  const handleOwnerFileChange = (index, field, file) => {
    setStepError("");
    clearFieldError(`owners.${index}.${field}`);

    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setErrors((prev) => ({
        ...prev,
        [`owners.${index}.${field}`]: "File must be less than 10MB",
      }));
      return;
    }

    if (file.type !== "application/pdf") {
      setErrors((prev) => ({
        ...prev,
        [`owners.${index}.${field}`]: invalidMessage("pdf file"),
      }));
      return;
    }

    setFormData((prev) => ({
      ...prev,
      owners: prev.owners.map((owner, ownerIndex) =>
        ownerIndex === index ? { ...owner, [field]: file } : owner
      ),
    }));
  };

  const handleRestaurantPlaceSelected = (place) => {
    const comps = place?.address_components || [];

    const get = (type) => comps.find((c) => c.types.includes(type))?.long_name || "";
    const getShort = (type) => comps.find((c) => c.types.includes(type))?.short_name || "";

    const streetNumber = get("street_number");
    const route = get("route");
    const suburb = get("sublocality") || get("sublocality_level_1") || get("neighborhood");
    const city = get("locality") || get("administrative_area_level_2");
    const province = getShort("administrative_area_level_1") || get("administrative_area_level_1");
    const postal = get("postal_code");

    const lat = place?.geometry?.location?.lat?.();
    const lng = place?.geometry?.location?.lng?.();

    const streetValue = [streetNumber, route].filter(Boolean).join(" ");
    const fullAddress =
      place?.formatted_address ||
      [streetValue, suburb, city, province, postal].filter(Boolean).join(", ");

    setRestaurantStreetQuery(streetValue || fullAddress);
    clearFieldError("full_address");
    clearFieldError("street");
    clearFieldError("suburb");
    clearFieldError("city");
    clearFieldError("province");
    clearFieldError("postal_code");

    setFormData((prev) => ({
      ...prev,
      street: streetValue || prev.street,
      suburb: suburb || prev.suburb,
      city: city || prev.city,
      province: province || prev.province,
      postal_code: postal || prev.postal_code,
      full_address: fullAddress || prev.full_address,
      latitude: lat != null ? String(lat) : prev.latitude,
      longitude: lng != null ? String(lng) : prev.longitude,
    }));
  };

  const handleCompanyPlaceSelected = (place) => {
    const comps = place?.address_components || [];

    const get = (type) => comps.find((c) => c.types.includes(type))?.long_name || "";
    const getShort = (type) => comps.find((c) => c.types.includes(type))?.short_name || "";

    const streetNumber = get("street_number");
    const route = get("route");
    const suburb = get("sublocality") || get("sublocality_level_1") || get("neighborhood");
    const city = get("locality") || get("administrative_area_level_2");
    const province = getShort("administrative_area_level_1") || get("administrative_area_level_1");
    const postal = get("postal_code");

    const streetValue = [streetNumber, route].filter(Boolean).join(" ");
    const fullAddress =
      place?.formatted_address ||
      [streetValue, suburb, city, province, postal].filter(Boolean).join(", ");

    setCompanyStreetQuery(streetValue || fullAddress);
    clearFieldError("company_full_address");
    clearFieldError("company_street");
    clearFieldError("company_suburb");
    clearFieldError("company_city");
    clearFieldError("company_province");
    clearFieldError("company_postal_code");

    setFormData((prev) => ({
      ...prev,
      company_full_address: fullAddress || prev.company_full_address,
      company_street: streetValue || prev.company_street,
      company_suburb: suburb || prev.company_suburb,
      company_city: city || prev.company_city,
      company_province: province || prev.company_province,
      company_postal_code: postal || prev.company_postal_code,
    }));
  };

  const validateStepOne = () => {
    const nextErrors = {};

    if (!formData.ownersCount || !["1", "2", "3", "4", "5"].includes(formData.ownersCount)) {
      setFieldError("ownersCount", invalidMessage("number of owners"), nextErrors);
    }

    for (let i = 0; i < Number(formData.ownersCount); i += 1) {
      const owner = formData.owners[i];

      if (!owner.name.trim()) {
        setFieldError(`owners.${i}.name`, requiredMessage("name"), nextErrors);
      } else if (!isLettersOnly(owner.name) || owner.name.trim().length < 2) {
        setFieldError(`owners.${i}.name`, invalidMessage("name"), nextErrors);
      }

      if (!owner.surname.trim()) {
        setFieldError(`owners.${i}.surname`, requiredMessage("surname"), nextErrors);
      } else if (!isLettersOnly(owner.surname) || owner.surname.trim().length < 2) {
        setFieldError(`owners.${i}.surname`, invalidMessage("surname"), nextErrors);
      }

      if (!owner.email.trim()) {
        setFieldError(`owners.${i}.email`, requiredMessage("email"), nextErrors);
      } else if (!isValidEmail(owner.email)) {
        setFieldError(`owners.${i}.email`, invalidMessage("email"), nextErrors);
      }

      if (!owner.phone_number.trim() || owner.phone_number === "+27") {
        setFieldError(`owners.${i}.phone_number`, requiredMessage("phone number"), nextErrors);
      } else if (!isValidPhone(owner.phone_number)) {
        setFieldError(`owners.${i}.phone_number`, invalidMessage("phone number"), nextErrors);
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const validateStepTwo = () => {
    const nextErrors = {};

    if (!formData.name.trim()) {
      setFieldError("name", requiredMessage("restaurant name"), nextErrors);
    } else {
      const err = nameValidationError(formData.name, "Restaurant name");
      if (err) setFieldError("name", err, nextErrors);
    }

    if (!formData.food_type.trim()) {
      setFieldError("food_type", requiredMessage("food type"), nextErrors);
    }

    if (!formData.food_compliance.trim()) {
      setFieldError("food_compliance", requiredMessage("food compliance"), nextErrors);
    }

    if (!formData.alcohol_service.trim()) {
      setFieldError("alcohol_service", requiredMessage("alcohol service"), nextErrors);
    }

    // EES-20162 / VAL-FRN-020: a Halal-certified outlet and alcohol service are mutually
    // exclusive. Block progression (Next/Review/Submit) when both are selected; do NOT
    // auto-toggle or disable either field — the user must change one. The error is shown on
    // whichever field is relevant so it is visible inline.
    if (formData.food_compliance === "Halal" && formData.alcohol_service === "Alcohol") {
      const halalAlcoholConflict =
        "Halal Certified and Alcohol cannot both be Yes. Change the Halal classification or select No for Alcohol to continue.";
      setFieldError("food_compliance", halalAlcoholConflict, nextErrors);
      setFieldError("alcohol_service", halalAlcoholConflict, nextErrors);
    }

    if (!formData.companyName.trim()) {
      setFieldError("companyName", requiredMessage("company name"), nextErrors);
    } else {
      const err = nameValidationError(formData.companyName, "Company name");
      if (err) setFieldError("companyName", err, nextErrors);
    }

    if (formData.restaurantAddressMode === "search") {
      const restaurantAddress = formData.full_address.trim() || formData.street.trim();

      if (!restaurantAddress) {
        setFieldError("full_address", requiredMessage("restaurant address"), nextErrors);
      } else if (restaurantAddress.length < 5) {
        setFieldError("full_address", invalidMessage("restaurant address"), nextErrors);
      }
    } else {
      if (!formData.street.trim()) {
        setFieldError("street", requiredMessage("street"), nextErrors);
      } else if (formData.street.trim().length < 3) {
        setFieldError("street", invalidMessage("street"), nextErrors);
      }

      if (!formData.suburb.trim()) {
        setFieldError("suburb", requiredMessage("suburb"), nextErrors);
      } else if (!isValidLocationName(formData.suburb)) {
        setFieldError("suburb", invalidMessage("suburb"), nextErrors);
      }

      if (!formData.city.trim()) {
        setFieldError("city", requiredMessage("city"), nextErrors);
      } else if (!isValidLocationName(formData.city)) {
        setFieldError("city", invalidMessage("city"), nextErrors);
      }

      if (!formData.province.trim()) {
        setFieldError("province", requiredMessage("province"), nextErrors);
      } else if (!isValidLocationName(formData.province)) {
        setFieldError("province", invalidMessage("province"), nextErrors);
      }

      if (!formData.postal_code.trim()) {
        setFieldError("postal_code", requiredMessage("postal code"), nextErrors);
      } else if (!isValidPostalCode(formData.postal_code)) {
        setFieldError("postal_code", invalidMessage("postal code"), nextErrors);
      }
    }

    if (formData.companyAddressMode === "search") {
      const companyAddress = formData.company_full_address.trim() || formData.company_street.trim();

      if (!companyAddress) {
        setFieldError("company_full_address", requiredMessage("company address"), nextErrors);
      } else if (companyAddress.length < 5) {
        setFieldError("company_full_address", invalidMessage("company address"), nextErrors);
      }
    } else {
      if (!formData.company_street.trim()) {
        setFieldError("company_street", requiredMessage("company street"), nextErrors);
      } else if (formData.company_street.trim().length < 3) {
        setFieldError("company_street", invalidMessage("company street"), nextErrors);
      }

      if (!formData.company_suburb.trim()) {
        setFieldError("company_suburb", requiredMessage("company suburb"), nextErrors);
      } else if (!isValidLocationName(formData.company_suburb)) {
        setFieldError("company_suburb", invalidMessage("company suburb"), nextErrors);
      }

      if (!formData.company_city.trim()) {
        setFieldError("company_city", requiredMessage("company city"), nextErrors);
      } else if (!isValidLocationName(formData.company_city)) {
        setFieldError("company_city", invalidMessage("company city"), nextErrors);
      }

      if (!formData.company_province.trim()) {
        setFieldError("company_province", requiredMessage("company province"), nextErrors);
      } else if (!isValidLocationName(formData.company_province)) {
        setFieldError("company_province", invalidMessage("company province"), nextErrors);
      }

      if (!formData.company_postal_code.trim()) {
        setFieldError("company_postal_code", requiredMessage("company postal code"), nextErrors);
      } else if (!isValidPostalCode(formData.company_postal_code)) {
        setFieldError("company_postal_code", invalidMessage("company postal code"), nextErrors);
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const validateStepThree = () => {
    const nextErrors = {};

    if (!formData.business_license.trim()) {
      setFieldError("business_license", requiredMessage("company registration number"), nextErrors);
    } else if (!isValidCompanyReg(formData.business_license)) {
      setFieldError(
        "business_license",
        "Enter a valid company registration number, for example 2025/827677/07",
        nextErrors
      );
    }

    if (formData.tax_number.trim() && !isValidSATaxNumber(formData.tax_number)) {
      setFieldError("tax_number", invalidMessage("tax number"), nextErrors);
    }

    if (formData.alcohol_service === "Alcohol") {
      if (!formData.alcohol_license.trim()) {
        setFieldError(
          "alcohol_license",
          requiredMessage("alcohol license"),
          nextErrors
        );
      } else if (!isValidAlcoholLicense(formData.alcohol_license)) {
        setFieldError(
          "alcohol_license",
          "Enter a valid South African liquor licence number",
          nextErrors
        );
      }

      if (!formData.alcohol_license_file) {
        setFieldError(
          "alcohol_license_file",
          requiredMessage("alcohol license document"),
          nextErrors
        );
      }
    }

    if (!formData.bank_name.trim()) {
      setFieldError("bank_name", requiredMessage("bank name"), nextErrors);
    } else if (!BANK_RULES[formData.bank_name]) {
      setFieldError("bank_name", invalidMessage("bank name"), nextErrors);
    }

    const bankRule = BANK_RULES[formData.bank_name];

    if (!formData.bank_account_number.trim()) {
      setFieldError("bank_account_number", requiredMessage("account number"), nextErrors);
    } else if (
      !bankRule ||
      formData.bank_account_number.length < bankRule.min ||
      formData.bank_account_number.length > bankRule.max
    ) {
      setFieldError("bank_account_number", invalidMessage("account number"), nextErrors);
    }

    if (!formData.bank_account_type.trim()) {
      setFieldError("bank_account_type", requiredMessage("account type"), nextErrors);
    } else if (
      !SA_ACCOUNT_TYPES.some(
        (t) => t.toLowerCase() === formData.bank_account_type.trim().toLowerCase()
      )
    ) {
      setFieldError(
        "bank_account_type",
        `Account type must be one of: ${SA_ACCOUNT_TYPES.join(", ")}.`,
        nextErrors
      );
    }

    // EES-1168: the branch code is read-only and derived from the selected bank.
    // It must equal the selected bank's universal code (guards against tampering).
    if (!formData.bank_branch_code.trim()) {
      setFieldError("bank_branch_code", requiredMessage("branch code"), nextErrors);
    } else if (!bankRule || formData.bank_branch_code !== bankRule.branch) {
      setFieldError("bank_branch_code", invalidMessage("branch code"), nextErrors);
    }

    if (!formData.food_compliance_file) {
      setFieldError("food_compliance_file", requiredMessage("food compliance certificate"), nextErrors);
    }

    // Halal certificate is required only when the restaurant is Halal.
    if (formData.food_compliance === "Halal" && !formData.halal_certificate_file) {
      setFieldError("halal_certificate_file", requiredMessage("halal certificate"), nextErrors);
    }

    if (!formData.tax_file) {
      setFieldError("tax_file", requiredMessage("tax certificate"), nextErrors);
    }

    if (!formData.cipc_file) {
      setFieldError("cipc_file", requiredMessage("cipc certificate of the company"), nextErrors);
    }

    if (!formData.proof_of_banking_file) {
      setFieldError("proof_of_banking_file", requiredMessage("proof of banking document"), nextErrors);
    }

    formData.owners.slice(0, Number(formData.ownersCount)).forEach((owner, i) => {
      if (!owner.id_file) {
        setFieldError(`owners.${i}.id_file`, requiredMessage("id document"), nextErrors);
      }
    });

    // Accuracy declaration must be confirmed before submitting.
    if (!confirmAccurate) {
      setFieldError(
        "confirm_accurate",
        "Please confirm the information provided is accurate and complete.",
        nextErrors
      );
    }

    // Terms & Conditions must be read and accepted before submitting.
    if (!acceptTerms) {
      setFieldError(
        "accept_terms",
        "You must read and accept the Terms and Conditions to continue.",
        nextErrors
      );
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const nextStep = async () => {
    const isStepOneValid = step === 1 ? validateStepOne() : true;
    const isStepTwoValid = step === 2 ? validateStepTwo() : true;

    if (!isStepOneValid || !isStepTwoValid) {
      setStepError("Please complete all required fields before continuing.");
      return;
    }

    // After Step 1 validates, check emails for duplicates then show OTP
    if (step === 1) {
      setLoading(true); // Prevent modal close during async check
      let hasConflict = false;
      for (let i = 0; i < Number(formData.ownersCount); i++) {
        const ownerEmail = formData.owners[i]?.email?.trim();
        if (!ownerEmail) continue;

        try {
          const res = await api.post("/api/otp/check-email", { email: ownerEmail });
          if (res.data?.available === false) {
            setErrors((prev) => ({
              ...prev,
              [`owners.${i}.email`]: "This email address is already registered",
            }));
            setStepError("This email address is already registered");
            hasConflict = true;
          }
        } catch {
          // If check fails, don't block — the backend will catch it on submit
        }
      }

      setLoading(false);
      if (!hasConflict) {
        setShowOtpModal(true);
      }
      return;
    }

    if (step < 3) {
      setStep((prev) => prev + 1);
      setError("");
      setErrors({});
      setStepError("");
    }
  };

  // Called when both OTPs are successfully verified
  const handleOtpVerified = () => {
    setShowOtpModal(false);
    setStep(2);
    setError("");
    setErrors({});
    setStepError("");
  };

  const prevStep = () => {
    if (step > 1) {
      setStep((prev) => prev - 1);
      setError("");
      setErrors({});
      setStepError("");
    }
  };

  const uploadDocument = async (franchiseId, file, documentType, extraData = {}) => {
    if (!file) return;

    const uploadForm = new FormData();
    uploadForm.append("file", file);
    uploadForm.append("documentType", documentType);

    Object.entries(extraData).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        uploadForm.append(key, value);
      }
    });

    await api.post(`/api/franchises/${franchiseId}/documents`, uploadForm, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  };

  const handleSubmit = async () => {
    if (!validateStepOne()) {
      setStep(1);
      setStepError("Please complete all required fields before submitting.");
      return;
    }

    if (!validateStepTwo()) {
      setStep(2);
      setStepError("Please complete all required fields before submitting.");
      return;
    }

    if (!validateStepThree()) {
      setStep(3);
      setStepError("Please complete all required fields before submitting.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const primaryOwner = formData.owners[0] || createOwner(1);

      const restaurantStreet =
        formData.restaurantAddressMode === "search"
          ? formData.street || formData.full_address
          : formData.street;

      const fullAddress =
        formData.restaurantAddressMode === "search"
          ? formData.full_address || formData.street
          : `${formData.street}, ${formData.suburb}, ${formData.city}, ${formData.province}${formData.postal_code ? `, ${formData.postal_code}` : ""
          }`;

      const companyFullAddress =
        formData.companyAddressMode === "search"
          ? formData.company_full_address || formData.company_street
          : `${formData.company_street}, ${formData.company_suburb}, ${formData.company_city}, ${formData.company_province}${formData.company_postal_code ? `, ${formData.company_postal_code}` : ""
          }`;

      const payload = {
        name: formData.name,
        street: restaurantStreet,
        suburb: formData.suburb,
        city: formData.city,
        province: formData.province,
        postal_code: formData.postal_code,
        full_address: fullAddress,
        email: primaryOwner.email?.trim() || "",
        phone_number: primaryOwner.phone_number?.trim() || "",
        manager_name: "",
        operating_status: "PENDING",
        latitude: formData.latitude ? Number(formData.latitude) : null,
        longitude: formData.longitude ? Number(formData.longitude) : null,
        food_type: formData.food_type,
        food_compliance: formData.food_compliance,
        alcohol_service: formData.alcohol_service,
        owners: formData.owners.slice(0, Number(formData.ownersCount)).map((owner) => ({
          name: owner.name?.trim() || "",
          surname: owner.surname?.trim() || "",
          email: owner.email?.trim() || "",
          phone_number: owner.phone_number?.trim() || "",
        })),
        companyDetails: {
          companyName: formData.companyName || "",
          companyFullAddress: companyFullAddress,
          companyStreet: formData.company_street || "",
          companySuburb: formData.company_suburb || "",
          companyCity: formData.company_city || "",
          companyProvince: formData.company_province || "",
          companyPostalCode: formData.company_postal_code || "",
          businessLicense: formData.business_license || "",
          taxNumber: formData.tax_number || "",
          alcoholLicense: formData.alcohol_license || "",
        },
        mon_fri_open: formData.mon_fri_open || null,
        mon_fri_close: formData.mon_fri_close || null,
        saturday_open: formData.saturday_open || null,
        saturday_close: formData.saturday_close || null,
        sunday_open: formData.sunday_open || null,
        sunday_close: formData.sunday_close || null,
        public_open: formData.public_open || null,
        public_close: formData.public_close || null,
        bankDetails: {
          bankName: formData.bank_name,
          bankAccountNumber: formData.bank_account_number,
          bankAccountType: formData.bank_account_type,
          bankBranchCode: formData.bank_branch_code,
        },
      };

      const res = await api.post("/api/franchises/public-register", payload);
      const franchiseId = res.data?.franchise?.id;

      if (!franchiseId) {
        throw new Error("Franchise created but id missing.");
      }

      // Upload documents — failures here should NOT block the success message
      // since the franchise is already registered and email was sent
      try {
        await uploadDocument(franchiseId, formData.food_compliance_file, "FOOD_COMPLIANCE");
        if (formData.food_compliance === "Halal") {
          await uploadDocument(franchiseId, formData.halal_certificate_file, "HALAL_CERTIFICATE");
        }
        if (formData.alcohol_service === "Alcohol") {
          await uploadDocument(franchiseId, formData.alcohol_license_file, "ALCOHOL_LICENSE");
        }
        await uploadDocument(franchiseId, formData.tax_file, "TAX");
        await uploadDocument(franchiseId, formData.cipc_file, "CIPC");
        await uploadDocument(franchiseId, formData.proof_of_banking_file, "PROOF_OF_BANKING");

        for (let i = 0; i < Number(formData.ownersCount); i += 1) {
          const owner = formData.owners[i];
          await uploadDocument(franchiseId, owner.id_file, "ID_DOCUMENT", {
            ownerIndex: i,
          });
        }
      } catch (docErr) {
        console.error("Document upload failed (registration still succeeded):", docErr);
        // Don't block success — documents can be re-uploaded later
      }

      setIsRegisterOpen(false);
      setStep(1);
      setError("");
      setErrors({});
      setFormData(initialFormState);
      setRestaurantStreetQuery("");
      setCompanyStreetQuery("");
      // Registration succeeded — drop the draft so a later refresh starts clean
      // and never resurrects an already-submitted registration (TC058).
      clearRegistrationDraft(draftStore);
      setShowRegistrationSuccess(true);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  const handleLoginChange = (e) => {
    const { name, value } = e.target;
    setLoginValues((prev) => ({ ...prev, [name]: value }));
    setLoginError("");
    setLoginInfo("");
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();

    if (!forgotIdentifier.trim()) {
      setForgotError(requiredMessage("email or username"));
      return;
    }

    setForgotError("");
    setForgotInfo("");
    setForgotLoading(true);

    try {
      const response = await api.post("/api/auth/forgot-password", {
        identifier: forgotIdentifier.trim(),
      });

      const data = response.data;

      setForgotInfo(data?.message || "Password reset request submitted successfully");
    } catch (err) {
      const backendMessage =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Failed to process forgot password request";

      setForgotError(backendMessage);
    } finally {
      setForgotLoading(false);
    }
  };

  const handleLoginSubmit = async (e) => {
    e?.preventDefault?.();

    if (!loginValues.identifier?.trim()) {
      setLoginError(requiredMessage("email or username"));
      return;
    }

    if (!loginValues.password?.trim()) {
      setLoginError(requiredMessage("password"));
      return;
    }

    setLoginError("");
    setLoginInfo("");
    setLoginLoading(true);

    try {
      const res = await login(loginValues.identifier.trim(), loginValues.password);

      const message = res?.message || "";
      const normalized = message.toLowerCase();

      if (!res?.success) {
        setLoginRecoveryMode(res?.recoveryMode || null);

        if (normalized.includes("expired") && normalized.includes("temporary password")) {
          setLoginError("Your temporary password has expired. Please reset your password.");
          setShowForgotPassword(true);
          setForgotIdentifier(loginValues.identifier.trim());
          return;
        }

        // Show specific messages from the backend for account status issues (403)
        if (res?.status === 403) {
          setLoginError(message || "Your account is currently inactive. Please contact your franchise owner or administrator.");
          return;
        }

        // Show specific messages for franchise/account issues
        if (
          normalized.includes("pending") ||
          normalized.includes("suspended") ||
          normalized.includes("deactivated") ||
          normalized.includes("not yet active")
        ) {
          setLoginError(message);
          return;
        }

        if (
          normalized.includes("invalid") ||
          normalized.includes("incorrect") ||
          normalized.includes("bad credentials")
        ) {
          setLoginError("Invalid username or password.");
          return;
        }

        setLoginError(message || "Login failed. Check your credentials.");
        return;
      }

     if (res?.firstLogin) {
  // EES-2052:
  // The authenticated session itself carries the mandatory first-login state.
  // Do not persist the temporary password in browser storage.
  window.location.href = "/change-password";
  return;
}

      if (res?.role === "STOREMANAGER") {
        navigate("/dashboard");
      } else {
        navigate("/dashboard");
      }
    } catch (err) {
      const backendMessage =
        err?.response?.data?.message || err?.response?.data?.error || err?.message || "";
      const status = err?.response?.status || 0;

      const normalized = backendMessage.toLowerCase();

      if (normalized.includes("expired") && normalized.includes("temporary password")) {
        setLoginError("Your temporary password has expired. Please reset your password.");
        setShowForgotPassword(true);
        setForgotIdentifier(loginValues.identifier.trim());
      } else if (status === 403) {
        setLoginError(backendMessage || "Your account is currently inactive. Please contact your franchise owner or administrator.");
      } else if (
        normalized.includes("pending") ||
        normalized.includes("suspended") ||
        normalized.includes("deactivated") ||
        normalized.includes("not yet active")
      ) {
        setLoginError(backendMessage);
      } else if (
        normalized.includes("invalid") ||
        normalized.includes("incorrect") ||
        normalized.includes("bad credentials")
      ) {
        setLoginError("Invalid username or password.");
      } else {
        setLoginError(backendMessage || "Login failed. Check your credentials.");
      }
    } finally {
      setLoginLoading(false);
    }
  };

  const getStepCircleClass = (currentStep) => {
    if (step === currentStep) return "bg-[#3b82f6] text-white";
    if (step > currentStep) return "bg-[#3b82f6] text-white";
    return "bg-[#e5e7eb] text-[#64748b]";
  };

  const getStepLabelClass = (currentStep) => {
    if (step === currentStep) return "text-[#3b82f6] font-medium";
    if (step > currentStep) return "text-[#2563eb]";
    return "text-[#64748b]";
  };

  const [showSupportSection, setShowSupportSection] = useState(
    searchParams.get("action") === "support"
  );
  const supportSectionRef = useRef(null);

  // When arriving with ?action=support (e.g. from a public page's Get support
  // link), reveal and scroll to the support section.
  useEffect(() => {
    if (searchParams.get("action") === "support") {
      setShowSupportSection(true);
      setTimeout(() => {
        supportSectionRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 150);
    }
  }, [searchParams]);

  // Req 2.6: when the portal redirects here with ?reason=timeout after an
  // inactivity termination, present the login modal and surface a
  // session-expired message via the existing loginInfo info-banner. Absence of
  // the param changes nothing.
  useEffect(() => {
    if (searchParams.get("reason") === "timeout") {
      setIsLoginOpen(true);
      setLoginInfo(
        "Your session has expired due to inactivity. Please log in again."
      );
    }
  }, [searchParams]);

  // FR-756: allow closing the mobile menu with the Escape key.
  useEffect(() => {
    if (!isMobileMenuOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setIsMobileMenuOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isMobileMenuOpen]);

  // Close the support panel when the user clicks anywhere outside of it.
  // Clicks on the support triggers are ignored so they can still toggle it open.
  useEffect(() => {
    if (!showSupportSection) return undefined;
    const handleOutsideClick = (event) => {
      const section = supportSectionRef.current;
      if (!section) return;
      if (section.contains(event.target)) return;
      if (event.target.closest?.("[data-support-trigger]")) return;
      setShowSupportSection(false);
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [showSupportSection]);

  const hasAdditionalOwners = useMemo(() => Number(formData.ownersCount) > 1, [formData.ownersCount]);

  return (
    <div className="min-h-screen bg-[#f3f3f3] text-[#0f172a] flex flex-col overflow-x-hidden">
      <header className="w-full bg-[#06122b] text-white">
        <div className="mx-auto flex min-h-[46px] max-w-[1200px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <h1 className="text-[16px] font-semibold tracking-[0.2px]">EasyEats</h1>

          {/* FR-716: Contact us, Locate us and the displayed contact email are
              excluded from landing navigation. Header exposes About us
              (FR-657) and Get support (FR-674) only. */}
          <nav className="hidden items-center gap-8 text-[12px] font-normal md:flex">
            {/* FR-657 / FR-658: About us opens the public About page (same tab, FR-717). */}
            <button
              type="button"
              onClick={() => navigate("/about")}
              className="text-white hover:text-white"
            >
              About us
            </button>
            <button
              type="button"
              data-support-trigger
              onClick={() => navigate("/support")}
              className="ml-4 rounded-md bg-[#2563eb] px-4 py-1.5 text-[12px] font-semibold text-white transition hover:bg-[#1d4ed8]"
            >
              Get support
            </button>
          </nav>

          {/* FR-756: mobile menu toggle. */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((open) => !open)}
            aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-white md:hidden"
          >
            {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {/* FR-756 / FR-760: mobile menu keeps Sign in and Register publicly
    reachable without exposing an Open portal shortcut. */}
        {isMobileMenuOpen && (
          <nav
            id="mobile-menu"
            className="border-t border-white/10 px-4 py-3 text-[14px] md:hidden"
          >
            <button
              type="button"
              onClick={() => {
                setIsMobileMenuOpen(false);
                navigate("/about");
              }}
              className="block w-full py-2 text-left text-white"
            >
              About us
            </button>
            <button
              type="button"
              data-support-trigger
              onClick={() => {
                setIsMobileMenuOpen(false);
                navigate("/support");
              }}
              className="block w-full py-2 text-left text-white"
            >
              Get support
            </button>

                <div className="mt-2 flex flex-wrap gap-2 border-t border-white/10 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    openLoginModal();
                  }}
                  className="rounded-md border border-[#3b82f6] px-4 py-1.5 text-[13px] font-semibold text-[#3b82f6]"
                >
                  Sign in
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    openRegisterModal();
                  }}
                  className="rounded-md bg-[#3b82f6] px-4 py-1.5 text-[13px] font-semibold text-white"
                >
                  Register
                </button>
              </div>
          </nav>
        )}
      </header>

      <section className="bg-[#dce8f7]">
        <div className="mx-auto grid min-h-[380px] max-w-[1200px] grid-cols-1 items-center gap-10 px-4 py-10 sm:px-6 md:grid-cols-2 md:py-12">
          <div className="max-w-[430px] justify-self-center text-center md:justify-self-start md:text-left">
            <h2 className="text-[34px] font-bold leading-[1.05] tracking-[-1.5px] text-[#0b1730] sm:text-[42px] md:text-[48px]">
              Expand Your Reach
              <br />
              Go Digital with our
              <br />
              platform
            </h2>

            <p className="mt-6 text-[13px] leading-7 text-[#475569]">
              Connect your restaurant to thousands of hungry customers.
              <br />
              Registration takes minutes.
            </p>

            {/* FR-760: the public landing page always exposes Register and Sign in.
    Cached or previously authenticated state must not expose Open portal. */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3 md:justify-start">
              <button
                type="button"
                onClick={openRegisterModal}
                className="inline-flex h-[40px] min-w-[84px] items-center justify-center rounded-[12px] bg-[#3b82f6] px-6 text-[14px] font-semibold text-white shadow-sm"
              >
                Register
              </button>

              <button
                type="button"
                onClick={openLoginModal}
                className="inline-flex h-[40px] min-w-[74px] items-center justify-center rounded-[12px] border border-[#3b82f6] bg-transparent px-6 text-[14px] font-medium text-[#3b82f6]"
              >
                Sign in
              </button>
            </div>
          </div>

          <div className="flex justify-center md:justify-end">
            <div className="w-full max-w-[380px] overflow-hidden rounded-[20px] bg-[#f7a600] shadow-[0_12px_30px_rgba(15,23,42,0.12)]">
              {/* FR-653 / FR-713: meaningful alternative text; the image is
                  presentational and creates no ordering action. */}
              <img
                src={heroImage}
                alt="A selection of EasyEats restaurant dishes ready for digital ordering"
                className="h-[282px] w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <main className="flex-1">
        <section className="bg-[#f3f3f3]" id="about">
          <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6">
            {/* FR-656 / FR-713: decorative bicycle graphic, no navigation
                action and hidden from assistive technology. */}
            <div className="flex justify-center" aria-hidden="true">
              <div className="flex h-[40px] w-[40px] items-center justify-center rounded-full bg-[#dce8f7] text-[#3b82f6]">
                <Bike size={18} strokeWidth={2.2} />
              </div>
            </div>

            <div className="mt-16 grid grid-cols-1 gap-6 md:grid-cols-2 md:px-10 lg:px-20">
              <div className="rounded-[18px] bg-white px-5 py-5 shadow-[0_4px_18px_rgba(15,23,42,0.10)]">
                <h3 className="text-[16px] font-semibold text-[#0f172a]">Connect with customers</h3>
                <p className="mt-4 text-[12px] leading-6 text-[#475569]">
                  Chat. Order. Collect. Make every food craving just a WhatsApp message away! Build real-time connections that keep your customers engaged and your restaurant always in the conversation.
                </p>
              </div>

              <div className="rounded-[18px] bg-white px-5 py-5 shadow-[0_4px_18px_rgba(15,23,42,0.10)]">
                <h3 className="text-[16px] font-semibold text-[#0f172a]">Get real time reports</h3>
                <p className="mt-4 text-[12px] leading-6 text-[#475569]">
                  Stay in the loop with live insights that matter. From daily sales to top dishes and busy hours, your restaurant&apos;s numbers update in real-time so you can make quick, data-driven decisions that boost performance.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ── Support Section (hidden by default, shown on "Get support" click) ── */}
        {showSupportSection && (
          <SupportFormSection
            ref={supportSectionRef}
            onClose={() => setShowSupportSection(false)}
          />
        )}
      </main>

      <footer className="mt-auto bg-[#06122b] text-white flex-shrink-0" id="contact">
        <div className="mx-auto grid max-w-[1200px] grid-cols-1 gap-10 px-4 py-8 sm:px-6 md:grid-cols-3">
          <div />

          {/* FR-716: the displayed contact email is excluded from landing
              navigation. FR-670–673 / FR-722: only approved, configured social
              destinations render; each opens in a new tab with opener
              protection (FR-745). */}
          <div>
            <p className="text-[13px] text-white/80">Connect with us</p>
            {SOCIAL_LINKS.length > 0 ? (
              <div className="mt-4 flex items-center gap-4">
                {SOCIAL_LINKS.map(({ key, label, url, icon: Icon, bg }) => (
                  <a
                    key={key}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    title={label}
                    className="flex h-9 w-9 items-center justify-center rounded-full"
                    style={{ backgroundColor: bg }}
                  >
                    <Icon size={16} />
                  </a>
                ))}
              </div>
            ) : null}
          </div>

          {/* FR-758 / FR-759: footer links bound to their routes; internal
              public destinations open in the same tab (FR-717). */}
          <div id="location">
            <h4 className="text-[22px] font-semibold text-white">Quick Links</h4>
            <nav className="mt-5 space-y-4 text-[14px] text-white/80">
              <button
                type="button"
                onClick={() => navigate("/terms-and-conditions")}
                className="block text-left hover:text-white"
              >
                Terms &amp; Conditions of service
              </button>
              <button
                type="button"
                onClick={() => navigate("/popia")}
                className="block text-left hover:text-white"
              >
                POPIA compliance
              </button>
              <button
                type="button"
                onClick={() => navigate("/membership")}
                className="block text-left hover:text-white"
              >
                Become a member
              </button>
            </nav>
          </div>
        </div>
      </footer>

      {isRegisterOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-3 py-4 sm:px-4 sm:py-6"
        >
          <div
            className="max-h-[95vh] w-full max-w-[920px] overflow-y-auto rounded-[24px] bg-white shadow-2xl sm:rounded-[28px]"
            onClick={handleModalClick}
          >
            <div className="px-5 pb-5 pt-7 sm:px-8 sm:pb-6 sm:pt-8">
              <div className="relative flex items-center justify-center">
                <h2 className="text-center text-[22px] font-bold text-[#0f172a] sm:text-[38px] sm:leading-tight">
                  Restaurant Registration
                </h2>

                <button
                  type="button"
                  onClick={closeRegisterModal}
                  className="absolute right-0 text-[#94a3b8] hover:text-[#64748b]"
                  aria-label="Close registration modal"
                >
                  <X size={22} />
                </button>
              </div>

              {error && <p className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}

              {stepError && (
                <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
                  {stepError}
                </p>
              )}

              <div className="mt-6 flex items-center justify-center gap-2 sm:gap-5">
                <StepItem number={1} label="Owner Details" currentStep={step} />
                <div className="h-[2px] w-8 bg-[#cbd5e1] sm:w-16" />
                <StepItem number={2} label="Franchise Details" currentStep={step} />
                <div className="h-[2px] w-8 bg-[#cbd5e1] sm:w-16" />
                <StepItem number={3} label="Business Details" currentStep={step} />
              </div>

              <div className="mt-6">
                {step === 1 && (
                  <>
                    <SectionCard title="Owner Details">
                      {formData.owners.slice(0, Number(formData.ownersCount)).map((owner, index) => (
                        <div
                          key={owner.id}
                          className={`space-y-5 ${index > 0 ? "mt-6 border-t border-[#e2e8f0] pt-6" : ""}`}
                        >
                          {hasAdditionalOwners && (
                            <h4 className="text-base font-semibold text-[#0f172a]">
                              Owner {index + 1}
                            </h4>
                          )}

                          <TextField
                            label="Name *"
                            name={`owner-name-${index}`}
                            value={owner.name}
                            onChange={(e) => handleOwnerChange(index, "name", e.target.value)}
                            error={errors[`owners.${index}.name`]}
                          />
                          <TextField
                            label="Surname *"
                            name={`owner-surname-${index}`}
                            value={owner.surname}
                            onChange={(e) => handleOwnerChange(index, "surname", e.target.value)}
                            error={errors[`owners.${index}.surname`]}
                          />
                          <TextField
                            label="Email *"
                            name={`owner-email-${index}`}
                            type="email"
                            value={owner.email}
                            onChange={(e) => handleOwnerChange(index, "email", e.target.value)}
                            error={errors[`owners.${index}.email`]}
                          />
                          <PhoneField
                            label="Contact Number *"
                            value={owner.phone_number}
                            onChange={(e) => handleOwnerChange(index, "phone_number", e.target.value)}
                            error={errors[`owners.${index}.phone_number`]}
                          />
                        </div>
                      ))}
                    </SectionCard>

                    <div className="mt-5 rounded-[12px] border border-[#e2e8f0] bg-white p-4">
                      <SelectField
                        label="Number of owners *"
                        name="ownersCount"
                        value={formData.ownersCount}
                        onChange={handleChange}
                        options={["1", "2", "3", "4", "5"]}
                        error={errors.ownersCount}
                      />
                    </div>
                  </>
                )}

                {step === 2 && (
                  <SectionCard title="Franchise Details">
                    <div className="space-y-6">
                      <div>
                        <h4 className="text-base font-semibold text-[#0f172a]">Restaurant Information</h4>
                      </div>

                      <TextField label="Name of restaurant *" name="name" value={formData.name} onChange={handleChange} error={errors.name} />

                      <SelectField
                        label="Type of food *"
                        name="food_type"
                        value={formData.food_type}
                        onChange={handleChange}
                        options={["Seafood", "Fast Food", "Traditional", "Shisanyama", "Pizza", "Other"]}
                        placeholder="Select type"
                        error={errors.food_type}
                      />

                      <div>
                        <label className="mb-2 block text-sm font-medium text-[#334155]">Food compliance *</label>
                        <div className="flex items-center gap-6">
                          <label className="flex items-center gap-2 text-sm text-[#334155]">
                            <input type="radio" name="food_compliance" value="Halal" checked={formData.food_compliance === "Halal"} onChange={handleChange} />
                            Halal
                          </label>

                          <label className="flex items-center gap-2 text-sm text-[#334155]">
                            <input type="radio" name="food_compliance" value="Non-Halal" checked={formData.food_compliance === "Non-Halal"} onChange={handleChange} />
                            Non-Halal
                          </label>
                        </div>
                        {errors.food_compliance && <p className="mt-1 text-sm text-red-600">{errors.food_compliance}</p>}
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-medium text-[#334155]">Alcohol service</label>
                        <div className="flex items-center gap-6">
                          <label className="flex items-center gap-2 text-sm text-[#334155]">
                            <input type="radio" name="alcohol_service" value="Alcohol" checked={formData.alcohol_service === "Alcohol"} onChange={handleChange} />
                            Alcohol
                          </label>

                          <label className="flex items-center gap-2 text-sm text-[#334155]">
                            <input type="radio" name="alcohol_service" value="Non-alcohol" checked={formData.alcohol_service === "Non-alcohol"} onChange={handleChange} />
                            Non-alcohol
                          </label>
                        </div>
                        {errors.alcohol_service && <p className="mt-1 text-sm text-red-600">{errors.alcohol_service}</p>}
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-medium text-[#334155]">Street address *</label>

                        {formData.restaurantAddressMode === "search" ? (
                          <>
                            <ReactGoogleAutocomplete
                              apiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY}
                              options={{ types: ["address"], componentRestrictions: { country: "za" } }}
                              className={`mt-1 h-[56px] w-full rounded-[12px] bg-white px-4 text-[16px] outline-none transition placeholder:text-[#9ca3af] ${errors.full_address ? "border border-red-300 focus:border-red-500" : "border border-[#cbd5e1] focus:border-[#94a3b8]"
                                }`}
                              placeholder="Search address..."
                              ref={restaurantStreetAutoRef}
                              value={restaurantStreetQuery}
                              onChange={(e) => {
                                const v = e.target.value;
                                setRestaurantStreetQuery(v);
                                clearFieldError("full_address");
                                setFormData((prev) => ({ ...prev, street: v, full_address: v }));
                              }}
                              onPlaceSelected={handleRestaurantPlaceSelected}
                            />

                            {errors.full_address && <p className="mt-1 text-sm text-red-600">{errors.full_address}</p>}

                            {formData.full_address && <p className="mt-2 text-sm text-[#475569]">{formData.full_address}</p>}

                            <button
                              type="button"
                              onClick={() => {
                                setErrors({});
                                setFormData((prev) => ({
                                  ...prev,
                                  restaurantAddressMode: "manual",
                                  street: "",
                                  suburb: "",
                                  city: "",
                                  province: "",
                                  postal_code: "",
                                  full_address: "",
                                  latitude: "",
                                  longitude: "",
                                }));
                                setRestaurantStreetQuery("");
                              }}
                              className="mt-2 text-sm text-[#3b82f6] hover:underline"
                            >
                              Enter address manually
                            </button>
                          </>
                        ) : (
                          <>
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                              <TextField label="Street *" name="street" value={formData.street} onChange={handleChange} error={errors.street} />
                              <TextField label="Suburb *" name="suburb" value={formData.suburb} onChange={handleChange} error={errors.suburb} />
                              <TextField label="City *" name="city" value={formData.city} onChange={handleChange} error={errors.city} />
                              <TextField label="Province *" name="province" value={formData.province} onChange={handleChange} error={errors.province} />
                              <div className="md:col-span-2">
                                <TextField label="Postal code" name="postal_code" value={formData.postal_code} onChange={handleChange} error={errors.postal_code} />
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                setErrors({});
                                setFormData((prev) => ({ ...prev, restaurantAddressMode: "search" }));
                              }}
                              className="mt-2 text-sm text-[#3b82f6] hover:underline"
                            >
                              Search address instead
                            </button>
                          </>
                        )}
                      </div>

                      <div className="border-t border-[#e2e8f0] pt-6">
                        <h4 className="text-base font-semibold text-[#0f172a]">Company Information</h4>
                      </div>

                      <TextField label="Company name *" name="companyName" value={formData.companyName} onChange={handleChange} error={errors.companyName} />

                      <div>
                        <label className="mb-2 block text-sm font-medium text-[#334155]">Address of the company *</label>

                        {formData.companyAddressMode === "search" ? (
                          <>
                            <ReactGoogleAutocomplete
                              apiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY}
                              options={{ types: ["address"], componentRestrictions: { country: "za" } }}
                              className={`mt-1 h-[56px] w-full rounded-[12px] bg-white px-4 text-[16px] outline-none transition placeholder:text-[#9ca3af] ${errors.company_full_address ? "border border-red-300 focus:border-red-500" : "border border-[#cbd5e1] focus:border-[#94a3b8]"
                                }`}
                              placeholder="Search company address..."
                              ref={companyStreetAutoRef}
                              value={companyStreetQuery}
                              onChange={(e) => {
                                const v = e.target.value;
                                setCompanyStreetQuery(v);
                                clearFieldError("company_full_address");
                                setFormData((prev) => ({ ...prev, company_street: v, company_full_address: v }));
                              }}
                              onPlaceSelected={handleCompanyPlaceSelected}
                            />

                            {errors.company_full_address && <p className="mt-1 text-sm text-red-600">{errors.company_full_address}</p>}

                            {formData.company_full_address && <p className="mt-2 text-sm text-[#475569]">{formData.company_full_address}</p>}

                            <button
                              type="button"
                              onClick={() => {
                                setErrors({});
                                setFormData((prev) => ({
                                  ...prev,
                                  companyAddressMode: "manual",
                                  company_full_address: "",
                                  company_street: "",
                                  company_suburb: "",
                                  company_city: "",
                                  company_province: "",
                                  company_postal_code: "",
                                }));
                                setCompanyStreetQuery("");
                              }}
                              className="mt-2 text-sm text-[#3b82f6] hover:underline"
                            >
                              Enter address manually
                            </button>
                          </>
                        ) : (
                          <>
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                              <TextField label="Company street *" name="company_street" value={formData.company_street} onChange={handleChange} error={errors.company_street} />
                              <TextField label="Company suburb *" name="company_suburb" value={formData.company_suburb} onChange={handleChange} error={errors.company_suburb} />
                              <TextField label="Company city *" name="company_city" value={formData.company_city} onChange={handleChange} error={errors.company_city} />
                              <TextField label="Company province *" name="company_province" value={formData.company_province} onChange={handleChange} error={errors.company_province} />
                              <div className="md:col-span-2">
                                <TextField label="Company postal code" name="company_postal_code" value={formData.company_postal_code} onChange={handleChange} error={errors.company_postal_code} />
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                setErrors({});
                                setFormData((prev) => ({ ...prev, companyAddressMode: "search" }));
                              }}
                              className="mt-2 text-sm text-[#3b82f6] hover:underline"
                            >
                              Search address instead
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </SectionCard>
                )}

                {step === 3 && (
                  <SectionCard title="Business Details">
                    <div className="space-y-8">
                      <div className="space-y-4">
                        <h4 className="text-base font-semibold text-[#0f172a]">Company Legal & Tax Info</h4>

                        <TextField label="Company registration number *" name="business_license" value={formData.business_license} onChange={handleChange} error={errors.business_license} />
                        <TextField label="Tax number" name="tax_number" value={formData.tax_number} onChange={handleChange} error={errors.tax_number} />
                        <TextField
                          label={formData.alcohol_service === "Alcohol" ? "Alcohol license *" : "Alcohol license"}
                          name="alcohol_license"
                          value={formData.alcohol_license}
                          onChange={handleChange}
                          placeholder="Example: GPL/LIQ/2024/001234"
                          error={errors.alcohol_license}
                        />
                      </div>

                      <div className="space-y-4">
                        <h4 className="text-base font-semibold text-[#0f172a]">Banking Details</h4>

                        <SelectField label="Name of bank *" name="bank_name" value={formData.bank_name} onChange={handleChange} options={Object.keys(BANK_RULES)} placeholder="Select bank" error={errors.bank_name} />

                        <TextField label="Account number *" name="bank_account_number" value={formData.bank_account_number} onChange={handleChange} error={errors.bank_account_number} />

                        <div>
                          <label className="mb-2 block text-sm font-medium text-[#334155]">Account type *</label>
                          <select
                            name="bank_account_type"
                            value={formData.bank_account_type}
                            onChange={handleChange}
                            className={`h-[56px] w-full rounded-[12px] bg-white px-4 text-[16px] outline-none transition ${errors.bank_account_type ? "border border-red-300 focus:border-red-500" : "border border-[#cbd5e1] focus:border-[#94a3b8]"}`}
                          >
                            {ACCOUNT_TYPE_OPTIONS.map(({ value, label }) => (
                              <option key={value} value={value}>
                                {label}
                              </option>
                            ))}
                          </select>
                          {errors.bank_account_type && <p className="mt-1 text-sm text-red-600">{errors.bank_account_type}</p>}
                        </div>

                        {/* EES-1168: branch code is read-only, auto-filled from the selected bank's universal code. */}
                        <TextField label="Branch code (auto-filled from bank)" name="bank_branch_code" value={formData.bank_branch_code} onChange={handleChange} error={errors.bank_branch_code} readOnly placeholder="Select a bank above" />
                      </div>

                      <div className="space-y-4">
                        <h4 className="text-base font-semibold text-[#0f172a]">Required Documents (PDF only)</h4>

                        <FileUploadField label="Food compliance certificate *" file={formData.food_compliance_file} onChange={(file) => handleFileChange("food_compliance_file", file)} error={errors.food_compliance_file} />
                        {formData.food_compliance === "Halal" && (
                          <FileUploadField label="Halal certificate document *" file={formData.halal_certificate_file} onChange={(file) => handleFileChange("halal_certificate_file", file)} error={errors.halal_certificate_file} />
                        )}
                        {formData.alcohol_service === "Alcohol" && (
                          <FileUploadField label="Alcohol license document *" file={formData.alcohol_license_file} onChange={(file) => handleFileChange("alcohol_license_file", file)} error={errors.alcohol_license_file} />
                        )}
                        <FileUploadField label="Tax certificate *" file={formData.tax_file} onChange={(file) => handleFileChange("tax_file", file)} error={errors.tax_file} />
                        <FileUploadField label="CIPC certificate of the company *" file={formData.cipc_file} onChange={(file) => handleFileChange("cipc_file", file)} error={errors.cipc_file} />
                        <FileUploadField label="Proof of banking document *" file={formData.proof_of_banking_file} onChange={(file) => handleFileChange("proof_of_banking_file", file)} error={errors.proof_of_banking_file} />

                        {formData.owners.slice(0, Number(formData.ownersCount)).map((owner, index) => (
                          <FileUploadField
                            key={`owner-id-${owner.id}-${index}`}
                            label={`Owner ${index + 1} ID document *`}
                            file={owner.id_file}
                            onChange={(file) => handleOwnerFileChange(index, "id_file", file)}
                            error={errors[`owners.${index}.id_file`]}
                          />
                        ))}
                      </div>

                      <div className="space-y-3 border-t border-[#e2e8f0] pt-6">
                        <h4 className="text-base font-semibold text-[#0f172a]">Declarations</h4>

                        <label className="flex items-start gap-3 text-sm text-[#334155]">
                          <input
                            type="checkbox"
                            id="confirm_accurate"
                            checked={confirmAccurate}
                            onChange={(e) => setConfirmAccurate(e.target.checked)}
                            className="mt-1 h-4 w-4"
                          />
                          <span>I confirm the information provided is accurate and complete.</span>
                        </label>

                        {errors.confirm_accurate && (
                          <p className="text-sm text-red-600">{errors.confirm_accurate}</p>
                        )}

                        <label className="flex items-start gap-3 text-sm text-[#334155]">
                          <input
                            type="checkbox"
                            id="accept_terms"
                            checked={acceptTerms}
                            onChange={(e) => setAcceptTerms(e.target.checked)}
                            className="mt-1 h-4 w-4"
                          />
                          <span>
                            I have read and agree to the{" "}
                            <a
                              href="/terms-and-conditions"
                              target="_blank"
                              rel="noreferrer"
                              className="font-medium text-[#3b82f6] underline"
                            >
                              Terms and Conditions
                            </a>
                            {termsVersionNumber ? (
                              <span className="text-[#64748b]" data-testid="tc-version-label">
                                {" "}
                                (Version {termsVersionNumber})
                              </span>
                            ) : null}
                            .
                          </span>
                        </label>

                        {!termsAvailable && (
                          <p className="text-sm text-[#64748b]">
                            Loading the current Terms and Conditions…
                          </p>
                        )}

                        {errors.accept_terms && (
                          <p className="text-sm text-red-600">{errors.accept_terms}</p>
                        )}
                      </div>
                    </div>
                  </SectionCard>
                )}
              </div>

              <div className="mt-6 flex flex-col-reverse gap-3 border-t border-[#e2e8f0] pt-4 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  disabled={loading}
                  onClick={step === 1 ? closeRegisterModal : prevStep}
                  className="rounded-full border border-[#3b82f6] px-6 py-2 text-sm font-medium text-[#3b82f6] transition hover:bg-[#eff6ff] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {step === 1 ? "Cancel" : "Back"}
                </button>

                <button
                  type="button"
                  disabled={loading || (step === 3 && (!acceptTerms || !confirmAccurate || !termsAvailable))}
                  onClick={step === 3 ? handleSubmit : nextStep}
                  className="inline-flex items-center gap-2 rounded-full bg-[#3b82f6] px-6 py-2 text-sm font-medium text-white transition hover:bg-[#2563eb] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {step === 3 ? (loading ? "Submitting..." : "Submit") : "Next"}
                  {step !== 3 && <ChevronRight size={16} />}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isLoginOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-3 py-4 sm:px-4 sm:py-6" onClick={closeLoginModal}>
          <div className="relative w-full max-w-[1028px] overflow-hidden rounded-[22px] bg-white shadow-2xl" onClick={handleModalClick}>
            <button
              type="button"
              onClick={closeLoginModal}
              className="absolute left-[50%] top-5 z-20 -translate-x-3 text-[#94a3b8] transition hover:text-[#64748b] md:left-auto md:right-[calc(50%+14px)] md:translate-x-0"
              aria-label="Close login modal"
            >
              <X size={22} />
            </button>

            <div className="grid min-h-[535px] grid-cols-1 md:grid-cols-2">
              <div className="flex flex-col justify-center bg-[#f7f7f7] px-6 py-10 sm:px-10 md:px-14">
                <div className="mx-auto w-full max-w-[450px] md:mx-0">
                  <h2 className="text-[30px] font-bold leading-none text-[#0f172a] sm:text-[32px]">Sign In</h2>

                  <p className="mt-4 text-[16px] text-[#64748b] sm:text-[18px]">Access your restaurant dashboard</p>

                  {loginError && <p className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">{loginError}</p>}

                  {loginInfo && !loginError && <p className="mt-6 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">{loginInfo}</p>}

                  <form onSubmit={handleLoginSubmit} className="mt-8 space-y-5">
                    <div>
                      <label className="mb-2 block text-sm font-medium text-[#334155]">Email Address</label>
                      <input
                        type="text"
                        name="identifier"
                        value={loginValues.identifier}
                        onChange={handleLoginChange}
                        autoComplete="username"
                        placeholder="your@email.com"
                        className="h-12 w-full rounded-2xl border border-[#cbd5e1] bg-white px-4 text-sm outline-none transition placeholder:text-[#94a3b8] focus:border-[#3b82f6]"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium text-[#334155]">Password</label>

                      <div className="relative">
                        <input
                          type={showLoginPassword ? "text" : "password"}
                          name="password"
                          value={loginValues.password}
                          onChange={handleLoginChange}
                          autoComplete="current-password"
                          placeholder="Enter your password"
                          className="h-12 w-full rounded-2xl border border-[#cbd5e1] bg-white px-4 pr-12 text-sm outline-none transition placeholder:text-[#94a3b8] focus:border-[#3b82f6]"
                        />

                        <button
                          type="button"
                          className="absolute inset-y-0 right-3 flex items-center text-[#94a3b8] transition hover:text-[#64748b]"
                          onClick={() => setShowLoginPassword((prev) => !prev)}
                          aria-label={showLoginPassword ? "Hide password" : "Show password"}
                        >
                          {showLoginPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
                      <label className="flex items-center gap-2 text-sm font-medium text-[#334155]">
                        <input
                          type="checkbox"
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          className="h-4 w-4 rounded border border-[#cbd5e1] text-[#3b82f6] focus:ring-[#3b82f6]"
                        />
                        Remember Me
                      </label>

                      {loginRecoveryMode !== "SUPPORT" && (
                        <button
                          type="button"
                          onClick={() => {
                            setShowForgotPassword(true);
                            setForgotIdentifier(loginValues.identifier || "");
                            setForgotError("");
                            setForgotInfo("");
                          }}
                          className="text-sm font-medium text-[#3b82f6] transition hover:underline"
                        >
                          Forgot Password?
                        </button>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={loginLoading}
                      className="mt-1 h-12 w-full rounded-2xl bg-[#2563eb] text-lg font-semibold text-white shadow-[0_8px_20px_rgba(37,99,235,0.25)] transition hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-70"
                    >
                      {loginLoading ? "Signing In..." : "Sign In"}
                    </button>
                  </form>

                  {/* Locked out / Recover Account */}
                  {loginRecoveryMode !== "SUPPORT" && (
                    <div className="mt-6 text-center">
                      <p className="text-xs text-[#94a3b8]">Locked out or lost access?</p>
                      <button
                        type="button"
                        onClick={() => {
                          setShowRecoveryModal(true);
                          closeLoginModal();
                        }}
                        className="mt-2 inline-flex items-center justify-center rounded-lg border border-[#3b82f6] px-5 py-2 text-sm font-semibold text-[#3b82f6] transition hover:bg-blue-50"
                      >
                        Recover Account
                      </button>
                    </div>
                  )}

                  <div className="mt-6 text-center">
                    <p className="text-sm text-[#475569]">
                      Don&apos;t have an account?{" "}
                      <button
                        type="button"
                        onClick={() => {
                          closeLoginModal();
                          openRegisterModal();
                        }}
                        className="font-semibold text-[#2563eb] hover:underline"
                      >
                        Register
                      </button>
                    </p>
                  </div>
                </div>
              </div>

              <div className="relative hidden overflow-hidden bg-gradient-to-br from-[#3b82f6] via-[#2563eb] to-[#1d4ed8] md:flex md:items-center md:justify-center">
                <div className="absolute inset-0 opacity-20">
                  <div className="h-full w-full bg-[linear-gradient(to_right,rgba(255,255,255,0.12)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.12)_1px,transparent_1px)] bg-[size:48px_48px]" />
                </div>

                <div className="absolute inset-0">
                  <div className="absolute right-0 top-0 h-44 w-44 bg-white/5 [clip-path:polygon(100%_0,0_0,100%_100%)]" />
                  <div className="absolute bottom-0 left-0 h-44 w-44 bg-white/5 [clip-path:polygon(0_100%,0_0,100%_100%)]" />
                </div>

                <div className="relative z-10 flex max-w-[360px] flex-col items-center px-8 text-center text-white">
                  <div className="mb-16 flex h-24 w-24 items-center justify-center rounded-[18px] bg-white/10 shadow-[0_8px_30px_rgba(255,255,255,0.08)]">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full border-[3px] border-white">
                      <span className="text-[36px] font-light leading-none">+</span>
                    </div>
                  </div>

                  <h3 className="text-[28px] font-bold leading-[1.2]">
                    Manage your restaurant
                    <br />
                    with EasyEats
                  </h3>

                  <p className="mt-6 text-[16px] text-white/90">Track orders. Grow faster.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Account Recovery Modal (SMS OTP) */}
      <AccountRecoveryModal
        open={showRecoveryModal}
        onClose={() => setShowRecoveryModal(false)}
        initialIdentifier={loginValues.identifier?.trim() || ""}
        inlineEmailChange
      />

      {showForgotPassword && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 px-4 py-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-lg sm:p-6" onClick={handleModalClick}>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-800">Forgot Password</h3>
              <button
                type="button"
                onClick={() => {
                  if (!forgotLoading) {
                    setShowForgotPassword(false);
                    setForgotError("");
                    setForgotInfo("");
                  }
                }}
                className="text-gray-500 hover:text-gray-700"
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            {forgotError && <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-center text-sm text-red-600">{forgotError}</div>}

            {forgotInfo && !forgotError && <div className="mb-3 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-center text-sm text-green-700">{forgotInfo}</div>}

            <form onSubmit={handleForgotPassword}>
              <label className="mb-2 block text-gray-700">Email or Username</label>
              <input
                type="text"
                value={forgotIdentifier}
                onChange={(e) => {
                  setForgotIdentifier(e.target.value);
                  setForgotError("");
                  setForgotInfo("");
                }}
                className="mb-3 w-full rounded-lg border border-gray-300 p-2 focus:outline-none focus:ring-2 focus:ring-[#158ebd]"
                placeholder="Enter your email or username"
              />

              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={() => {
                    if (!forgotLoading) {
                      setShowForgotPassword(false);
                      setForgotError("");
                      setForgotInfo("");
                    }
                  }}
                  className="w-full rounded-lg border border-gray-300 p-2 text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={forgotLoading}
                  className={`w-full rounded-lg p-2 text-white transition ${forgotLoading ? "cursor-not-allowed bg-[#158ebd]" : "bg-[#158ebd] hover:bg-[#0f6f95]"
                    }`}
                >
                  {forgotLoading ? "Sending..." : "Send Reset Link"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showRegistrationSuccess && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 px-4 py-4">
          <div className="relative w-full max-w-[560px] rounded-[28px] bg-white px-8 py-10 text-center shadow-2xl sm:px-14 sm:py-10" onClick={handleModalClick}>
            <button
              type="button"
              onClick={() => setShowRegistrationSuccess(false)}
              className="absolute right-5 top-5 text-[#94a3b8] transition hover:text-[#64748b]"
              aria-label="Close"
            >
              <X size={20} />
            </button>

            <div className="mx-auto flex h-[100px] w-[100px] items-center justify-center rounded-full bg-green-100">
              <CircleCheck size={56} className="text-green-500" />
            </div>

            <h3 className="mt-8 text-[30px] font-bold text-[#0f172a]">Registration Submitted</h3>

            <p className="mx-auto mt-5 max-w-[420px] text-[22px] leading-8 text-[#475569]">
              Thank you! Your application has been received. We will review it and get back to you via email soon.
            </p>

            <button
              type="button"
              onClick={() => {
                setShowRegistrationSuccess(false);
                openLoginModal();
              }}
              className="mt-10 inline-flex h-[60px] min-w-[134px] items-center justify-center rounded-[28px] bg-[#3b82f6] px-8 text-[18px] font-semibold text-white transition hover:bg-[#2563eb]"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* OTP Verification Modal — shown after Step 1 validation */}
      <OtpVerificationModal
        open={showOtpModal}
        email={formData.owners?.[0]?.email || ""}
        phone={formData.owners?.[0]?.phone_number || ""}
        onVerified={handleOtpVerified}
        onBack={() => setShowOtpModal(false)}
        onClose={() => setShowOtpModal(false)}
      />
    </div>
  );
};

function StepItem({ number, label, currentStep }) {
  const isCompleted = currentStep > number;
  const isActive = currentStep === number;

  return (
    <div className="flex min-w-0 flex-col items-center text-center">
      <div
        className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold ${isActive || isCompleted
            ? "bg-[#3b82f6] text-white"
            : "bg-[#e5e7eb] text-[#64748b]"
          }`}
      >
        {isCompleted ? <Check size={16} /> : number}
      </div>

      <span
        className={`mt-2 text-[11px] sm:text-xs ${isActive
            ? "text-[#3b82f6] font-medium"
            : isCompleted
              ? "text-[#2563eb]"
              : "text-[#64748b]"
          }`}
      >
        {label}
      </span>
    </div>
  );
}

function SectionCard({ title, children }) {
  return (
    <div className="rounded-[18px] border border-[#e2e8f0] bg-[#f8fafc] px-6 py-6 shadow-sm">
      {title && <h3 className="mb-5 text-lg font-semibold text-[#334155]">{title}</h3>}
      <div className="space-y-5">{children}</div>
    </div>
  );
}

function TextField({ label, name, value, onChange, placeholder = "", type = "text", error, readOnly = false }) {
  const hasValue = String(value || "").trim().length > 0;
  const isInvalid = Boolean(error);
  const isValid = hasValue && !error;

  return (
    <div>
      <label className="mb-3 block text-[18px] font-medium text-[#334155]">{label}</label>

      <div className="relative">
        <input
          name={name}
          type={type}
          value={value || ""}
          onChange={onChange}
          placeholder={placeholder}
          readOnly={readOnly}
          aria-readonly={readOnly}
          tabIndex={readOnly ? -1 : undefined}
          className={`h-[56px] w-full rounded-[12px] px-4 pr-12 text-[16px] text-[#0f172a] outline-none transition placeholder:text-[#9ca3af] ${readOnly ? "bg-[#f1f5f9] cursor-not-allowed " : "bg-white "}${isInvalid
              ? "border border-red-500 focus:border-red-500"
              : isValid
                ? "border border-green-500 focus:border-green-500"
                : "border border-[#cbd5e1] focus:border-[#94a3b8]"
            }`}
        />

        {isValid && <Check size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-green-500" />}
        {isInvalid && <X size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-red-500" />}
      </div>

      {isInvalid && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
}

function PhoneField({ label, value, onChange, error }) {
  const selectedCountry = getCountryByPhone(value);
  const rawValue = String(value || "");
  const localNumber = rawValue.startsWith(selectedCountry.code)
    ? rawValue.slice(selectedCountry.code.length)
    : "";
  const hasValue = localNumber.trim().length > 0;
  const isInvalid = Boolean(error);
  const isValid = hasValue && !error;

  const handleCountryChange = (e) => {
    const newCountry = COUNTRY_CODES.find((country) => country.code === e.target.value);
    const digits = localNumber.replace(/[^0-9]/g, "").slice(0, newCountry.maxLength);

    onChange({
      target: {
        value: newCountry.code + digits,
      },
    });
  };

  const handleNumberChange = (e) => {
    let digits = e.target.value.replace(/[^0-9]/g, "");

    if (digits.startsWith("0")) {
      digits = digits.slice(1);
    }

    digits = digits.slice(0, selectedCountry.maxLength);

    onChange({
      target: {
        value: selectedCountry.code + digits,
      },
    });
  };

  return (
    <div>
      <label className="mb-3 block text-[18px] font-medium text-[#334155]">{label}</label>

      <div className="flex flex-col gap-4 sm:flex-row">
        <select
          value={selectedCountry.code}
          onChange={handleCountryChange}
          className="h-[56px] w-full rounded-[12px] border border-[#cbd5e1] bg-white px-4 text-[16px] text-[#0f172a] outline-none transition focus:border-[#94a3b8] sm:w-[220px]"
        >
          {COUNTRY_CODES.map((country) => (
            <option key={country.code} value={country.code}>
              {country.flag} {country.country} ({country.code})
            </option>
          ))}
        </select>

        <div className="relative flex-1">
          <input
            type="tel"
            value={localNumber}
            onChange={handleNumberChange}
            placeholder="Enter phone number"
            className={`h-[56px] w-full rounded-[12px] bg-white px-5 pr-12 text-[16px] outline-none placeholder:text-[#9ca3af] ${
              isInvalid
                ? "border border-red-500 focus:border-red-500"
                : isValid
                  ? "border border-green-500 focus:border-green-500"
                  : "border border-[#cbd5e1] focus:border-[#94a3b8]"
            }`}
          />

          {isValid && <Check size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-green-500" />}
          {isInvalid && <X size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-red-500" />}
        </div>
      </div>

      {isInvalid && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
}

function SelectField({ label, name, value, onChange, options, placeholder = "Select option", error }) {
  return (
    <div>
      <label className="mb-3 block text-[18px] font-medium text-[#334155]">{label}</label>
      <select
        name={name}
        value={value || ""}
        onChange={onChange}
        className={`h-[56px] w-full rounded-[12px] bg-white px-4 text-[16px] outline-none transition ${error ? "border border-red-300 focus:border-red-500" : "border border-[#cbd5e1] focus:border-[#94a3b8]"
          }`}
      >
        <option value="" disabled>
          {placeholder}
        </option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
}

function FileUploadField({ label, file, onChange, error }) {
  const inputId = label.replace(/\s+/g, "-").toLowerCase();

  return (
    <div>
      <label className="mb-3 block text-[18px] font-medium text-[#334155]">{label}</label>

      <label
        htmlFor={inputId}
        className={`flex min-h-[112px] w-full cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-4 py-6 text-center transition ${error ? "border-red-300 bg-red-50 hover:border-red-400" : "border-[#cbd5e1] bg-white hover:border-[#3b82f6] hover:bg-[#f8fbff]"
          }`}
      >
        <Upload size={20} className="mb-3 text-[#94a3b8]" />

        {file ? (
          <div className="space-y-1">
            <p className="text-sm font-medium text-[#0f172a]">{file.name}</p>
            <p className="text-xs text-[#64748b]">File selected</p>
          </div>
        ) : (
          <p className="text-sm text-[#64748b]">
            PDF only • Max 10MB • Drag and drop or <span className="font-medium text-[#3b82f6]">browse files</span>
          </p>
        )}

        <input id={inputId} type="file" accept="application/pdf" className="hidden" onChange={(e) => onChange(e.target.files?.[0])} />
      </label>

      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
}

export default HomePage;