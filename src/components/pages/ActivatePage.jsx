import { useEffect, useState, useRef, useCallback } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Eye, EyeOff, CheckCircle, XCircle, AlertCircle } from "lucide-react";
import api from "../../lib/api";

const ActivatePage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get("token");

  const [step, setStep] = useState(1); // 1=verify details, 2=create password, 3=success
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [errorReason, setErrorReason] = useState(null); // EXPIRED | USED | INVALIDATED | NOT_FOUND
  const [userDetails, setUserDetails] = useState(null);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [passwordError, setPasswordError] = useState("");

  // Refs for reading DOM values (Chrome autofill bypass)
  const passwordRef = useRef(null);
  const confirmRef = useRef(null);

  // Poll for Chrome autofill (Chrome doesn't fire change/input events on autofill)
  useEffect(() => {
    if (step !== 2) return;
    const interval = setInterval(() => {
      if (passwordRef.current && passwordRef.current.value && !password) {
        setPassword(passwordRef.current.value);
      }
      if (confirmRef.current && confirmRef.current.value && !confirmPassword) {
        setConfirmPassword(confirmRef.current.value);
      }
    }, 300);
    return () => clearInterval(interval);
  }, [step, password, confirmPassword]);

  // Password strength
  const hasMinLength = password.length >= 8;
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasDigit = /\d/.test(password);
  const hasSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);
  const allRulesMet = hasMinLength && hasUppercase && hasLowercase && hasDigit && hasSpecial;

  const strengthLevel = [hasMinLength, hasUppercase, hasLowercase, hasDigit, hasSpecial].filter(Boolean).length;
  const strengthLabel = strengthLevel <= 1 ? "Weak" : strengthLevel <= 2 ? "Fair" : strengthLevel <= 3 ? "Strong" : strengthLevel <= 4 ? "Very Strong" : "Excellent";
  const strengthColor = strengthLevel <= 1 ? "bg-red-500" : strengthLevel <= 2 ? "bg-amber-500" : strengthLevel <= 3 ? "bg-blue-500" : "bg-green-500";

  // Validate token on load
  useEffect(() => {
    if (!token) {
      setError("No activation token provided. Please use the link from your email.");
      setLoading(false);
      return;
    }

    const validateToken = async () => {
      try {
        const res = await api.get(`/api/auth/validate-activation?token=${token}`);
        setUserDetails(res.data);
        setStep(1);
      } catch (err) {
        const msg = err?.response?.data?.message || "This activation link is invalid or has expired.";
        // EES-11601: the backend returns a "reason" (EXPIRED / USED / NOT_FOUND) so we can show
        // the correct TR message and direct the Manager to contact their Franchise Owner.
        setErrorReason(err?.response?.data?.reason || null);
        setError(msg);
      } finally {
        setLoading(false);
      }
    };

    validateToken();
  }, [token]);

  const handleConfirmDetails = () => {
    setStep(2);
  };

  const handleCreatePassword = async (e) => {
    e.preventDefault();
    setPasswordError("");

    // Read directly from DOM in case Chrome autofill didn't trigger state update
    const pwd = passwordRef.current?.value || password;
    const confirmPwd = confirmRef.current?.value || confirmPassword;

    // Sync state if needed
    if (pwd !== password) setPassword(pwd);
    if (confirmPwd !== confirmPassword) setConfirmPassword(confirmPwd);

    // Validate using DOM values
    const meetsRules = pwd.length >= 8 && /[A-Z]/.test(pwd) && /[a-z]/.test(pwd) && /\d/.test(pwd) && /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(pwd);

    if (!meetsRules) {
      setPasswordError("Password does not meet all requirements.");
      return;
    }
    if (pwd !== confirmPwd) {
      setPasswordError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await api.post("/api/auth/complete-activation", {
        token,
        password: pwd,
        confirmPassword: confirmPwd,
      });
      setStep(3);
    } catch (err) {
      setPasswordError(err?.response?.data?.message || "Failed to activate account. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f8fafc]">
        <p className="text-sm text-gray-500">Validating activation link...</p>
      </div>
    );
  }

  if (error) {
    const isExpired = errorReason === "EXPIRED";
    const isUsed = errorReason === "USED";
    const isInvalidated = errorReason === "INVALIDATED";
    const heading = isExpired
      ? "Activation Link Expired"
      : isUsed
      ? "Activation Link Already Used"
      : isInvalidated
      ? "Activation Link No Longer Valid"
      : "Activation Failed";
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f8fafc] px-4">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-lg">
          <AlertCircle className="mx-auto mb-4 h-12 w-12 text-red-500" />
          <h1 className="text-xl font-bold text-gray-900">{heading}</h1>
          <p className="mt-3 text-sm text-gray-600">{error}</p>

          {/* EES-11601 / BR-P-051/052: a Manager cannot self-trigger a new link. For an expired
              link we direct them to their Franchise Owner, who resends from User Management. */}
          {(isExpired || isInvalidated) && (
            <p className="mt-4 rounded-xl bg-blue-50 px-4 py-3 text-sm text-[#1E3A5F]">
              Please contact your Franchise Owner to resend your activation email.
            </p>
          )}

          {/* TR-ERR-012: already-used links send the user to login. */}
          {isUsed ? (
            <button onClick={() => navigate("/?action=login")} className="mt-4 rounded-xl bg-[#1E3A5F] px-6 py-3 text-sm font-medium text-white hover:bg-[#162d4a]">
              Go to Login
            </button>
          ) : (
            <button onClick={() => navigate("/?action=login")} className={`${isExpired ? "mt-3 text-[#1E3A5F] underline" : "mt-6 rounded-xl bg-[#1E3A5F] px-6 py-3 text-white hover:bg-[#162d4a]"} text-sm font-medium`}>
              {isExpired ? "Back to Home" : "Go to Home"}
            </button>
          )}
        </div>
      </div>
    );
  }

  // Step 3: Success
  if (step === 3) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f8fafc] px-4">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-lg">
          <CheckCircle className="mx-auto mb-4 h-12 w-12 text-green-500" />
          <h1 className="text-xl font-bold text-gray-900">Account Activated!</h1>
          <p className="mt-3 text-sm text-gray-600">Your account is now active. You can log in with your email and the password you just created.</p>
          <button onClick={() => navigate("/?action=login")} className="mt-6 rounded-xl bg-[#1E3A5F] px-6 py-3 text-sm font-medium text-white hover:bg-[#162d4a]">
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f8fafc] px-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-lg">
        {/* Step indicator */}
        <div className="mb-6 flex items-center justify-center gap-3">
          <div className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${step === 1 ? "bg-[#1E3A5F] text-white" : "bg-green-500 text-white"}`}>
            {step > 1 ? "✓" : "1"}
          </div>
          <div className="h-0.5 w-10 bg-gray-200" />
          <div className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${step === 2 ? "bg-[#1E3A5F] text-white" : "bg-gray-200 text-gray-500"}`}>
            2
          </div>
        </div>

        {/* Step 1: Verify Details */}
        {step === 1 && (
          <div>
            <h1 className="text-xl font-bold text-gray-900 text-center">Verify Your Details</h1>
            <p className="mt-2 text-sm text-gray-500 text-center">Please confirm your information is correct before creating your password.</p>

            <div className="mt-6 space-y-4 rounded-xl bg-gray-50 p-5">
              <div className="flex justify-between">
                <span className="text-sm font-medium text-gray-500">Name</span>
                <span className="text-sm font-semibold text-gray-900">{userDetails?.name || "—"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm font-medium text-gray-500">Surname</span>
                <span className="text-sm font-semibold text-gray-900">{userDetails?.surname || "—"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm font-medium text-gray-500">Email</span>
                <span className="text-sm font-semibold text-gray-900">{userDetails?.email || "—"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm font-medium text-gray-500">Phone</span>
                <span className="text-sm font-semibold text-gray-900">{userDetails?.phoneNumber || "—"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm font-medium text-gray-500">Store</span>
                <span className="text-sm font-semibold text-gray-900">{userDetails?.franchiseName || "—"}</span>
              </div>
            </div>

            <button onClick={handleConfirmDetails} className="mt-6 w-full rounded-xl bg-[#1E3A5F] py-3 text-sm font-semibold text-white hover:bg-[#162d4a]">
              Confirm & Continue
            </button>
          </div>
        )}

        {/* Step 2: Create Password */}
        {step === 2 && (
          <form onSubmit={handleCreatePassword}>
            <h1 className="text-xl font-bold text-gray-900 text-center">Create Your Password</h1>
            <p className="mt-2 text-sm text-gray-500 text-center">Choose a strong password to secure your account.</p>

            {/* Hidden username for Chrome password manager */}
            <input type="hidden" name="username" autoComplete="username" value={userDetails?.email || ""} />

            {passwordError && (
              <div className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{passwordError}</div>
            )}

            <div className="mt-6 space-y-4">
              {/* Password */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    ref={passwordRef}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onInput={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                    id="new-password"
                    placeholder="Create a strong password"
                    className="h-12 w-full rounded-xl border border-gray-300 px-4 pr-12 text-sm outline-none focus:border-[#1E3A5F]"
                  />
                  <button type="button" tabIndex={-1} onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-3 flex items-center text-gray-400 hover:text-gray-600">
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {/* Strength indicator */}
              {password.length > 0 && (
                <div>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <div key={i} className={`h-1.5 flex-1 rounded-full ${i <= strengthLevel ? strengthColor : "bg-gray-200"}`} />
                    ))}
                  </div>
                  <p className={`mt-1 text-xs font-medium ${strengthLevel <= 2 ? "text-red-600" : strengthLevel <= 3 ? "text-blue-600" : "text-green-600"}`}>
                    {strengthLabel}
                  </p>
                </div>
              )}

              {/* Requirements checklist */}
              <div className="space-y-1.5 text-xs">
                <div className={`flex items-center gap-2 ${hasMinLength ? "text-green-600" : "text-gray-400"}`}>
                  {hasMinLength ? <CheckCircle size={14} /> : <XCircle size={14} />} At least 8 characters
                </div>
                <div className={`flex items-center gap-2 ${hasUppercase ? "text-green-600" : "text-gray-400"}`}>
                  {hasUppercase ? <CheckCircle size={14} /> : <XCircle size={14} />} One uppercase letter
                </div>
                <div className={`flex items-center gap-2 ${hasLowercase ? "text-green-600" : "text-gray-400"}`}>
                  {hasLowercase ? <CheckCircle size={14} /> : <XCircle size={14} />} One lowercase letter
                </div>
                <div className={`flex items-center gap-2 ${hasDigit ? "text-green-600" : "text-gray-400"}`}>
                  {hasDigit ? <CheckCircle size={14} /> : <XCircle size={14} />} One number
                </div>
                <div className={`flex items-center gap-2 ${hasSpecial ? "text-green-600" : "text-gray-400"}`}>
                  {hasSpecial ? <CheckCircle size={14} /> : <XCircle size={14} />} One special character
                </div>
              </div>

              {/* Confirm Password */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Confirm Password</label>
                <div className="relative">
                  <input
                    type={showConfirm ? "text" : "password"}
                    ref={confirmRef}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    onInput={(e) => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                    placeholder="Confirm your password"
                    className="h-12 w-full rounded-xl border border-gray-300 px-4 pr-12 text-sm outline-none focus:border-[#1E3A5F]"
                  />
                  <button type="button" tabIndex={-1} onClick={() => setShowConfirm(!showConfirm)} className="absolute inset-y-0 right-3 flex items-center text-gray-400 hover:text-gray-600">
                    {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {confirmPassword && password !== confirmPassword && (
                  <p className="mt-1 text-xs text-red-600">Passwords do not match</p>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={!allRulesMet || password !== confirmPassword || submitting}
              className="mt-6 w-full rounded-xl bg-[#1E3A5F] py-3 text-sm font-semibold text-white hover:bg-[#162d4a] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? "Activating..." : "Activate Account"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default ActivatePage;
