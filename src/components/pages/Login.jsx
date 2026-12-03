import { useState } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff, Plus, CheckCircle2, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import AccountRecoveryModal from "../AccountRecoveryModal";

const BrandPanel = () => (
  <div className="relative hidden min-h-[520px] flex-col justify-center overflow-hidden bg-gradient-to-br from-[#2475ff] via-[#0757ed] to-[#003dbb] px-12 text-white md:flex">
    <div className="absolute -right-28 -top-24 h-72 w-72 rotate-45 bg-white/5" />
    <div className="absolute -bottom-36 -left-24 h-72 w-72 rotate-45 bg-white/10" />
    <div className="relative z-10">
      <div className="mb-10 flex h-20 w-20 items-center justify-center rounded-2xl bg-white/10">
        <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-white"><Plus size={32} strokeWidth={1.5} /></div>
      </div>
      <h3 className="text-3xl font-bold leading-tight">Manage your restaurant<br />with EasyEats</h3>
      <p className="mt-5 text-base">Track orders. Grow faster.</p>
      <div className="mt-9 space-y-3 text-sm">
        {["Real-time order tracking", "Menu & pricing control", "Franchise analytics"].map((item) => (
          <div key={item} className="flex items-center gap-3"><CheckCircle2 size={17} className="text-amber-300" />{item}</div>
        ))}
      </div>
    </div>
  </div>
);

const Login = () => {
  const { login } = useAuth();
  const [values, setValues] = useState({ identifier: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [showRecoveryModal, setShowRecoveryModal] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState(null);
  const handleChange = (e) => setValues((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  const handleSubmit = async (e) => {
    e.preventDefault();
    const identifier = values.identifier.trim();
    // Do not trim passwords: whitespace can be a legitimate password character.
    const password = values.password;
    if (!identifier || !password) { setError("Both fields are required"); return; }
    setError(""); setLoading(true);
    try {
      const res = await login(identifier, password, rememberMe);
      if (!res?.success) {
        setRecoveryMode(res?.recoveryMode || null);
        setError(res?.message || "Login failed. Check your credentials.");
      }
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Login failed. Please check your details.");
    } finally { setLoading(false); }
  };
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-900/50 px-4 py-8">
      <div role="dialog" aria-modal="true" aria-label="EasyEats sign in" className="relative grid w-full max-w-[940px] overflow-hidden rounded-[22px] bg-white shadow-2xl md:grid-cols-2">
        <Link to="/" aria-label="Close sign in" className="absolute right-4 top-4 z-20 rounded-full p-2 text-slate-400 hover:bg-white/20 hover:text-slate-700"><X size={21} /></Link>
        <div className="px-7 py-10 sm:px-12 md:py-12">
          <h2 className="text-3xl font-bold text-[#091832]">Sign In</h2>
          <p className="mb-8 mt-2 text-base text-[#61738f]">Access your restaurant dashboard</p>
          {error && <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
          <form onSubmit={handleSubmit}>
            <label htmlFor="login-identifier" className="mb-2 block text-sm font-medium text-[#243955]">Email Address</label>
            <input id="login-identifier" type="text" name="identifier" value={values.identifier} onChange={handleChange} autoComplete="username" className="mb-5 w-full rounded-xl border border-[#cbd7e8] bg-white px-4 py-3 outline-none focus:border-[#0757ed] focus:ring-2 focus:ring-blue-100" placeholder="your@email.com" />
            <label htmlFor="login-password" className="mb-2 block text-sm font-medium text-[#243955]">Password</label>
            <div className="relative mb-5">
              <input id="login-password" type={showPassword ? "text" : "password"} name="password" value={values.password} onChange={handleChange} autoComplete="current-password" className="w-full rounded-xl border border-[#cbd7e8] bg-white px-4 py-3 pr-12 outline-none focus:border-[#0757ed] focus:ring-2 focus:ring-blue-100" placeholder="Enter your password" />
              <button type="button" className="absolute inset-y-0 right-3 flex items-center text-[#647c9f]" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={19} /> : <Eye size={19} />}</button>
            </div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm">
              <label className="flex items-center gap-2 text-[#334968]"><input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} className="h-4 w-4 accent-[#0757ed]" />Remember Me</label>
              {recoveryMode !== "SUPPORT" && (
                <Link to="/forgot-password" className="font-semibold text-[#0757ed] hover:underline">Forgot Password?</Link>
              )}
            </div>
            {recoveryMode !== "SUPPORT" && (
              <p className="mb-5 text-sm text-[#334968]">Lost access to your email? <button type="button" onClick={() => setShowRecoveryModal(true)} className="font-semibold text-[#0757ed] hover:underline">Recover Account</button></p>
            )}
            <button type="submit" disabled={loading} className="w-full rounded-xl bg-[#0757ed] px-4 py-3 font-semibold text-white transition hover:bg-[#0044c7] disabled:cursor-not-allowed disabled:opacity-60">{loading ? "Signing in..." : "Sign In"}</button>
          </form>
          <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-[#61738f]">Don't have an account? <Link to="/register" className="font-semibold text-[#0757ed] hover:underline">Register</Link></div>
        </div>
        <BrandPanel />
      </div>
      <AccountRecoveryModal open={showRecoveryModal} onClose={() => setShowRecoveryModal(false)} initialIdentifier={values.identifier.trim()} inlineEmailChange />
    </div>
  );
};
export default Login;