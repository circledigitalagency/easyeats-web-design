import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import api, { clearSession } from "../../lib/api";
import { useAuth } from "../context/AuthContext";

const ChangePasswordPage = () => {
 const navigate = useNavigate();
const { user, authReady } = useAuth();

useEffect(() => {
  if (!authReady) {
    return;
  }

  // The first-login page is only available to an authenticated user
  // whose mandatory password setup is still incomplete.
  if (!user?.token || !user?.firstLogin) {
    navigate("/", { replace: true });
  }
}, [authReady, user, navigate]);

  const [form, setForm] = useState({
    newPassword: "",
    confirmPassword: "",
  });

  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setError("");
    setInfo("");
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.newPassword.trim()) {
      setError("Please enter a new password");
      return;
    }

    if (form.newPassword.trim().length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }

    if (!form.confirmPassword.trim()) {
      setError("Please confirm your password");
      return;
    }

    if (form.newPassword !== form.confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);
    setError("");
    setInfo("");

    try {
      const response = await api.post("/api/auth/change-password-first-login", {
  newPassword: form.newPassword,
});

      setInfo(response?.data?.message || "Password changed successfully");

   setTimeout(() => {
  clearSession();

  sessionStorage.removeItem("cp_identifier");
  sessionStorage.removeItem("cp_currentPassword");

  window.location.href = "/";
}, 1500);
    } catch (err) {
      const backendMessage =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Failed to change password";

      setError(backendMessage);
    } finally {
      setLoading(false);
    }
  };

  // Don't render if no credentials (will redirect)
 if (!authReady || !user?.token || !user?.firstLogin) {
  return null;
}

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f3f4f6] px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <h1 className="text-center text-2xl font-bold text-[#0f172a]">
          Create Your Password
        </h1>

        <p className="mt-2 text-center text-sm text-[#64748b]">
          Set a new password for your account to get started.
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
            {error}
          </div>
        )}

        {info && !error && (
          <div className="mt-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
            {info}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {/* Visible account field — readonly, no password type, won't trigger save prompt */}
          <div>
            <label className="mb-2 block text-sm font-medium text-[#334155]">
              Account
            </label>
            <input
              type="email"
              name="username"
              value={user?.email || user?.username || ""}
              readOnly
              autoComplete="username"
              tabIndex={-1}
              className="h-12 w-full rounded-xl border border-[#cbd5e1] bg-[#f8fafc] px-4 text-sm text-[#64748b] outline-none cursor-default"
            />
          </div>

          {/* New Password */}
          <div>
            <label className="mb-2 block text-sm font-medium text-[#334155]">
              New Password
            </label>
            <div className="relative">
              <input
                type={showNewPassword ? "text" : "password"}
                name="newPassword"
                id="new-password"
                value={form.newPassword}
                onChange={handleChange}
                placeholder="Enter new password"
                autoComplete="new-password"
                autoFocus
                className="h-12 w-full rounded-xl border border-[#cbd5e1] px-4 pr-12 text-sm outline-none transition focus:border-[#3b82f6]"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((prev) => !prev)}
                className="absolute inset-y-0 right-3 flex items-center text-gray-600"
                aria-label={showNewPassword ? "Hide password" : "Show password"}
              >
                {showNewPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          {/* Confirm Password */}
          <div>
            <label className="mb-2 block text-sm font-medium text-[#334155]">
              Confirm Password
            </label>
            <div className="relative">
              <input
                type={showConfirmPassword ? "text" : "password"}
                name="confirmPassword"
                value={form.confirmPassword}
                onChange={handleChange}
                placeholder="Confirm new password"
                autoComplete="new-password"
                className="h-12 w-full rounded-xl border border-[#cbd5e1] px-4 pr-12 text-sm outline-none transition focus:border-[#3b82f6]"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                className="absolute inset-y-0 right-3 flex items-center text-gray-600"
                aria-label={showConfirmPassword ? "Hide password" : "Show password"}
              >
                {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
            {form.confirmPassword && form.newPassword !== form.confirmPassword && (
              <p className="mt-1 text-xs text-red-500">Passwords do not match</p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#3b82f6] py-3 text-sm font-medium text-white transition hover:bg-[#2563eb] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Updating..." : "Set Password"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ChangePasswordPage;
