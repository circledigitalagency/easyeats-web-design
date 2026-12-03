import React, { useState, useRef, useEffect } from "react";
import { ShieldCheck, Mail, Phone, X, RefreshCw } from "lucide-react";
import api from "../../lib/api";

const OTP_LENGTH = 6;
const OTP_EXPIRY_SECONDS = 180; // 3-minute resend cooldown
const MAX_RESEND_ATTEMPTS = 3; // 3 resends max per session

/**
 * OTP Verification Modal — shown after Step 1 validation passes.
 * User must verify both email and phone before proceeding to Step 2.
 *
 * Props:
 *  - open: boolean — whether the modal is visible
 *  - email: string — the owner's email address to verify
 *  - phone: string — the owner's phone number to verify
 *  - onVerified: () => void — called when both OTPs are verified
 *  - onBack: () => void — called when user clicks "Back to Edit Details"
 *  - onClose: () => void — called to dismiss the modal
 */
const OtpVerificationModal = ({ open, email, phone, onVerified, onBack, onClose }) => {
  const [emailOtp, setEmailOtp] = useState(["", "", "", "", "", ""]);
  const [emailVerified, setEmailVerified] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [emailTimer, setEmailTimer] = useState(OTP_EXPIRY_SECONDS);
  const [emailResendCount, setEmailResendCount] = useState(0);
  const [emailSending, setEmailSending] = useState(false);

  const [phoneOtp, setPhoneOtp] = useState(["", "", "", "", "", ""]);
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [phoneError, setPhoneError] = useState("");
  const [phoneTimer, setPhoneTimer] = useState(0); // starts at 0, only counts after user sends
  const [phoneResendCount, setPhoneResendCount] = useState(0);
  const [phoneSending, setPhoneSending] = useState(false);
  const [phoneMethod, setPhoneMethod] = useState(""); // empty until user picks
  const [phoneCodeSent, setPhoneCodeSent] = useState(false); // tracks if code has been sent

  const [verifying, setVerifying] = useState(false);
  const [generalError, setGeneralError] = useState("");

  const emailInputRefs = useRef([]);
  const phoneInputRefs = useRef([]);

  // When the user chose SMS, verification requires ONLY the SMS phone OTP (email is skipped).
  const smsOnly = phoneCodeSent && phoneMethod === "sms";

  useEffect(() => {
    if (open) {
      resetState();
      sendEmailOtp();
      // Phone OTP is NOT sent automatically — user must choose WhatsApp or SMS first
    }
  }, [open]);

  useEffect(() => {
    if (!open || emailVerified || emailTimer <= 0) return;
    const interval = setInterval(() => {
      setEmailTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [open, emailVerified, emailTimer]);

  // Clear error when timer expires (resend becomes available)
  useEffect(() => {
    if (emailTimer === 0) {
      setEmailError("");
      // Only clear generalError if resend limit hasn't been reached
      if (emailResendCount < MAX_RESEND_ATTEMPTS) {
        setGeneralError("");
      }
    }
  }, [emailTimer]);

  useEffect(() => {
    if (!open || phoneVerified || phoneTimer <= 0) return;
    const interval = setInterval(() => {
      setPhoneTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [open, phoneVerified, phoneTimer]);

  // Clear error when phone timer expires
  useEffect(() => {
    if (phoneTimer === 0) {
      setPhoneError("");
      if (phoneResendCount < MAX_RESEND_ATTEMPTS) {
        setGeneralError("");
      }
    }
  }, [phoneTimer]);

  const resetState = () => {
    setEmailOtp(["", "", "", "", "", ""]);
    setPhoneOtp(["", "", "", "", "", ""]);
    setEmailVerified(false);
    setPhoneVerified(false);
    setEmailError("");
    setPhoneError("");
    setEmailTimer(0); // Timer starts at 0, only set after OTP send succeeds
    setPhoneTimer(0);
    setEmailResendCount(0);
    setPhoneResendCount(0);
    setGeneralError("");
    setPhoneMethod("");
    setPhoneCodeSent(false);
  };

  const sendEmailOtp = async () => {
    setEmailSending(true);
    setEmailError("");
    try {
      await api.post("/api/otp/send-email", { email });
      setEmailTimer(OTP_EXPIRY_SECONDS);
    } catch (err) {
      setEmailError(err?.response?.data?.message || "Failed to send email OTP");
    } finally {
      setEmailSending(false);
    }
  };

  const sendPhoneOtp = async (method) => {
    setPhoneSending(true);
    setPhoneError("");
    try {
      await api.post("/api/otp/send-phone", { phoneNumber: phone, method });
      setPhoneTimer(OTP_EXPIRY_SECONDS);
      setPhoneCodeSent(true);
      setPhoneMethod(method);
    } catch (err) {
      setPhoneError(err?.response?.data?.message || "Failed to send phone OTP");
    } finally {
      setPhoneSending(false);
    }
  };

  const handleVerify = async () => {
    setGeneralError("");
    setEmailError("");
    setPhoneError("");

    const emailCode = emailOtp.join("");
    const phoneCode = phoneOtp.join("");

    // When the user chose SMS, only the SMS phone OTP is required — email is skipped.
    if (smsOnly) {
      if (phoneCode.length < OTP_LENGTH) {
        setPhoneError("Please enter the full 6-digit code");
        return;
      }
    } else {
      if (emailCode.length < OTP_LENGTH) {
        setEmailError("Please enter the full 6-digit code");
        return;
      }

      // Phone is optional — only validate if user initiated phone verification
      if (phoneCodeSent && phoneCode.length < OTP_LENGTH) {
        setPhoneError("Please enter the full 6-digit code");
        return;
      }
    }

    setVerifying(true);
    try {
      const payload = smsOnly ? {} : { email, emailCode };
      // Include phone data if user sent a phone code (always true when SMS-only).
      if (phoneCodeSent && phoneCode.length === OTP_LENGTH) {
        payload.phoneNumber = phone;
        payload.phoneCode = phoneCode;
      }

      const response = await api.post("/api/otp/verify", payload);

      if (response.data?.verified) {
        if (!smsOnly) setEmailVerified(true);
        if (phoneCodeSent) setPhoneVerified(true);
        setTimeout(() => onVerified(), 500);
      } else {
        setGeneralError("Verification failed. Please check your codes and try again.");
      }
    } catch (err) {
      const msg = err?.response?.data?.message || "Verification failed";
      if (msg.toLowerCase().includes("email")) {
        setEmailError(msg);
      } else if (msg.toLowerCase().includes("phone")) {
        setPhoneError(msg);
      } else {
        setGeneralError(msg);
      }
    } finally {
      setVerifying(false);
    }
  };

  const handleOtpChange = (index, value, otpState, setOtpState, inputRefs) => {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otpState];
    newOtp[index] = value.slice(-1);
    setOtpState(newOtp);
    if (value && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (e, index, otpState, inputRefs) => {
    if (e.key === "Backspace" && !otpState[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e, setOtpState, inputRefs) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH);
    if (pasted.length > 0) {
      const newOtp = ["", "", "", "", "", ""];
      for (let i = 0; i < pasted.length; i++) newOtp[i] = pasted[i];
      setOtpState(newOtp);
      inputRefs.current[Math.min(pasted.length, OTP_LENGTH - 1)]?.focus();
    }
  };

  const handleResendEmail = () => {
    if (emailResendCount >= MAX_RESEND_ATTEMPTS) {
      // 4th attempt — blocked, show message, hide timer
      setEmailError("");
      setGeneralError("You can request another OTP after the 24-hour window has passed.");
      setEmailTimer(0); // Hide the timer
      return;
    }
    const newCount = emailResendCount + 1;
    setEmailResendCount(newCount);
    setEmailOtp(["", "", "", "", "", ""]);
    setEmailError("");
    setGeneralError("");
    sendEmailOtp();
  };

  // Return to the WhatsApp/SMS method chooser (and re-show email verification). Lets a user
  // who picked SMS switch back to WhatsApp + Email without closing the modal.
  const handleChangePhoneMethod = () => {
    setPhoneOtp(["", "", "", "", "", ""]);
    setPhoneCodeSent(false);
    setPhoneMethod("");
    setPhoneVerified(false);
    setPhoneError("");
    setPhoneTimer(0);
    setGeneralError("");
  };

  const handleResendPhone = () => {
    if (phoneResendCount >= MAX_RESEND_ATTEMPTS) {
      setPhoneError("");
      setGeneralError("You can request another OTP after the 24-hour window has passed.");
      setPhoneTimer(0);
      return;
    }
    const newCount = phoneResendCount + 1;
    setPhoneResendCount(newCount);
    setPhoneOtp(["", "", "", "", "", ""]);
    setPhoneError("");
    setGeneralError("");
    sendPhoneOtp(phoneMethod);
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  // Email OTP is required (unless SMS-only). Phone OTP is required when a phone code was sent.
  const canVerify =
    (smsOnly || emailOtp.join("").length === OTP_LENGTH) &&
    (!phoneCodeSent || phoneOtp.join("").length === OTP_LENGTH) &&
    !verifying;

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 px-3 py-4">
      <div
        className="relative w-full max-w-[460px] rounded-[24px] bg-white px-6 py-8 shadow-2xl sm:px-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 text-[#94a3b8] hover:text-[#64748b]"
          aria-label="Close verification"
        >
          <X size={20} />
        </button>

        {/* Header */}
        <div className="flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#dce8f7]">
            <ShieldCheck size={28} className="text-[#3b82f6]" />
          </div>
          <h3 className="mt-4 text-[22px] font-bold text-[#0f172a]">Verify Your Contact Details</h3>
          <p className="mt-2 text-sm text-[#64748b]">
            We&apos;ve sent verification codes to the contact details you provided.
          </p>
        </div>

        {/* Contact info */}
        <div className="mt-5 rounded-xl bg-[#f8fafc] px-4 py-3">
          <div className="flex items-center gap-3 text-sm text-[#334155]">
            <Mail size={16} className="text-[#64748b]" />
            <span>{email}</span>
          </div>
          <div className="mt-2 flex items-center gap-3 text-sm text-[#334155]">
            <Phone size={16} className="text-[#64748b]" />
            <span>{phone}</span>
          </div>
        </div>

        {generalError && (
          <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-center text-sm text-red-600">
            {generalError}
          </p>
        )}

        {/* Email OTP — hidden when the user chose SMS (SMS requires only the phone OTP) */}
        {!smsOnly && (
        <div className="mt-6">
          <label className="mb-2 block text-sm font-medium text-[#334155]">Email verification</label>
          <div className="flex items-center justify-center gap-2">
            {emailOtp.map((digit, i) => (
              <input
                key={`email-otp-${i}`}
                ref={(el) => (emailInputRefs.current[i] = el)}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleOtpChange(i, e.target.value, emailOtp, setEmailOtp, emailInputRefs)}
                onKeyDown={(e) => handleOtpKeyDown(e, i, emailOtp, emailInputRefs)}
                onPaste={(e) => handleOtpPaste(e, setEmailOtp, emailInputRefs)}
                disabled={emailVerified}
                className={`h-12 w-12 rounded-xl border text-center text-lg font-semibold outline-none transition ${
                  emailVerified
                    ? "border-green-400 bg-green-50 text-green-700"
                    : emailError
                    ? "border-red-300 focus:border-red-500"
                    : "border-[#cbd5e1] focus:border-[#3b82f6]"
                }`}
              />
            ))}
          </div>
          {emailError && <p className="mt-1 text-center text-xs text-red-600">{emailError}</p>}
          <div className="mt-2 flex items-center justify-center gap-2 text-xs text-[#64748b]">
            {emailTimer > 0 && !emailVerified && <span>Resend available in {formatTime(emailTimer)}</span>}
            {emailTimer === 0 && !emailVerified && (
              <button
                type="button"
                onClick={handleResendEmail}
                disabled={emailSending}
                className="flex items-center gap-1 text-[#3b82f6] hover:underline disabled:text-[#94a3b8]"
              >
                <RefreshCw size={12} /> Resend Code
              </button>
            )}
            {emailVerified && <span className="font-medium text-green-600">✓ Verified</span>}
          </div>
        </div>
        )}

        {/* Phone OTP */}
        <div className="mt-5">
          <label className="mb-2 block text-sm font-medium text-[#334155]">Phone verification</label>

          {!phoneCodeSent ? (
            /* Method selection — shown before sending */
            <div className="flex flex-col items-center gap-3">
              <p className="text-xs text-[#64748b]">Choose how to receive your phone code:</p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => sendPhoneOtp("whatsapp")}
                  disabled={phoneSending}
                  className="rounded-xl border border-[#3b82f6] px-5 py-2.5 text-sm font-medium text-[#3b82f6] transition hover:bg-[#eff6ff] disabled:opacity-50"
                >
                  {phoneSending && phoneMethod === "whatsapp" ? "Sending..." : "WhatsApp"}
                </button>
                <button
                  type="button"
                  onClick={() => sendPhoneOtp("sms")}
                  disabled={phoneSending}
                  className="rounded-xl border border-[#3b82f6] px-5 py-2.5 text-sm font-medium text-[#3b82f6] transition hover:bg-[#eff6ff] disabled:opacity-50"
                >
                  {phoneSending && phoneMethod === "sms" ? "Sending..." : "SMS"}
                </button>
              </div>
              {phoneError && <p className="mt-1 text-center text-xs text-red-600">{phoneError}</p>}
            </div>
          ) : (
            /* OTP input — shown after code is sent */
            <>
              <p className="mb-2 text-center text-xs text-[#64748b]">
                Code sent via {phoneMethod === "whatsapp" ? "WhatsApp" : "SMS"}
              </p>
              <div className="flex items-center justify-center gap-2">
                {phoneOtp.map((digit, i) => (
                  <input
                    key={`phone-otp-${i}`}
                    ref={(el) => (phoneInputRefs.current[i] = el)}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpChange(i, e.target.value, phoneOtp, setPhoneOtp, phoneInputRefs)}
                    onKeyDown={(e) => handleOtpKeyDown(e, i, phoneOtp, phoneInputRefs)}
                    onPaste={(e) => handleOtpPaste(e, setPhoneOtp, phoneInputRefs)}
                    disabled={phoneVerified}
                    className={`h-12 w-12 rounded-xl border text-center text-lg font-semibold outline-none transition ${
                      phoneVerified
                        ? "border-green-400 bg-green-50 text-green-700"
                        : phoneError
                        ? "border-red-300 focus:border-red-500"
                        : "border-[#cbd5e1] focus:border-[#3b82f6]"
                    }`}
                  />
                ))}
              </div>
              {phoneError && <p className="mt-1 text-center text-xs text-red-600">{phoneError}</p>}
              <div className="mt-2 flex items-center justify-center gap-2 text-xs text-[#64748b]">
                {phoneTimer > 0 && !phoneVerified && <span>Resend available in {formatTime(phoneTimer)}</span>}
                {phoneTimer === 0 && !phoneVerified && (
                  <button
                    type="button"
                    onClick={handleResendPhone}
                    disabled={phoneSending}
                    className="flex items-center gap-1 text-[#3b82f6] hover:underline disabled:text-[#94a3b8]"
                  >
                    <RefreshCw size={12} /> Resend Code
                  </button>
                )}
                {phoneVerified && <span className="font-medium text-green-600">✓ Verified</span>}
              </div>
              {!phoneVerified && (
                <div className="mt-2 text-center">
                  <button
                    type="button"
                    onClick={handleChangePhoneMethod}
                    className="text-xs font-medium text-[#3b82f6] hover:underline"
                  >
                    &#8592; Use WhatsApp or Email instead
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Actions */}
        <div className="mt-6 space-y-3">
          <button
            type="button"
            onClick={handleVerify}
            disabled={!canVerify}
            className="w-full rounded-xl bg-[#3b82f6] py-3 text-sm font-semibold text-white transition hover:bg-[#2563eb] disabled:cursor-not-allowed disabled:bg-[#cbd5e1] disabled:text-[#64748b]"
          >
            {verifying ? "Verifying..." : "Verify & Continue"}
          </button>
          <button
            type="button"
            onClick={onBack}
            className="w-full text-center text-sm font-medium text-[#3b82f6] hover:underline"
          >
            &#8592; Back to Edit Details
          </button>
        </div>

        <div className="mt-4 text-center">
          <p className="text-xs text-[#94a3b8]">Didn&apos;t receive the code? Check spam or try resending.</p>
        </div>
      </div>
    </div>
  );
};

export default OtpVerificationModal;
