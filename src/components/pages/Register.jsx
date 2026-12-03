import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import api from "../../lib/api";
import { authStorage } from "../../lib/authStorage";
import { Dialog } from "../ui/dialog";
import FranchiseWizard from "../franchise/FranchiseWizard";
import { canSubmit, hasVersionChanged, MSG_FRN_012 } from "../../lib/terms";

const Register = () => {
  const [values, setValues] = useState({
    name: "",
    username: "",
    email: "",
    phone_number: "+27",
    password: "",
    confirmPassword: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [showFranchiseWizard, setShowFranchiseWizard] = useState(false);
  const [confirmAccurate, setConfirmAccurate] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);

  // Terms & Conditions version consistency (Req 5.1, 5.2, 8.1, 8.2, 9.x).
  const [loadedVersionNumber, setLoadedVersionNumber] = useState(null);
  const [termsAvailable, setTermsAvailable] = useState(false);
  const [termsNotice, setTermsNotice] = useState("");

  const navigate = useNavigate();

  // Fetch the current published version when the review UI loads so we can
  // display its version number next to the T&C link and detect mid-flow
  // changes before submit.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await api.get("/api/terms/current");
        if (!active) return;
        setLoadedVersionNumber(res?.data?.versionNumber ?? null);
        setTermsAvailable(true);
      } catch {
        if (!active) return;
        setTermsAvailable(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const isStrongPassword = (password) =>
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*]).{8,}$/.test(password);

  const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
  const isValidSAPhone = (phone) => /^\+27[6-8][0-9]{8}$/.test(phone);

  const handleChange = (e) => {
    let { name, value } = e.target;

    if (name === "phone_number") {
      let digits = value.replace(/\D/g, "");
      if (digits.startsWith("0")) digits = digits.slice(1);
      if (digits.startsWith("27")) digits = digits.slice(2);
      digits = digits.slice(0, 9);
      value = "+27" + digits;
    }

    setValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmitAccount = async (e) => {
    e.preventDefault();

    const { name, username, email, phone_number, password, confirmPassword } = values;

    if (!name || !username || !email || !phone_number || !password || !confirmPassword) {
      setError("All fields are required");
      return;
    }
    if (!isValidEmail(email)) return setError("Invalid email");
    if (!isValidSAPhone(phone_number)) return setError("Invalid South African phone");
    if (!isStrongPassword(password)) return setError("Weak password");
    if (password !== confirmPassword) return setError("Passwords do not match");
    if (!confirmAccurate)
      return setError("Please confirm the information provided is accurate and complete.");
    if (!acceptTerms)
      return setError("You must agree to the Terms and Conditions to continue.");

    setError("");

    // Re-check the current T&C version before submitting (Req 9.1-9.5).
    let currentVersionNumber = null;
    try {
      const cur = await api.get("/api/terms/current");
      currentVersionNumber = cur?.data?.versionNumber ?? null;
      setTermsAvailable(true);
    } catch {
      // If the current version cannot load, keep Submit blocked (Req 4.6).
      setTermsAvailable(false);
      return setError(
        "We couldn't verify the current Terms and Conditions. Please try again."
      );
    }

    if (hasVersionChanged(loadedVersionNumber, currentVersionNumber)) {
      // Terms changed mid-flow: clear acceptance, surface MSG-FRN-012, update
      // the displayed/linked version, and keep Submit disabled until re-checked.
      setAcceptTerms(false);
      setLoadedVersionNumber(currentVersionNumber);
      setTermsNotice(MSG_FRN_012);
      return;
    }

    setTermsNotice("");
    setLoading(true);

    try {
      const res = await api.post(
        "/api/auth/register",
        { name, username, email, phone_number, password },
        { headers: { "Content-Type": "application/json" } }
      );

      const token = res.data?.token;
      const role = res.data?.role;

      if (token) authStorage.set("token", token);
      if (role) authStorage.set("role", role);

      setShowFranchiseWizard(true);
    } catch (err) {
      setError(err?.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="flex justify-center items-center min-h-screen bg-gray-50">
        <div className="bg-gray-100 p-6 rounded-2xl shadow-md w-full max-w-md">
          <h2 className="text-xl font-semibold text-center mb-5 text-gray-800">Create Account</h2>

          {error && <p className="text-red-500 text-center mb-3">{error}</p>}
          {termsNotice && (
            <p
              className="mb-3 rounded-lg border border-amber-300 bg-amber-50 p-2 text-center text-sm text-amber-800"
              role="alert"
            >
              {termsNotice}
            </p>
          )}

          <form onSubmit={handleSubmitAccount} autoComplete="off">
            <div className="mb-4">
              <label className="block mb-2 text-gray-700">Full Name</label>
              <input
                type="text"
                name="name"
                value={values.name}
                onChange={handleChange}
                className="w-full p-2 border rounded-lg"
              />
            </div>

            <div className="mb-4">
              <label className="block mb-2 text-gray-700">Username</label>
              <input
                type="text"
                name="username"
                value={values.username}
                onChange={handleChange}
                className="w-full p-2 border rounded-lg"
              />
            </div>

            <div className="mb-4">
              <label className="block mb-2 text-gray-700">Email</label>
              <input
                type="email"
                name="email"
                value={values.email}
                onChange={handleChange}
                className="w-full p-2 border rounded-lg"
              />
            </div>

            <div className="mb-4">
              <label className="block mb-2 text-gray-700">Phone Number</label>
              <input
                type="tel"
                name="phone_number"
                value={values.phone_number}
                onChange={handleChange}
                className="w-full p-2 border rounded-lg"
              />
            </div>

            <div className="mb-4 relative">
              <label className="block mb-2 text-gray-700">Password</label>
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                value={values.password}
                onChange={handleChange}
                className="w-full p-2 border rounded-lg pr-10"
              />
              <button
                type="button"
                className="absolute inset-y-0 right-3 top-8 flex items-center text-gray-600"
                onClick={() => setShowPassword((p) => !p)}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>

            <div className="mb-4 relative">
              <label className="block mb-2 text-gray-700">Confirm Password</label>
              <input
                type={showConfirmPassword ? "text" : "password"}
                name="confirmPassword"
                value={values.confirmPassword}
                onChange={handleChange}
                className="w-full p-2 border rounded-lg pr-10"
              />
              <button
                type="button"
                className="absolute inset-y-0 right-3 top-8 flex items-center text-gray-600"
                onClick={() => setShowConfirmPassword((p) => !p)}
              >
                {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>

            <div className="mb-3 flex items-start gap-2">
              <input
                type="checkbox"
                id="confirmAccurate"
                checked={confirmAccurate}
                onChange={(e) => setConfirmAccurate(e.target.checked)}
                className="mt-1 h-4 w-4"
              />
              <label htmlFor="confirmAccurate" className="text-sm text-gray-700">
                I confirm the information provided is accurate and complete.
              </label>
            </div>

            <div className="mb-4 flex items-start gap-2">
              <input
                type="checkbox"
                id="acceptTerms"
                checked={acceptTerms}
                onChange={(e) => setAcceptTerms(e.target.checked)}
                className="mt-1 h-4 w-4"
              />
              <label htmlFor="acceptTerms" className="text-sm text-gray-700">
                I have read and agree to the{" "}
                <a
                  href="/terms-and-conditions"
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-[#158ebd] underline"
                >
                  Terms and Conditions
                </a>
                {loadedVersionNumber ? (
                  <span className="text-gray-500" data-testid="tc-version-label">
                    {" "}
                    (Version {loadedVersionNumber})
                  </span>
                ) : null}
                .
              </label>
            </div>

            <button
              type="submit"
              disabled={loading || !canSubmit(confirmAccurate, acceptTerms, termsAvailable)}
              className={`w-full p-2 rounded-lg text-white ${
                loading || !canSubmit(confirmAccurate, acceptTerms, termsAvailable)
                  ? "bg-[#158ebd]/80 cursor-not-allowed"
                  : "bg-[#158ebd] hover:bg-gray-700"
              } transition`}
            >
              {loading ? "Registering..." : "Next: Franchise Registration →"}
            </button>
          </form>

          <p className="text-sm mt-4 text-center">
            Already have an account?{" "}
            <Link to="/login" className="underline">
              Login
            </Link>
          </p>
        </div>
      </div>

      <Dialog open={showFranchiseWizard} onOpenChange={(open) => setShowFranchiseWizard(open)}>
        <FranchiseWizard
          initialManagerName={values.name}
          initialManagerEmail={values.email}
          initialManagerPhone={values.phone_number}
          onBackToAccount={() => setShowFranchiseWizard(false)}
          onComplete={() => {
            setShowFranchiseWizard(false);
            navigate("/dashboard");
          }}
        />
      </Dialog>
    </>
  );
};

export default Register;
