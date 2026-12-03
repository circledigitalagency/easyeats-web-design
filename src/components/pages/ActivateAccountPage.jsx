import React, { useState, useEffect, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Eye, EyeOff, CheckCircle, AlertCircle, Shield, User, Mail, Phone } from "lucide-react";
import api from "../../lib/api";

const STEPS = {
  LOADING: "loading",
  REVIEW: "review",
  CHOOSE_CHANNEL: "choose_channel",
  OTP: "otp",
  PASSWORD: "password",
  SUCCESS: "success",
  ERROR: "error",
};

const ActivateAccountPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get("token");

  const [step, setStep] = useState(STEPS.LOADING);
  const [userInfo, setUserInfo] = useState(null);
  const [error, setError] = useState("");

  // OTP State
  const [otpCode, setOtpCode] = useState(["", "", "", "", "", ""]);
  const [otpSending, setOtpSending] = useState(false);
  const [otpError, setOtpError] = useState("");
  const [countdown, setCountdown] = useState(0);
  const [otpChannel, setOtpChannel] = useState("email"); // "email" or "sms"
  const [resendCount, setResendCount] = useState(0);
  const MAX_RESENDS = 3;
  const otpRefs = useRef([]);

  // Password State
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [passwordError, setPasswordError] = useState("");

  // Step 1: Validate token on mount
  useEffect(() => {
    if (!token) {
      setError("No activation token provided. Please check your email for the activation link.");
      setStep(STEPS.ERROR);
      return;
    }

    validateToken();
  }, [token]);

  // Countdown timer for OTP resend
  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => setCountdown((c) => c - 1), 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  const validateToken = async () => {
    try {
      const res = await api.get(`/api/auth/activate/validate?token=${token}`);
      setUserInfo(res.data);
      setStep(STEPS.REVIEW);
    } catch (err) {
      const msg = err?.response?.data?.message || "Invalid or expired activation link.";
      setError(msg);
      setStep(STEPS.ERROR);
    }
  };

  // Step 2: Send OTP and move to OTP step
  const handleSendOtp = async (channel) => {
    const selectedChannel = channel || otpChannel;
    setOtpSending(true);
    setOtpError("");
    try {
      await api.post("/api/auth/activate/send-otp", { token, method: selectedChannel });
      setOtpChannel(selectedChannel);
      setStep(STEPS.OTP);
      setCountdown(180);
    } catch (err) {
      setOtpError(err?.response?.data?.message || "Failed to send verification code.");
    } finally {
      setOtpSending(false);
    }
  };

  const handleResendOtp = async () => {
    if (countdown > 0) return;
    if (resendCount >= MAX_RESENDS) {
      setOtpError("Maximum resend attempts reached. You can request another OTP after the 24-hour window has passed.");
      return;
    }
    setOtpSending(true);
    setOtpError(""); // Clear previous errors (e.g. "invalid/expired OTP")
    try {
      await api.post("/api/auth/activate/send-otp", { token, method: otpChannel });
      setCountdown(180);
      setOtpCode(["", "", "", "", "", ""]);
      setResendCount((c) => c + 1);
    } catch (err) {
      setOtpError(err?.response?.data?.message || "Failed to resend code.");
    } finally {
      setOtpSending(false);
    }
  };

  // OTP input handling
  const handleOtpChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otpCode];
    newOtp[index] = value.slice(-1);
    setOtpCode(newOtp);
    setOtpError("");

    if (value && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === "Backspace" && !otpCode[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    const newOtp = [...otpCode];
    for (let i = 0; i < pasted.length; i++) {
      newOtp[i] = pasted[i];
    }
    setOtpCode(newOtp);
    const nextFocus = Math.min(pasted.length, 5);
    otpRefs.current[nextFocus]?.focus();
  };

  const handleOtpSubmit = () => {
    const code = otpCode.join("");
    if (code.length !== 6) {
      setOtpError("Please enter the full 6-digit code.");
      return;
    }
    setStep(STEPS.PASSWORD);
  };

  // Password strength calculator
  const getPasswordStrength = (pwd) => {
    if (!pwd) return { label: "", color: "", width: "0%", score: 0 };
    let score = 0;
    if (pwd.length >= 12) score++;
    if (pwd.length >= 16) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/[a-z]/.test(pwd)) score++;
    if (/\d/.test(pwd)) score++;
    if (/[^a-zA-Z0-9]/.test(pwd)) score++;

    if (score <= 2) return { label: "Weak", color: "#ef4444", width: "25%", score };
    if (score <= 3) return { label: "Fair", color: "#f59e0b", width: "50%", score };
    if (score <= 4) return { label: "Good", color: "#3b82f6", width: "75%", score };
    return { label: "Strong", color: "#10b981", width: "100%", score };
  };

  const passwordStrength = getPasswordStrength(password);

  const validatePasswordRules = (pwd) => {
    const rules = [
      { label: "At least 12 characters", met: pwd.length >= 12 },
      { label: "One uppercase letter", met: /[A-Z]/.test(pwd) },
      { label: "One lowercase letter", met: /[a-z]/.test(pwd) },
      { label: "One digit", met: /\d/.test(pwd) },
      { label: "One special character", met: /[^a-zA-Z0-9]/.test(pwd) },
    ];
    return rules;
  };

  const passwordRules = validatePasswordRules(password);
  const allRulesMet = passwordRules.every((r) => r.met);

  // Step 3: Submit password
  const handleActivate = async (e) => {
    e.preventDefault();
    setPasswordError("");

    if (!allRulesMet) {
      setPasswordError("Password does not meet all requirements.");
      return;
    }

    if (password !== confirmPassword) {
      setPasswordError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const code = otpCode.join("");
      const res = await api.post("/api/auth/activate", {
        token,
        otpCode: code,
        password,
      });

      if (res.data.success) {
        setStep(STEPS.SUCCESS);
      } else {
        setPasswordError(res.data.message || "Activation failed.");
      }
    } catch (err) {
      const msg = err?.response?.data?.message || "Activation failed. Please try again.";
      setPasswordError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  // Render
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#f0f4ff] to-[#e8f0fe] px-4 py-8">
      <div className="w-full max-w-md">
        {/* Logo / Brand */}
        <div className="mb-6 text-center">
          <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#3b82f6] shadow-lg">
            <Shield className="h-7 w-7 text-white" />
          </div>
          <h1 className="text-xl font-bold text-[#0f172a]">EasyEats</h1>
          <p className="text-sm text-[#64748b]">Account Activation</p>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-xl">
          {/* LOADING */}
          {step === STEPS.LOADING && (
            <div className="flex flex-col items-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#3b82f6] border-t-transparent" />
              <p className="mt-4 text-sm text-[#64748b]">Validating your activation link...</p>
            </div>
          )}

          {/* ERROR */}
          {step === STEPS.ERROR && (
            <div className="text-center py-8">
              <AlertCircle className="mx-auto h-12 w-12 text-red-500" />
              <h2 className="mt-4 text-lg font-semibold text-[#0f172a]">Activation Failed</h2>
              <p className="mt-2 text-sm text-[#64748b]">{error}</p>
              <button
                onClick={() => navigate("/?action=login")}
                className="mt-6 rounded-xl bg-[#3b82f6] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#2563eb] transition"
              >
                Go to Login
              </button>
            </div>
          )}

          {/* STEP 1: REVIEW */}
          {step === STEPS.REVIEW && userInfo && (
            <div>
              <h2 className="text-lg font-semibold text-[#0f172a]">Confirm Your Details</h2>
              <p className="mt-1 text-sm text-[#64748b]">
                Please review your information before activating your account.
              </p>

              <div className="mt-5 space-y-3">
                <DetailRow icon={<User size={16} />} label="Name" value={`${userInfo.name || ""} ${userInfo.surname || ""}`.trim() || "—"} />
                <DetailRow icon={<Mail size={16} />} label="Email" value={userInfo.email || "—"} />
                {userInfo.phoneNumber && (
                  <DetailRow icon={<Phone size={16} />} label="Phone" value={userInfo.phoneNumber} />
                )}
                <DetailRow icon={<Shield size={16} />} label="Role" value={formatRole(userInfo.role)} />
                {userInfo.franchiseName && (
                  <DetailRow icon={<CheckCircle size={16} />} label="Franchise" value={userInfo.franchiseName} />
                )}
              </div>

              {otpError && (
                <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
                  {otpError}
                </div>
              )}

              <button
                onClick={() => setStep(STEPS.CHOOSE_CHANNEL)}
                disabled={otpSending}
                className="mt-6 w-full rounded-xl bg-[#3b82f6] py-3 text-sm font-medium text-white transition hover:bg-[#2563eb] disabled:opacity-60 disabled:cursor-not-allowed"
              >
                Continue
              </button>
            </div>
          )}

          {/* STEP 1.5: CHOOSE OTP CHANNEL */}
          {step === STEPS.CHOOSE_CHANNEL && userInfo && (
            <div>
              <h2 className="text-lg font-semibold text-[#0f172a]">Verify Your Identity</h2>
              <p className="mt-1 text-sm text-[#64748b]">
                Choose how you'd like to receive your 6-digit verification code.
              </p>

              <div className="mt-5 space-y-3">
                <button
                  onClick={() => handleSendOtp("email")}
                  disabled={otpSending}
                  className="w-full rounded-xl border-2 border-[#3b82f6] bg-blue-50 p-4 text-left transition hover:bg-blue-100 disabled:opacity-60"
                >
                  <div className="flex items-center gap-3">
                    <Mail size={20} className="text-[#3b82f6]" />
                    <div>
                      <p className="text-sm font-semibold text-[#0f172a]">Send to Email</p>
                      <p className="text-xs text-[#64748b]">{userInfo.email}</p>
                    </div>
                  </div>
                </button>

                {userInfo.phoneNumber && (
                  <button
                    onClick={() => handleSendOtp("sms")}
                    disabled={otpSending}
                    className="w-full rounded-xl border-2 border-[#e2e8f0] bg-white p-4 text-left transition hover:border-[#3b82f6] hover:bg-blue-50 disabled:opacity-60"
                  >
                    <div className="flex items-center gap-3">
                      <Phone size={20} className="text-[#64748b]" />
                      <div>
                        <p className="text-sm font-semibold text-[#0f172a]">Send to Phone (SMS)</p>
                        <p className="text-xs text-[#64748b]">{userInfo.phoneNumber}</p>
                      </div>
                    </div>
                  </button>
                )}
              </div>

              {otpError && (
                <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
                  {otpError}
                </div>
              )}

              {otpSending && (
                <p className="mt-4 text-center text-sm text-[#64748b]">Sending code...</p>
              )}
            </div>
          )}

          {/* STEP 2: OTP */}
          {step === STEPS.OTP && (
            <div>
              <h2 className="text-lg font-semibold text-[#0f172a]">Enter Verification Code</h2>
              <p className="mt-1 text-sm text-[#64748b]">
                We sent a 6-digit code to{" "}
                <strong>{otpChannel === "sms" ? userInfo?.phoneNumber : userInfo?.email}</strong>
              </p>

              <div className="mt-6 flex justify-center gap-2" onPaste={handleOtpPaste}>
                {otpCode.map((digit, i) => (
                  <input
                    key={i}
                    ref={(el) => (otpRefs.current[i] = el)}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpChange(i, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(i, e)}
                    className="h-12 w-12 rounded-xl border border-[#cbd5e1] text-center text-lg font-semibold outline-none transition focus:border-[#3b82f6] focus:ring-2 focus:ring-blue-100"
                    autoComplete="one-time-code"
                  />
                ))}
              </div>

              {otpError && (
                <div className="mt-3 text-center text-sm text-red-500">{otpError}</div>
              )}

              <button
                onClick={handleOtpSubmit}
                disabled={otpCode.join("").length !== 6}
                className="mt-6 w-full rounded-xl bg-[#3b82f6] py-3 text-sm font-medium text-white transition hover:bg-[#2563eb] disabled:opacity-60 disabled:cursor-not-allowed"
              >
                Verify Code
              </button>

              <div className="mt-4 text-center">
                {resendCount >= MAX_RESENDS ? (
                  <p className="text-sm text-red-500 font-medium">
                    Maximum resend attempts reached. Please try again later.
                  </p>
                ) : countdown > 0 ? (
                  <p className="text-sm text-[#64748b]">
                    Resend available in <span className="font-medium text-[#0f172a]">{Math.floor(countdown / 60)}:{String(countdown % 60).padStart(2, "0")}</span>
                  </p>
                ) : (
                  <button
                    onClick={handleResendOtp}
                    disabled={otpSending}
                    className="text-sm font-medium text-[#3b82f6] hover:underline disabled:opacity-60"
                  >
                    {otpSending ? "Sending..." : `Resend Code (${MAX_RESENDS - resendCount} remaining)`}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* STEP 3: CREATE PASSWORD */}
          {step === STEPS.PASSWORD && (
            <form onSubmit={handleActivate}>
              <h2 className="text-lg font-semibold text-[#0f172a]">Create Your Password</h2>
              <p className="mt-1 text-sm text-[#64748b]">
                Choose a strong password for your account.
              </p>

              <div className="mt-5 space-y-4">
                {/* Password */}
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-[#334155]">Password</label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => { setPassword(e.target.value); setPasswordError(""); }}
                      placeholder="Create a strong password"
                      autoComplete="new-password"
                      className="h-12 w-full rounded-xl border border-[#cbd5e1] px-4 pr-12 text-sm outline-none transition focus:border-[#3b82f6]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-3 flex items-center text-gray-500"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>

                  {/* Strength bar */}
                  {password && (
                    <div className="mt-2">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-[#64748b]">Strength:</span>
                        <span className="text-xs font-medium" style={{ color: passwordStrength.color }}>
                          {passwordStrength.label}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-gray-200">
                        <div
                          className="h-1.5 rounded-full transition-all duration-300"
                          style={{ width: passwordStrength.width, backgroundColor: passwordStrength.color }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Rules */}
                  {password && (
                    <ul className="mt-2 space-y-1">
                      {passwordRules.map((rule, i) => (
                        <li key={i} className={`flex items-center gap-1.5 text-xs ${rule.met ? "text-green-600" : "text-[#94a3b8]"}`}>
                          <span className={`inline-block h-1.5 w-1.5 rounded-full ${rule.met ? "bg-green-500" : "bg-gray-300"}`} />
                          {rule.label}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Confirm Password */}
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-[#334155]">Confirm Password</label>
                  <div className="relative">
                    <input
                      type={showConfirm ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => { setConfirmPassword(e.target.value); setPasswordError(""); }}
                      placeholder="Re-enter your password"
                      autoComplete="new-password"
                      className="h-12 w-full rounded-xl border border-[#cbd5e1] px-4 pr-12 text-sm outline-none transition focus:border-[#3b82f6]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm(!showConfirm)}
                      className="absolute inset-y-0 right-3 flex items-center text-gray-500"
                      aria-label={showConfirm ? "Hide password" : "Show password"}
                    >
                      {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  {confirmPassword && password !== confirmPassword && (
                    <p className="mt-1 text-xs text-red-500">Passwords do not match</p>
                  )}
                </div>
              </div>

              {passwordError && (
                <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
                  {passwordError}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || !allRulesMet || password !== confirmPassword}
                className="mt-6 w-full rounded-xl bg-[#3b82f6] py-3 text-sm font-medium text-white transition hover:bg-[#2563eb] disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {submitting ? "Activating..." : "Activate Account"}
              </button>
            </form>
          )}

          {/* SUCCESS */}
          {step === STEPS.SUCCESS && (
            <div className="text-center py-8">
              <CheckCircle className="mx-auto h-12 w-12 text-green-500" />
              <h2 className="mt-4 text-lg font-semibold text-[#0f172a]">Account Activated!</h2>
              <p className="mt-2 text-sm text-[#64748b]">
                Your account is ready. You can now log in with your email and new password.
              </p>
              <button
                onClick={() => navigate("/?action=login")}
                className="mt-6 rounded-xl bg-[#3b82f6] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#2563eb] transition"
              >
                Go to Login
              </button>
            </div>
          )}
        </div>

        {/* Step indicator */}
        {(step === STEPS.REVIEW || step === STEPS.OTP || step === STEPS.PASSWORD) && (
          <div className="mt-4 flex justify-center gap-2">
            {["review", "otp", "password"].map((s, i) => (
              <div
                key={s}
                className={`h-2 rounded-full transition-all duration-300 ${
                  step === s ? "w-8 bg-[#3b82f6]" : "w-2 bg-gray-300"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// Helper components
const DetailRow = ({ icon, label, value }) => (
  <div className="flex items-center gap-3 rounded-xl bg-[#f8fafc] px-4 py-3">
    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#eff6ff] text-[#3b82f6]">
      {icon}
    </div>
    <div>
      <p className="text-xs text-[#94a3b8]">{label}</p>
      <p className="text-sm font-medium text-[#0f172a]">{value}</p>
    </div>
  </div>
);

const formatRole = (role) => {
  if (!role) return "—";
  const map = {
    STOREOWNER: "Store Owner",
    STOREMANAGER: "Store Manager",
    ADMINISTRATOR: "Administrator",
  };
  return map[role] || role;
};

export default ActivateAccountPage;
