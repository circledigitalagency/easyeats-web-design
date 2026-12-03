import { useEffect, useRef, useState } from "react";
import { AlertCircle, ArrowLeft, Check, CheckCircle2, Clock3, Eye, EyeOff, Mail, Plus, ShieldCheck, Smartphone, X } from "lucide-react";
import api from "../lib/api";

// Matches the EasyEats two-column recovery mockups. API contracts are retained.
// Email recovery sends a 6-digit OTP CODE to the registered email (mirroring SMS),
// not a password-reset link.
const PASSWORD_RULES = [
  { label: "At least 8 characters", test: (value) => value.length >= 8 },
  { label: "Include uppercase and lowercase letters", test: (value) => /[A-Z]/.test(value) && /[a-z]/.test(value) },
  { label: "Include a number", test: (value) => /\d/.test(value) },
];
const formatTime = (seconds) => `${Math.floor(seconds / 60).toString().padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;

function BrandPanel() {
  return (
    <aside className="relative hidden overflow-hidden bg-gradient-to-br from-[#2475ff] via-[#0757ed] to-[#003dbb] px-10 py-12 text-white md:flex md:flex-col md:justify-center">
      <div className="pointer-events-none absolute -right-28 -top-24 h-72 w-72 rotate-45 bg-white/5" />
      <div className="pointer-events-none absolute -bottom-36 -left-24 h-72 w-72 rotate-45 bg-white/10" />
      <div className="relative">
        <div className="mb-8 flex h-20 w-20 items-center justify-center rounded-2xl bg-white/10">
          <span className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-white"><Plus size={32} strokeWidth={1.5} /></span>
        </div>
        <h3 className="text-2xl font-bold leading-tight">Manage your restaurant<br />with EasyEats</h3>
        <p className="mt-3 text-sm">Track orders. Grow faster.</p>
        <div className="mt-9 space-y-3 text-sm">
          {["Real-time order tracking", "Menu & pricing control", "Franchise analytics"].map((text) => (
            <div className="flex items-center gap-3" key={text}><CheckCircle2 size={17} className="text-amber-300" />{text}</div>
          ))}
        </div>
      </div>
    </aside>
  );
}

const inputClass = "mt-2 h-12 w-full rounded-xl border border-[#cbd7e8] bg-white px-4 text-sm text-[#173052] outline-none focus:border-[#0757ed] focus:ring-2 focus:ring-blue-100";
const primaryClass = "mt-6 flex h-12 w-full items-center justify-center rounded-xl bg-[#0757ed] px-5 text-sm font-semibold text-white hover:bg-[#0044c7] disabled:cursor-not-allowed disabled:bg-[#9db2ca]";
function ErrorMessage({ message }) {
  if (!message) return null;
  return <p role="alert" className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-3 text-sm text-red-700"><AlertCircle size={17} className="mt-0.5 shrink-0" />{message}</p>;
}
function IconCircle({ children, success = false }) {
  return <div className={`mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full ${success ? "bg-green-50 text-green-600" : "bg-blue-50 text-[#0757ed]"}`}>{children}</div>;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AccountRecoveryModal({ open, onClose, onVerified, initialIdentifier = "", inlineEmailChange = false }) {
  const initialStep = onVerified ? "phone" : "method";
  const [step, setStep] = useState(initialStep);
  const [method, setMethod] = useState("sms");
  const [identifier, setIdentifier] = useState(initialIdentifier);
  const [phoneDigits, setPhoneDigits] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [recoverySessionToken, setRecoverySessionToken] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(180);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [confirmEmail, setConfirmEmail] = useState("");
  const [emailToken, setEmailToken] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const dialogRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setStep(initialStep); setMethod("sms"); setIdentifier(initialIdentifier);
    setPhoneDigits(""); setVerificationCode(""); setRecoverySessionToken(""); setSecondsLeft(180);
    setResendCooldown(0); setNewPassword(""); setConfirmPassword("");
    setNewEmail(""); setConfirmEmail(""); setEmailToken("");
    setShowPassword(false); setShowConfirmPassword(false); setError(""); setLoading(false);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();
    return () => { document.body.style.overflow = previousOverflow; };
  }, [open, initialIdentifier, initialStep]);

  useEffect(() => {
    if (!open || !["sent", "otp", "emailSent", "emailOtp"].includes(step)) return;
    const timer = window.setInterval(() => setSecondsLeft((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [open, step]);
  useEffect(() => {
    if (!open || resendCooldown === 0) return;
    const timer = window.setInterval(() => setResendCooldown((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [open, resendCooldown > 0]);
  useEffect(() => {
    if (!open) return;
    const onKey = (event) => { if (event.key === "Escape" && !loading) onClose?.(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, loading, onClose]);

  if (!open) return null;
  const phoneNumber = `+27${phoneDigits}`;
  const validPhone = /^[6-8][0-9]{8}$/.test(phoneDigits);
  const validCode = /^\d{6}$/.test(verificationCode);
  const passwordValid = PASSWORD_RULES.every(({ test }) => test(newPassword));
  const passwordsMatch = confirmPassword.length > 0 && newPassword === confirmPassword;
  const emailValid = EMAIL_REGEX.test(newEmail.trim());
  const emailsMatch = confirmEmail.length > 0 && newEmail.trim().toLowerCase() === confirmEmail.trim().toLowerCase();
  const move = (nextStep) => { setError(""); setStep(nextStep); };

  const sendCode = async () => {
    if (!validPhone) { setError("Enter a valid registered cellphone number."); return; }
    setLoading(true); setError("");
    try {
      const response = await api.post("/api/otp/recovery/send-phone", { identifier: identifier.trim(), phoneNumber });
      setSecondsLeft(response?.data?.expiresInSeconds || 180);
      setResendCooldown(60); setVerificationCode(""); move("sent");
    } catch (err) { setError(err?.response?.data?.message || "Unable to send verification code. Please try again later."); }
    finally { setLoading(false); }
  };
  const resendCode = async () => {
    if (loading || resendCooldown > 0) return;
    // sendCode shows the confirmation screen only on success.
    await sendCode();
  };
  const verifyCode = async () => {
    if (!validCode || secondsLeft <= 0) { setError("Enter a valid, unexpired 6-digit verification code."); return; }
    setLoading(true); setError("");
    try {
      const response = await api.post("/api/otp/recovery/verify-phone", { identifier: identifier.trim(), phoneNumber, code: verificationCode });
      // FR-646: capture the temporary recovery-session token to authorize the reset.
      setRecoverySessionToken(response?.data?.recoverySessionToken || "");
      move("verified");
    } catch (err) { setError(err?.response?.data?.message || "Invalid or expired verification code. Please request a new code."); }
    finally { setLoading(false); }
  };
  const resetPassword = async () => {
    if (!passwordValid || !passwordsMatch) { setError("Please meet the password requirements and confirm your password."); return; }
    setLoading(true); setError("");
    try {
      if (method === "email") {
        await api.post("/api/otp/recovery/reset-password-email", { identifier: identifier.trim(), newPassword });
      } else {
        // FR-652: carry the temporary recovery-session token so the backend can
        // confirm the session is still valid (15-min idle / 30-min max).
        await api.post(
          "/api/otp/recovery/reset-password",
          { identifier: identifier.trim(), phoneNumber, newPassword },
          { headers: { Authorization: `Bearer ${recoverySessionToken}` } }
        );
      }
      move("done");
    } catch (err) {
      setError(err?.response?.data?.message || "Unable to reset password. Please try again.");
      // FR-652: an expired/terminated recovery session (401) requires restarting
      // recovery — send the SMS user back to the phone step.
      if (err?.response?.status === 401 && method !== "email") {
        setStep("phone");
      }
    }
    finally { setLoading(false); }
  };
  const requestEmailChangeViaRecovery = async () => {
    if (!emailValid || !emailsMatch) { setError("Enter a valid email address and make sure both entries match."); return; }
    setLoading(true); setError("");
    try {
      // The backend bypasses the current-password gate only when it independently
      // confirms a recently-verified phone recovery OTP exists for the user; it
      // requires an authenticated session and sends a confirmation link to the NEW
      // email, which only activates once the user clicks it.
      await api.post(
        "/api/auth/request-email-change",
        {
          currentPassword: "",
          newEmail: newEmail.trim().toLowerCase(),
          confirmEmail: confirmEmail.trim().toLowerCase(),
          phoneRecoveryVerified: true,
        },
        // Carry the temporary recovery-session token (captured at verify-phone) so the
        // backend can authorize the email change without a logged-in session.
        { headers: { Authorization: `Bearer ${recoverySessionToken}` } }
      );
      // The backend sent a verification token to the NEW address. Collect it so the
      // user can confirm the change in-portal (the change only activates on confirm).
      setEmailToken(""); move("emailChangeToken");
    } catch (err) {
      setError(err?.response?.data?.message || "Unable to request the email change. Please try again.");
      // A 401 means the recovery session / phone verification likely expired —
      // restart the SMS recovery flow (mirrors the resetPassword 401 handling).
      if (err?.response?.status === 401) {
        setStep("phone");
      }
    }
    finally { setLoading(false); }
  };
  const confirmEmailChangeToken = async () => {
    if (!emailToken.trim()) { setError("Enter the verification token sent to your new email address."); return; }
    setLoading(true); setError("");
    try {
      // Activates the new email. The confirm endpoint is public (token is the proof),
      // so no Authorization header is required here.
      await api.post(`/api/auth/confirm-email-change?token=${encodeURIComponent(emailToken.trim())}`);
      move("emailChangeDone");
    } catch (err) {
      setError(err?.response?.data?.message || "Invalid or expired token. Please check the token and try again.");
    }
    finally { setLoading(false); }
  };
  const sendEmailCode = async () => {
    if (!identifier.trim()) { setError("Enter your registered email address or username."); return; }
    setLoading(true); setError("");
    try {
      const response = await api.post("/api/otp/recovery/send-email", { identifier: identifier.trim() });
      setSecondsLeft(response?.data?.expiresInSeconds || 180);
      setResendCooldown(60); setVerificationCode(""); move("emailSent");
    } catch (err) { setError(err?.response?.data?.message || "Unable to send verification code. Please try again later."); }
    finally { setLoading(false); }
  };
  const resendEmailCode = async () => {
    if (loading || resendCooldown > 0) return;
    // sendEmailCode advances the step only on success; resending from an email screen
    // keeps the user where they are because the step is already past "method".
    await sendEmailCode();
  };
  const verifyEmailCode = async () => {
    if (!validCode || secondsLeft <= 0) { setError("Enter a valid, unexpired 6-digit verification code."); return; }
    setLoading(true); setError("");
    try {
      await api.post("/api/otp/recovery/verify-email", { identifier: identifier.trim(), code: verificationCode });
      move("reset");
    } catch (err) { setError(err?.response?.data?.message || "Invalid or expired verification code. Please request a new code."); }
    finally { setLoading(false); }
  };
  const Back = ({ to, children = "Back" }) => <button type="button" onClick={() => move(to)} className="inline-flex items-center gap-1 text-sm font-semibold text-[#0757ed] hover:underline"><ArrowLeft size={15}/>{children}</button>;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/55 px-3 py-5 backdrop-blur-[2px]" onMouseDown={(event) => { if (event.target === event.currentTarget && !loading) onClose?.(); }}>
      <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Recover EasyEats account" className="relative grid max-h-[95vh] w-full max-w-[940px] grid-cols-1 overflow-y-auto rounded-[22px] bg-white shadow-2xl outline-none md:grid-cols-2">
        <button type="button" aria-label="Close recovery" onClick={onClose} disabled={loading} className="absolute right-4 top-4 z-20 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 md:text-white md:hover:bg-white/20"><X size={21}/></button>
        <section className="flex min-h-[510px] flex-col justify-center px-7 py-11 sm:px-11 md:px-12">
          {step === "method" && <>
            <h2 className="text-3xl font-bold text-[#091832]">Recover Account</h2>
            <p className="mt-2 text-sm text-[#61738f]">We'll help you regain access to your account.</p>
            <p className="mt-6 text-sm font-semibold text-[#243955]">Choose a recovery method</p>
            <div className="mt-3 space-y-3">
              {[{ id: "email", name: "Email", text: "Send a verification code to your registered email address", Icon: Mail }, { id: "sms", name: "Cellphone (SMS)", text: "Send a verification code to your registered cellphone number", Icon: Smartphone }].map(({ id, name, text, Icon }) => <button key={id} type="button" onClick={() => setMethod(id)} aria-pressed={method === id} className={`flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left ${method === id ? "border-[#0785cc] bg-blue-50" : "border-[#dbe3ed] bg-white hover:bg-slate-50"}`}><Icon size={23} className="shrink-0 text-[#0757ad]"/><span className="flex-1"><strong className="block text-sm text-[#173052]">{name}</strong><span className="text-xs leading-5 text-[#61738f]">{text}</span></span><span className={`h-4 w-4 rounded-full border-2 ${method === id ? "border-[#0785cc] bg-[#0785cc] ring-2 ring-blue-100" : "border-[#b8c5d6]"}`}/></button>)}
            </div>
            <ErrorMessage message={error}/>
            <button type="button" disabled={loading} onClick={() => move(method === "sms" ? "phone" : "email")} className={primaryClass}>Continue</button>
            <div className="mt-6"><button type="button" onClick={onClose} className="text-sm font-semibold text-[#0757ed] hover:underline">← Back to Sign In</button></div>
          </>}

          {step === "email" && <>
            <h2 className="text-3xl font-bold text-[#091832]">Recover Account</h2>
            <p className="mt-2 text-sm text-[#61738f]">We'll help you regain access to your account.</p>
            <label htmlFor="recovery-email" className="mt-6 block text-sm font-semibold text-[#243955]">Email Address <span className="text-red-500">*</span></label>
            <input id="recovery-email" value={identifier} onChange={(e) => { setIdentifier(e.target.value); setError(""); }} placeholder="Enter your registered email address" className={inputClass} autoComplete="email" />
            <ErrorMessage message={error}/>
            <button type="button" onClick={sendEmailCode} disabled={loading || !identifier.trim()} className={primaryClass}>{loading ? "Sending..." : "Send Code"}</button>
            <div className="mt-6">{onVerified ? <button type="button" onClick={onClose} className="text-sm font-semibold text-[#0757ed] hover:underline">← Cancel recovery</button> : <Back to="method">Choose a different method</Back>}</div>
          </>}

          {step === "phone" && <>
            <h2 className="text-2xl font-bold text-[#091832]">Recover Account via SMS</h2>
            <p className="mt-2 text-sm leading-6 text-[#61738f]">Enter your registered cellphone number and we'll send a verification code.</p>
            <label htmlFor="recovery-phone" className="mt-6 block text-sm font-semibold text-[#243955]">Cellphone Number <span className="text-red-500">*</span></label>
            <div className="mt-2 flex gap-2"><span aria-label="South Africa country code" className="flex h-12 w-24 shrink-0 items-center justify-center rounded-xl border border-[#cbd7e8] text-sm">+27 (ZA)</span><input id="recovery-phone" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="82 555 0100" className="h-12 min-w-0 flex-1 rounded-xl border border-[#cbd7e8] px-4 text-sm outline-none focus:border-[#0757ed] focus:ring-2 focus:ring-blue-100" value={phoneDigits} onChange={(e) => { setPhoneDigits(e.target.value.replace(/\D/g, "").slice(0, 9)); setError(""); }} /></div>
            <p className="mt-2 text-xs text-[#61738f]">Enter 9 digits without the leading 0.</p>
            <ErrorMessage message={error}/>
            <button type="button" onClick={sendCode} disabled={loading || !validPhone} className={primaryClass}>{loading ? "Sending..." : "Send Code"}</button>
            <div className="mt-6">{onVerified ? <button type="button" onClick={onClose} className="text-sm font-semibold text-[#0757ed] hover:underline">← Cancel recovery</button> : <Back to="method">Choose a different method</Back>}</div>
          </>}

          {step === "sent" && <div className="text-center">
            <h2 className="mb-6 text-left text-2xl font-bold text-[#091832]">Check your phone</h2>
            <IconCircle><Smartphone size={37}/></IconCircle>
            <h3 className="text-base font-semibold text-[#091832]">We've sent a verification code to<br/>{phoneNumber}</h3>
            <p className="mt-4 text-sm leading-6 text-[#61738f]">Enter the code to continue.<br/>The code expires in {formatTime(secondsLeft)}.</p>
            <ErrorMessage message={error}/>
            <button type="button" onClick={() => move("otp")} className={primaryClass}>Enter Verification Code</button>
            <div className="mt-6 flex flex-wrap justify-between gap-3"><Back to="phone"/><button type="button" disabled={loading || resendCooldown > 0} onClick={resendCode} className="text-xs text-[#61738f] hover:underline disabled:opacity-60">{resendCooldown ? `Resend Code (${formatTime(resendCooldown)})` : "Resend Code"}</button></div>
          </div>}

          {step === "otp" && <>
            <h2 className="text-2xl font-bold text-[#091832]">Enter Verification Code</h2>
            <p className="mt-2 text-sm leading-6 text-[#61738f]">Please enter the 6-digit code sent to<br/>{phoneNumber}</p>
            <label htmlFor="recovery-otp" className="sr-only">Six digit verification code</label>
            <input id="recovery-otp" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="○ ○ ○ ○ ○ ○" value={verificationCode} onChange={(e) => { setVerificationCode(e.target.value.replace(/\D/g, "").slice(0, 6)); setError(""); }} className="mt-9 h-16 w-full rounded-xl border border-[#cbd7e8] bg-white text-center text-2xl font-semibold tracking-[0.35em] text-[#0757ed] outline-none focus:border-[#0757ed]" />
            <p className="mt-3 flex items-center gap-2 text-xs text-[#61738f]"><Clock3 size={14}/>Code expires in {formatTime(secondsLeft)}</p>
            <ErrorMessage message={error}/>
            <button type="button" disabled={loading || !validCode || secondsLeft === 0} onClick={verifyCode} className={primaryClass}>{loading ? "Verifying..." : "Verify Code"}</button>
            <div className="mt-6 text-center text-xs text-[#61738f]">Didn't receive the code? <button type="button" onClick={resendCode} disabled={loading || resendCooldown > 0} className="font-semibold text-[#0757ed] hover:underline disabled:text-slate-400">{resendCooldown ? `Resend Code (${formatTime(resendCooldown)})` : "Resend Code"}</button></div>
            <div className="mt-6"><Back to="sent"/></div>
          </>}

          {step === "verified" && <div className="text-center"><IconCircle success><ShieldCheck size={42}/></IconCircle><h2 className="text-2xl font-bold text-[#091832]">Identity verified</h2><p className="mt-3 text-sm leading-6 text-[#61738f]">Your registered cellphone number has been verified successfully.</p><button type="button" onClick={() => { if (inlineEmailChange) { move("updateEmail"); } else if (onVerified) { onVerified(); onClose?.(); } else { move("reset"); } }} className={primaryClass}>{(inlineEmailChange || onVerified) ? "Continue to Email Change" : "Continue to Reset Password"}</button></div>}

          {step === "updateEmail" && <>
            <h2 className="text-2xl font-bold text-[#091832]">Update your email address</h2>
            <p className="mt-2 text-sm text-[#61738f]">Enter the new email address you'd like to use for your account.</p>
            <label htmlFor="recovery-new-email" className="mt-6 block text-sm font-semibold text-[#243955]">New Email Address <span className="text-red-500">*</span></label>
            <input id="recovery-new-email" type="email" autoComplete="email" value={newEmail} onChange={(e) => { setNewEmail(e.target.value); setError(""); }} placeholder="Enter your new email address" className={inputClass} />
            <label htmlFor="recovery-confirm-email" className="mt-5 block text-sm font-semibold text-[#243955]">Confirm New Email Address <span className="text-red-500">*</span></label>
            <input id="recovery-confirm-email" type="email" autoComplete="email" value={confirmEmail} onChange={(e) => { setConfirmEmail(e.target.value); setError(""); }} placeholder="Confirm your new email address" className={inputClass} />
            {confirmEmail && !emailsMatch && <ErrorMessage message="Email addresses do not match."/>}
            <ErrorMessage message={error}/>
            <button type="button" disabled={loading || !emailValid || !emailsMatch} onClick={requestEmailChangeViaRecovery} className={primaryClass}>{loading ? "Updating..." : "Update Email"}</button>
            <div className="mt-6"><Back to="verified"/></div>
          </>}

          {step === "emailChangeToken" && <>
            <div className="text-center"><IconCircle><Mail size={37}/></IconCircle></div>
            <h2 className="text-2xl font-bold text-[#091832]">Confirm your new email</h2>
            <p className="mt-2 text-sm leading-6 text-[#61738f]">We've sent a verification token to <span className="font-semibold text-[#173052]">{newEmail.trim().toLowerCase()}</span>. Enter it below to activate your new email address. The token expires in 24 hours.</p>
            <label htmlFor="recovery-email-token" className="mt-6 block text-sm font-semibold text-[#243955]">Verification Token <span className="text-red-500">*</span></label>
            <input id="recovery-email-token" type="text" autoComplete="one-time-code" value={emailToken} onChange={(e) => { setEmailToken(e.target.value); setError(""); }} placeholder="Paste the token from your email" className={inputClass} />
            <ErrorMessage message={error}/>
            <button type="button" disabled={loading || !emailToken.trim()} onClick={confirmEmailChangeToken} className={primaryClass}>{loading ? "Confirming..." : "Confirm Email Change"}</button>
            <div className="mt-6"><Back to="updateEmail">Use a different email</Back></div>
          </>}

          {step === "emailChangeDone" && <div className="text-center"><IconCircle success><Check size={47}/></IconCircle><h2 className="text-2xl font-bold text-[#091832]">Email updated successfully</h2><p className="mt-3 text-sm leading-6 text-[#61738f]">Your email address is now <span className="font-semibold text-[#173052]">{newEmail.trim().toLowerCase()}</span>. Please sign in with your new email.</p><button type="button" onClick={onClose} className={primaryClass}>Go to Sign In</button></div>}

          {step === "reset" && <>
            <h2 className="text-2xl font-bold text-[#091832]">Set a new password</h2><p className="mt-2 text-sm text-[#61738f]">Create a new password for your account.</p>
            <label htmlFor="recovery-new-password" className="mt-6 block text-sm font-semibold text-[#243955]">New Password <span className="text-red-500">*</span></label>
            <div className="relative"><input id="recovery-new-password" type={showPassword ? "text" : "password"} autoComplete="new-password" value={newPassword} onChange={(e) => { setNewPassword(e.target.value); setError(""); }} className={`${inputClass} pr-12`} placeholder="Enter a new password"/><button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-5 text-[#61738f]">{showPassword ? <EyeOff size={18}/> : <Eye size={18}/>}</button></div>
            <ul className="mt-3 space-y-2 rounded-xl bg-slate-50 p-4 text-xs text-[#61738f]">{PASSWORD_RULES.map(({ label, test }) => <li key={label} className="flex items-center gap-2"><Check size={14} className={test(newPassword) ? "text-green-600" : "text-slate-300"}/>{label}</li>)}</ul>
            <label htmlFor="recovery-confirm-password" className="mt-5 block text-sm font-semibold text-[#243955]">Confirm New Password <span className="text-red-500">*</span></label>
            <div className="relative"><input id="recovery-confirm-password" type={showConfirmPassword ? "text" : "password"} autoComplete="new-password" value={confirmPassword} onChange={(e) => { setConfirmPassword(e.target.value); setError(""); }} className={`${inputClass} pr-12`} placeholder="Confirm your new password"/><button type="button" aria-label={showConfirmPassword ? "Hide password" : "Show password"} onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-3 top-5 text-[#61738f]">{showConfirmPassword ? <EyeOff size={18}/> : <Eye size={18}/>}</button></div>
            {confirmPassword && !passwordsMatch && <ErrorMessage message="Passwords do not match."/>}
            <ErrorMessage message={error}/><button type="button" disabled={loading || !passwordValid || !passwordsMatch} onClick={resetPassword} className={primaryClass}>{loading ? "Resetting..." : "Reset Password"}</button>
          </>}

          {step === "done" && <div className="text-center"><IconCircle success><Check size={47}/></IconCircle><h2 className="text-2xl font-bold text-[#091832]">Password reset successfully</h2><p className="mt-3 text-sm leading-6 text-[#61738f]">Your account has been recovered. You can now sign in with your new password.</p><button type="button" onClick={onClose} className={primaryClass}>Go to Sign In</button></div>}

          {step === "emailSent" && <div className="text-center">
            <h2 className="mb-6 text-left text-2xl font-bold text-[#091832]">Check your email</h2>
            <IconCircle><Mail size={37}/></IconCircle>
            <h3 className="text-base font-semibold text-[#091832]">We've sent a verification code to<br/>{identifier.trim()}</h3>
            <p className="mt-4 text-sm leading-6 text-[#61738f]">Enter the code to continue.<br/>The code expires in {formatTime(secondsLeft)}.</p>
            <ErrorMessage message={error}/>
            <button type="button" onClick={() => move("emailOtp")} className={primaryClass}>Enter Verification Code</button>
            <div className="mt-6 flex flex-wrap justify-between gap-3"><Back to="method"/><button type="button" disabled={loading || resendCooldown > 0} onClick={resendEmailCode} className="text-xs text-[#61738f] hover:underline disabled:opacity-60">{resendCooldown ? `Resend Code (${formatTime(resendCooldown)})` : "Resend Code"}</button></div>
          </div>}

          {step === "emailOtp" && <>
            <h2 className="text-2xl font-bold text-[#091832]">Enter Verification Code</h2>
            <p className="mt-2 text-sm leading-6 text-[#61738f]">Please enter the 6-digit code sent to<br/>{identifier.trim()}</p>
            <label htmlFor="recovery-email-otp" className="sr-only">Six digit verification code</label>
            <input id="recovery-email-otp" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="○ ○ ○ ○ ○ ○" value={verificationCode} onChange={(e) => { setVerificationCode(e.target.value.replace(/\D/g, "").slice(0, 6)); setError(""); }} className="mt-9 h-16 w-full rounded-xl border border-[#cbd7e8] bg-white text-center text-2xl font-semibold tracking-[0.35em] text-[#0757ed] outline-none focus:border-[#0757ed]" />
            <p className="mt-3 flex items-center gap-2 text-xs text-[#61738f]"><Clock3 size={14}/>Code expires in {formatTime(secondsLeft)}</p>
            <ErrorMessage message={error}/>
            <button type="button" disabled={loading || !validCode || secondsLeft === 0} onClick={verifyEmailCode} className={primaryClass}>{loading ? "Verifying..." : "Verify Code"}</button>
            <div className="mt-6 text-center text-xs text-[#61738f]">Didn't receive the code? <button type="button" onClick={resendEmailCode} disabled={loading || resendCooldown > 0} className="font-semibold text-[#0757ed] hover:underline disabled:text-slate-400">{resendCooldown ? `Resend Code (${formatTime(resendCooldown)})` : "Resend Code"}</button></div>
            <div className="mt-6"><Back to="emailSent"/></div>
          </>}
        </section>
        <BrandPanel/>
      </div>
    </div>
  );
}