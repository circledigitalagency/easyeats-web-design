import { forwardRef, useRef, useState } from "react";
import { Paperclip, Check, X, Copy, Printer } from "lucide-react";
import api from "../../lib/api";

// FR-681: approved topic list, including "Becoming a franchise partner" and
// "Privacy request". Final list is owner-managed (OI-03); server is the source
// of truth and rejects unlisted identifiers (VAL-LP-003).
const TOPICS = [
  { value: "BECOMING_A_FRANCHISE_PARTNER", label: "Becoming a franchise partner" },
  { value: "PRICING_AND_INVESTMENT", label: "Pricing & investment" },
  { value: "TERRITORY_AVAILABILITY", label: "Territory availability" },
  { value: "PLATFORM_FEATURES_AND_DEMO", label: "Platform features & demo" },
  { value: "TECHNICAL_ISSUE", label: "Technical issue" },
  { value: "PRIVACY_REQUEST", label: "Privacy request" },
  { value: "SOMETHING_ELSE", label: "Something else" },
];

// POPIA notice route; the consent link and footer link open it in a new tab on
// the support page (FR-685, FR-717) with opener protection (FR-745).
const POPIA_NOTICE_URL = "/popia";

// Consent-wording version recorded with the submission (FR-684 / FR-704).
// Pending Information Officer approval (OI-04).
const CONSENT_WORDING_VERSION = "draft-0.1";

// Proposed field limits (Section 3.2); pending owner approval (OI-03).
const LIMITS = {
  fullName: 100,
  email: 254,
  businessName: 150,
  subject: 150,
  message: 5000,
};

// FR-738 / VAL-LP-010: optional existing reference in EZ-XXXXXX format using the
// proposed unambiguous alphabet (Section 3.2). Case is normalised to upper.
const EXISTING_REF_PATTERN = /^EZ-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/;

const MAX_FILE_BYTES = 10_000_000; // FR-682: 10 MB (10,000,000 bytes)
const ALLOWED_FILE_TYPES = ["application/pdf", "image/jpeg", "image/png"];

const TOKENS = {
  brandBlue: "#2F7DE1",
  brandBlueHover: "#1E63C4",
  navy: "#0B1E3A",
  ink: "#16233A",
  muted: "#5A6B82",
  border: "#D9E2EE",
  errorRed: "#C05353",
  errorBg: "#FDF6F6",
  successGreen: "#2E7D5B",
  successBg: "#E4F2EA",
  warnBg: "#FBF6E3",
  warnInk: "#6B5A16",
  surface: "#FCFDFF",
  cardBg: "#FFFFFF",
  sectionBg: "#FFFFFF",
};

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);

// A per-tab intake-session id so the backend can apply session-scoped rate
// limits (FR-708). This is a client hint for abuse control, not an auth
// credential and not the durable intake session of FR-726.
const getIntakeSessionId = () => {
  try {
    const existing = sessionStorage.getItem("ee_intake_session");
    if (existing) return existing;
    const id = crypto.randomUUID
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2) + Date.now().toString(36);
    sessionStorage.setItem("ee_intake_session", id);
    return id;
  } catch {
    return null;
  }
};

const SupportFormSection = forwardRef(({ onClose, standalone = false }, ref) => {
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    businessName: "",
    topic: "BECOMING_A_FRANCHISE_PARTNER",
    subject: "",
    message: "",
    existingTrackingId: "",
  });
  const [file, setFile] = useState(null);
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [trackingId, setTrackingId] = useState("");
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [copyStatus, setCopyStatus] = useState(""); // MSG-LP-012 / MSG-LP-013
  const fileInputRef = useRef(null);
  const errorSummaryRef = useRef(null);
  const consentRef = useRef(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
    setServerError("");
  };

  const handleFileChange = (e) => {
    const selectedFiles = e.target.files;
    // FR-682 / VAL-LP-006: one file only — reject attempts to select multiple.
    if (selectedFiles && selectedFiles.length > 1) {
      setErrors((prev) => ({ ...prev, file: "Please attach only one file." }));
      return;
    }
    const selected = selectedFiles?.[0];
    if (!selected) return;
    if (selected.size > MAX_FILE_BYTES) {
      setErrors((prev) => ({
        ...prev,
        file: "Use one allowed document or image up to 10 MB, or remove the file.",
      }));
      return;
    }
    if (!ALLOWED_FILE_TYPES.includes(selected.type)) {
      setErrors((prev) => ({
        ...prev,
        file: "Use one allowed document or image up to 10 MB, or remove the file.",
      }));
      return;
    }
    setFile(selected);
    setErrors((prev) => ({ ...prev, file: "" }));
  };

  // Client validation mirroring the VAL-LP codes (server remains authoritative).
  const validate = () => {
    const next = {};
    const fullName = form.fullName.trim();
    const email = form.email.trim();
    const subject = form.subject.trim();
    const message = form.message.trim();
    const existingRef = form.existingTrackingId.trim().toUpperCase();

    if (!fullName) next.fullName = "Enter your full name."; // VAL-LP-001
    else if (fullName.length > LIMITS.fullName)
      next.fullName = `Full name must not exceed ${LIMITS.fullName} characters.`; // VAL-LP-009

    if (!email) next.email = "Enter a valid email address."; // VAL-LP-002
    else if (!isValidEmail(email) || email.length > LIMITS.email)
      next.email = "Enter a valid email address.";

    if (!TOPICS.some((t) => t.value === form.topic))
      next.topic = "Choose a listed topic."; // VAL-LP-003

    if (!subject) next.subject = "Enter a subject."; // VAL-LP-004
    else if (subject.length > LIMITS.subject)
      next.subject = `Subject must not exceed ${LIMITS.subject} characters.`;

    if (!message) next.message = "Tell us what you need help with."; // VAL-LP-005
    else if (message.length > LIMITS.message)
      next.message = `Message must not exceed ${LIMITS.message} characters.`;

    if (form.businessName.trim().length > LIMITS.businessName)
      next.businessName = `Business name must not exceed ${LIMITS.businessName} characters.`;

    // FR-738 / VAL-LP-010: optional, but if present must match EZ-XXXXXX.
    if (existingRef && !EXISTING_REF_PATTERN.test(existingRef))
      next.existingTrackingId =
        "Enter the tracking ID in EZ-XXXXXX format, or leave this field blank.";

    // FR-686 / VAL-LP-007: explicit consent required.
    if (!consent)
      next.consent = "Select the processing consent checkbox before sending.";

    setErrors(next);
    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      // FR-687: announce and focus the error summary.
      setTimeout(() => errorSummaryRef.current?.focus(), 0);
      return;
    }

    try {
      setSubmitting(true);

      const formData = new FormData();
      formData.append("fullName", form.fullName.trim());
      formData.append("email", form.email.trim());
      formData.append("businessName", form.businessName.trim());
      formData.append("topic", form.topic);
      formData.append("subject", form.subject.trim());
      formData.append("message", form.message.trim());
      // FR-738: optional existing reference (normalised). Backend links it as an
      // unverified candidate when supported (FR-739).
      if (form.existingTrackingId.trim()) {
        formData.append("existingTrackingId", form.existingTrackingId.trim().toUpperCase());
      }
      // FR-704: record consent evidence versions with the submission.
      formData.append("consent", "true");
      formData.append("consentWordingVersion", CONSENT_WORDING_VERSION);
      // FR-688 / FR-724: idempotency key for safe retries.
      formData.append(
        "idempotencyKey",
        crypto.randomUUID
          ? crypto.randomUUID()
          : Math.random().toString(36).slice(2) + Date.now().toString(36)
      );
      if (file) formData.append("file", file);

      const response = await api.post("/api/v1/enquiries", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
          "X-Intake-Session": getIntakeSessionId(),
        },
      });

      setTrackingId(response.data?.trackingId || response.data?.enquiryReference || "");
      setSubmitted(true);
    } catch (err) {
      // FR-708 / MSG-LP-005: surface the rate-limit / conflict message when the
      // server provides one; otherwise a generic retry message.
      const status = err?.response?.status;
      const serverMsg = err?.response?.data?.message;
      if ((status === 429 || status === 409) && serverMsg) {
        setServerError(serverMsg);
      } else {
        setServerError(
          "We couldn't send your request. Please check your connection and try again — your details are still here."
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  // FR-742: Copy tracking ID. Announces MSG-LP-012 on success, MSG-LP-013 when
  // the clipboard is unavailable (the ID text remains selectable either way).
  const handleCopyTrackingId = async () => {
    if (!trackingId) return;
    try {
      if (!navigator.clipboard?.writeText) throw new Error("clipboard unavailable");
      await navigator.clipboard.writeText(trackingId);
      setCopyStatus("Tracking ID copied.");
    } catch {
      setCopyStatus("Copy is unavailable. Select the tracking ID text and copy it, or print your receipt.");
    }
  };

  // FR-742: Print receipt — reference, acceptance time and support URL only; no
  // enquiry free text (name, subject, message, attachment) is printed.
  const handlePrintReceipt = () => {
    const supportUrl = `${window.location.origin}/support`;
    const acceptedAt = new Date().toLocaleString();
    const win = window.open("", "_blank", "noopener,noreferrer,width=480,height=600");
    if (!win) {
      setCopyStatus("Printing is unavailable. Select the tracking ID text and copy it instead.");
      return;
    }
    // Values are plain text we control (tracking id, timestamp, our own URL).
    win.document.write(
      `<!doctype html><html><head><title>EasyEats support receipt</title>` +
        `<meta charset="utf-8" /></head><body style="font-family:system-ui,sans-serif;padding:32px;color:#16233A">` +
        `<h1 style="font-size:18px">EasyEats support request receipt</h1>` +
        `<p><strong>Tracking ID:</strong> ${trackingId}</p>` +
        `<p><strong>Received:</strong> ${acceptedAt}</p>` +
        `<p><strong>Follow up at:</strong> ${supportUrl}</p>` +
        `<p style="font-size:12px;color:#5A6B82;margin-top:24px">Keep this reference. Replies to the confirmation email are not monitored.</p>` +
        `</body></html>`
    );
    win.document.close();
    win.focus();
    win.print();
  };

  const resetForm = () => {
    setForm({
      fullName: "",
      email: "",
      businessName: "",
      topic: "BECOMING_A_FRANCHISE_PARTNER",
      subject: "",
      message: "",
      existingTrackingId: "",
    });
    setFile(null);
    setConsent(false);
    setErrors({});
    setServerError("");
    setCopyStatus("");
    setSubmitted(false);
    setTrackingId("");
  };

  const fileSizeMB = file ? (file.size / (1024 * 1024)).toFixed(1) : null;

  // Ordered error list for the summary (FR-687).
  const errorEntries = Object.entries(errors).filter(([, msg]) => msg);

  // ─── Success State ────────────────────────────────────────────────────────
  if (submitted) {
    return (
      <section
        ref={ref}
        id="support"
        className="relative w-full py-[84px] px-4 sm:px-6"
        style={{ backgroundColor: TOKENS.sectionBg }}
      >
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close support"
            className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border transition hover:bg-black/5 sm:right-6"
            style={{ borderColor: TOKENS.border, color: TOKENS.muted }}
          >
            <X className="h-5 w-5" />
          </button>
        )}
        <div className="mx-auto grid max-w-[1120px] grid-cols-1 gap-14 lg:grid-cols-[45%_55%]">
          <div>
            <p className="text-xs font-bold uppercase tracking-[2.2px]" style={{ color: TOKENS.brandBlue }}>Support</p>
            <h2 className="mt-3 text-[32px] font-extrabold leading-tight" style={{ color: TOKENS.ink }}>
              Need a hand before you join?
            </h2>
            <p className="mt-3 max-w-[420px] text-[15px] leading-relaxed" style={{ color: TOKENS.muted }}>
              Not registered yet? No problem. Send us a support request straight from this page and our team will get back to you by email — no account, no email app needed.
            </p>
          </div>

          <div className="rounded-2xl border px-9 py-10 text-center shadow-sm" style={{ borderColor: TOKENS.border, backgroundColor: TOKENS.cardBg }} role="status" aria-live="polite">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full" style={{ backgroundColor: TOKENS.successBg }}>
              <Check className="h-7 w-7" style={{ color: TOKENS.successGreen }} strokeWidth={3} />
            </div>
            <h3 className="mt-5 text-xl font-bold" style={{ color: TOKENS.ink }}>Your request has been received</h3>
            <p className="mx-auto mt-3 max-w-[440px] text-sm leading-6" style={{ color: TOKENS.muted }}>
              A confirmation will be attempted to{" "}
              <strong style={{ color: TOKENS.ink }}>{form.email}</strong> from{" "}
              <strong style={{ color: TOKENS.ink }}>no-reply@easyfindtech.co.za</strong>. Delivery may fail — keep your tracking ID either way.
            </p>
            {trackingId && (
              <>
                <div className="mx-auto mt-6 inline-block rounded-lg border px-5 py-2.5" style={{ borderColor: TOKENS.border, backgroundColor: "#F0F7FF" }}>
                  {/* Selectable text so the ID can be copied manually if the
                      clipboard API is unavailable (FR-742 / MSG-LP-013). */}
                  <span className="select-all text-[15px] font-bold" style={{ color: TOKENS.navy }}>Tracking ID: {trackingId}</span>
                </div>

                {/* FR-742: Copy tracking ID and Print receipt controls. */}
                <div className="mt-4 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleCopyTrackingId}
                    className="inline-flex items-center gap-2 rounded-[9px] border px-4 py-2 text-sm font-semibold transition hover:bg-black/5"
                    style={{ borderColor: TOKENS.border, color: TOKENS.ink }}
                  >
                    <Copy className="h-4 w-4" style={{ color: TOKENS.brandBlue }} />
                    Copy tracking ID
                  </button>
                  <button
                    type="button"
                    onClick={handlePrintReceipt}
                    className="inline-flex items-center gap-2 rounded-[9px] border px-4 py-2 text-sm font-semibold transition hover:bg-black/5"
                    style={{ borderColor: TOKENS.border, color: TOKENS.ink }}
                  >
                    <Printer className="h-4 w-4" style={{ color: TOKENS.brandBlue }} />
                    Print receipt
                  </button>
                </div>

                {/* Announced copy/print status (MSG-LP-012 / MSG-LP-013). */}
                <p className="mt-2 text-[12px]" style={{ color: TOKENS.muted }} role="status" aria-live="polite">
                  {copyStatus}
                </p>
              </>
            )}
            <p className="mx-auto mt-4 max-w-[400px] text-[13px] leading-5" style={{ color: TOKENS.muted }}>
              Keep this reference. Replies to the confirmation email are not monitored — to follow up, return to this page and enter it in Existing tracking ID.
            </p>
            <button
              type="button"
              onClick={resetForm}
              className="mt-5 text-sm font-semibold hover:underline"
              style={{ color: TOKENS.brandBlue }}
            >
              Submit another request
            </button>
          </div>
        </div>
      </section>
    );
  }

  // ─── Form State ───────────────────────────────────────────────────────────
  return (
    <section
      ref={ref}
      id="support"
      className="relative w-full py-[84px] px-4 sm:px-6"
      style={{ backgroundColor: TOKENS.sectionBg }}
    >
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close support"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border transition hover:bg-black/5 sm:right-6"
          style={{ borderColor: TOKENS.border, color: TOKENS.muted }}
        >
          <X className="h-5 w-5" />
        </button>
      )}
      <div className="mx-auto grid max-w-[1120px] grid-cols-1 gap-14 lg:grid-cols-[45%_55%]">
        <div>
          <p className="text-xs font-bold uppercase tracking-[2.2px]" style={{ color: TOKENS.brandBlue }}>Support</p>
          <h2 className="mt-3 text-[32px] font-extrabold leading-tight" style={{ color: TOKENS.ink }}>
            Need a hand before you join?
          </h2>
          <p className="mt-3 max-w-[420px] text-[15px] leading-relaxed" style={{ color: TOKENS.muted }}>
            Not registered yet? No problem. Send us a support request straight from this page and our team will get back to you by email — no account, no email app needed.
          </p>
          <p className="mt-4 max-w-[420px] text-[13px] leading-relaxed" style={{ color: TOKENS.muted }}>
            Already have a reference from an earlier enquiry? Add it under Existing tracking ID below so we can follow up. A confirmation email is sent separately from our ticketing system, and delivery can occasionally fail.
          </p>
        </div>

        <div className="rounded-2xl border px-9 py-9 shadow-sm" style={{ borderColor: TOKENS.border, backgroundColor: TOKENS.cardBg }}>
          <h3 className="text-[19px] font-semibold" style={{ color: TOKENS.ink }}>Submit a support request</h3>
          <p className="mt-1 text-[13.5px] leading-5" style={{ color: TOKENS.muted }}>
            Tell us what you need — your request is sent directly to our support team and you'll get a tracking ID.
          </p>

          {/* FR-687: announced error summary with field links. */}
          {errorEntries.length > 0 && (
            <div
              ref={errorSummaryRef}
              tabIndex={-1}
              role="alert"
              aria-live="assertive"
              className="mt-4 rounded-lg px-4 py-3 text-sm"
              style={{ backgroundColor: TOKENS.errorBg, color: TOKENS.errorRed }}
            >
              <p className="font-semibold">Please fix the following:</p>
              <ul className="mt-1 list-disc pl-5">
                {errorEntries.map(([field, msg]) => (
                  <li key={field}>
                    <a href={`#support-${field}`} className="underline">{msg}</a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {serverError && (
            <div className="mt-4 rounded-lg px-4 py-3 text-sm font-medium" style={{ backgroundColor: TOKENS.errorBg, color: TOKENS.errorRed }} role="alert">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FieldInput id="support-fullName" label="Full name" name="fullName" value={form.fullName} onChange={handleChange} placeholder="e.g. Jane Doe" error={errors.fullName} required maxLength={LIMITS.fullName} />
              <div>
                <FieldInput id="support-email" label="Email address" name="email" type="email" value={form.email} onChange={handleChange} placeholder="you@example.com" error={errors.email} required maxLength={LIMITS.email} />
                <p className="mt-0.5 text-[11px]" style={{ color: TOKENS.muted }}>This is where our reply will be sent.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FieldInput id="support-businessName" label="Restaurant / business name" name="businessName" value={form.businessName} onChange={handleChange} placeholder="Optional" error={errors.businessName} maxLength={LIMITS.businessName} />
              <div>
                <label htmlFor="support-topic" className="mb-1 block text-[13px] font-semibold" style={{ color: TOKENS.ink }}>Topic <span className="text-red-500">*</span></label>
                <select
                  id="support-topic"
                  name="topic"
                  value={form.topic}
                  onChange={handleChange}
                  aria-invalid={!!errors.topic}
                  className="h-[42px] w-full rounded-[9px] border px-3.5 text-sm outline-none transition focus:ring-[3px]"
                  style={{ borderColor: TOKENS.border, backgroundColor: TOKENS.surface, color: TOKENS.ink, "--tw-ring-color": `${TOKENS.brandBlue}1F` }}
                >
                  {TOPICS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
                {errors.topic && <p className="mt-1 text-xs font-semibold" style={{ color: TOKENS.errorRed }}>{errors.topic}</p>}
              </div>
            </div>

            <FieldInput id="support-subject" label="Subject" name="subject" value={form.subject} onChange={handleChange} placeholder="e.g. Franchise pricing question" error={errors.subject} required maxLength={LIMITS.subject} />

            <div>
              <label htmlFor="support-message" className="mb-1 block text-[13px] font-semibold" style={{ color: TOKENS.ink }}>
                Your message <span className="text-red-500">*</span>
              </label>
              <textarea
                id="support-message"
                name="message"
                value={form.message}
                onChange={handleChange}
                rows={4}
                maxLength={LIMITS.message}
                placeholder="How can we help?"
                aria-required="true"
                aria-invalid={!!errors.message}
                className="w-full resize-y rounded-[9px] border px-3.5 py-3 text-sm leading-6 outline-none transition focus:ring-[3px]"
                style={{
                  borderColor: errors.message ? TOKENS.errorRed : TOKENS.border,
                  backgroundColor: errors.message ? TOKENS.errorBg : TOKENS.surface,
                  color: TOKENS.ink,
                }}
              />
              {errors.message && <p className="mt-1 text-xs font-semibold" style={{ color: TOKENS.errorRed }}>{errors.message}</p>}
            </div>

            {/* FR-677 / FR-738: optional Existing tracking ID. */}
            <FieldInput
              id="support-existingTrackingId"
              label="Existing tracking ID"
              name="existingTrackingId"
              value={form.existingTrackingId}
              onChange={handleChange}
              placeholder="Optional — e.g. EZ-ABC234"
              error={errors.existingTrackingId}
            />

            {/* FR-754: safe-information warning above the message/upload controls. */}
            <div className="rounded-lg px-4 py-3 text-[12.5px] leading-5" style={{ backgroundColor: TOKENS.warnBg, color: TOKENS.warnInk }} role="note">
              Do not send passwords, payment-card details or identity documents in this form or attachment.
            </div>

            {/* FR-682: one optional file, approved types, max 10 MB. */}
            <div>
              <input ref={fileInputRef} type="file" className="hidden" accept=".pdf,image/jpeg,image/png" onChange={handleFileChange} />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-[9px] border border-dashed px-4 py-2.5 text-sm font-semibold transition hover:border-solid"
                style={{ borderColor: TOKENS.border, color: TOKENS.muted }}
              >
                <Paperclip className="h-4 w-4" style={{ color: TOKENS.brandBlue }} />
                Attach a file (optional)
              </button>
              <p className="mt-1 text-[11px]" style={{ color: TOKENS.muted }}>
                One PDF, JPEG or PNG · max 10 MB
              </p>
              {file && (
                <p className="mt-2 text-[12px]" style={{ color: TOKENS.ink }}>
                  <Paperclip className="mr-1 inline h-3 w-3" />{file.name} ({fileSizeMB} MB)
                  <button type="button" onClick={() => setFile(null)} className="ml-2 text-xs text-red-500 hover:underline">Remove</button>
                </p>
              )}
              {errors.file && <p className="mt-1 text-xs font-semibold" style={{ color: TOKENS.errorRed }}>{errors.file}</p>}
            </div>

            {/* FR-684 / FR-685: explicit consent with versioned wording and a
                POPIA link that opens in a new tab with opener protection. */}
            <div id="support-consent">
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  ref={consentRef}
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => { setConsent(e.target.checked); if (errors.consent) setErrors((prev) => ({ ...prev, consent: "" })); }}
                  aria-invalid={!!errors.consent}
                  className="mt-0.5 h-4 w-4 rounded border-gray-300"
                  style={{ accentColor: TOKENS.brandBlue }}
                />
                <span className="text-[12.5px] leading-5" style={{ color: TOKENS.muted }}>
                  I agree to EasyEats processing my details to respond to this enquiry, in line with the{" "}
                  <a href={POPIA_NOTICE_URL} target="_blank" rel="noopener noreferrer" className="font-medium underline" style={{ color: TOKENS.brandBlue }}>POPIA compliance</a> notice.
                </span>
              </label>
              {errors.consent && <p className="mt-1 text-xs font-semibold" style={{ color: TOKENS.errorRed }}>{errors.consent}</p>}
            </div>

            {/* FR-687: submit stays enabled with invalid inputs (only disabled
                while processing). */}
            <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
              <button
                type="submit"
                disabled={submitting}
                className="rounded-[9px] px-[34px] py-3 text-[15px] font-bold text-white transition disabled:opacity-60"
                style={{ backgroundColor: TOKENS.brandBlue }}
                onMouseEnter={(e) => { if (!submitting) e.currentTarget.style.backgroundColor = TOKENS.brandBlueHover; }}
                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = TOKENS.brandBlue; }}
              >
                {submitting ? "Sending..." : "Send support request"}
              </button>
              <p className="text-[12px] leading-4" style={{ color: TOKENS.muted }}>
                Confirmation is sent independently of our ticketing system, and delivery can fail.
              </p>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
});

function FieldInput({ id, label, name, type = "text", value, onChange, placeholder, error, required, maxLength }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-[13px] font-semibold" style={{ color: TOKENS.ink }}>
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <input
        id={id}
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        maxLength={maxLength}
        className="h-[42px] w-full rounded-[9px] border px-3.5 text-sm outline-none transition focus:ring-[3px]"
        style={{
          borderColor: error ? TOKENS.errorRed : TOKENS.border,
          backgroundColor: error ? TOKENS.errorBg : TOKENS.surface,
          color: TOKENS.ink,
        }}
        aria-required={required}
        aria-invalid={!!error}
      />
      {error && <p className="mt-1 text-xs font-semibold" style={{ color: TOKENS.errorRed }}>{error}</p>}
    </div>
  );
}

SupportFormSection.displayName = "SupportFormSection";
export default SupportFormSection;
