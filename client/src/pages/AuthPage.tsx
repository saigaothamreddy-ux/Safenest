import React, { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Lock, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../lib/api";

const DEMO_ACCOUNTS = [
  ["Victim / Help Seeker", "victim@demo.safenest.local"],
  ["Support Coordinator", "coordinator@demo.safenest.local"],
  ["Verified Lawyer", "lawyer@demo.safenest.local"],
  ["Verified Counsellor", "counsellor@demo.safenest.local"],
  ["Supervisor / Admin", "admin@demo.safenest.local"],
  ["Emergency Support Admin", "emergency@demo.safenest.local"],
];

export const AuthPage: React.FC = () => {
  const [params] = useSearchParams();
  const [mode, setMode] = useState<"login" | "register" | "forgot">(
    params.get("mode") === "register" ? "register" : "login"
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [role, setRole] = useState<"victim" | "professional">(
    params.get("role") === "professional" ? "professional" : "victim"
  );
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [resetIssued, setResetIssued] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const { login, register, getDefaultDashboardPath } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setStatusMsg(null);
    try {
      if (mode === "login") {
        const u = await login(email, password);
        navigate(getDefaultDashboardPath(u));
      } else if (mode === "register") {
        const u = await register({
          email,
          password,
          display_name: displayName,
          role,
          preferred_language: "en",
        });
        navigate(role === "professional" ? "/register-professional" : getDefaultDashboardPath(u));
      } else {
        if (!resetIssued) {
          const res = await apiRequest<any>("/auth/forgot-password", {
            method: "POST",
            body: { email },
          });
          setStatusMsg(res.message);
          if (res.dev_recovery_token) {
            setResetIssued(res.dev_recovery_token);
            setResetToken(res.dev_recovery_token);
          } else {
            setResetIssued("sent");
          }
        } else {
          await apiRequest("/auth/reset-password", {
            method: "POST",
            body: { email, token: resetToken, new_password: newPassword },
          });
          setStatusMsg("Password updated. Please sign in with your new password.");
          setMode("login");
          setResetIssued(null);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="space-y-1.5 max-w-2xl">
        <p className="text-[11px] uppercase tracking-[0.18em] text-[#8B5E3C] font-semibold">
          Confidential Access
        </p>
        <h1 className="font-display text-3xl font-medium text-[#3E2D23]">
          Sign in to your SAFENEST workspace
        </h1>
        <p className="text-sm text-[#544135] leading-relaxed">
          Access your support requests, coordinator referrals, or verified professional portal. You can also request support anonymously without creating an account.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        <div className="lg:col-span-7 rounded-[28px] sanctuary-card-elevated p-6 sm:p-8 space-y-6">
          <div className="inline-flex flex-wrap gap-1.5 p-1 rounded-xl bg-[#F1EAE0] border border-[#E5DACB]">
            {[
              ["login", "Sign In"],
              ["register", "Create Account"],
              ["forgot", "Password Recovery"],
            ].map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m as any);
                  setError(null);
                  setStatusMsg(null);
                }}
                className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  mode === m
                    ? "bg-[#3E2D23] text-white shadow-xs"
                    : "text-[#544135] hover:text-[#3E2D23]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-[#544135] mb-1.5">
                    Display Name (alias allowed for help seekers)
                  </label>
                  <input
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    required
                    className="w-full rounded-xl border border-[#D8CBB9] bg-white px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#544135] mb-1.5">
                    Account Type
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as any)}
                    className="w-full rounded-xl border border-[#D8CBB9] bg-white px-3.5 py-2.5 text-sm"
                  >
                    <option value="victim">Help Seeker (Confidential Support)</option>
                    <option value="professional">Professional (Requires Admin Verification)</option>
                  </select>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#544135] mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full rounded-xl border border-[#D8CBB9] bg-white px-3.5 py-2.5 text-sm"
              />
            </div>

            {mode !== "forgot" && (
              <div>
                <label className="block text-xs font-semibold text-[#544135] mb-1.5">
                  Password {mode === "register" && "(min 8 chars, 1 uppercase, 1 number)"}
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full rounded-xl border border-[#D8CBB9] bg-white px-3.5 py-2.5 text-sm"
                />
              </div>
            )}

            {mode === "forgot" && resetIssued && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-[#544135] mb-1.5">
                    Recovery Token
                  </label>
                  <input
                    value={resetToken}
                    onChange={(e) => setResetToken(e.target.value)}
                    required
                    className="w-full rounded-xl border border-[#D8CBB9] bg-white px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#544135] mb-1.5">
                    New Password
                  </label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    className="w-full rounded-xl border border-[#D8CBB9] bg-white px-3.5 py-2.5 text-sm"
                  />
                </div>
              </>
            )}

            {statusMsg && (
              <p className="text-sm text-[#2F5328] bg-[#E8F0E6] border border-[#C5DBBF] p-3.5 rounded-xl">
                {statusMsg}
              </p>
            )}
            {error && (
              <p className="text-sm text-[#8E2A20] bg-[#F9E7E5] border border-[#E4B4AD] p-3.5 rounded-xl">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#3E2D23] hover:bg-[#544135] disabled:opacity-60 text-white font-semibold text-sm transition-colors cursor-pointer shadow-xs"
            >
              <Lock className="w-4 h-4" aria-hidden="true" />
              {busy
                ? "Please wait..."
                : mode === "login"
                  ? "Sign In Securely"
                  : mode === "register"
                    ? "Create Account"
                    : resetIssued
                      ? "Reset Password"
                      : "Generate Recovery Token"}
            </button>
          </form>
        </div>

        {/* Synthetic Local Test Accounts Helper */}
        <div className="lg:col-span-5 rounded-[28px] bg-[#F1EAE0] border border-[#E5DACB] p-6 space-y-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] font-semibold text-[#8B5E3C]">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              Local Development Helper
            </div>
            <h2 className="font-display text-xl font-medium text-[#3E2D23]">
              Synthetic Test Accounts
            </h2>
            <p className="text-xs text-[#544135] leading-relaxed">
              Click any role below to autofill local test credentials (Password:{" "}
              <code className="px-1.5 py-0.5 rounded bg-white/80 text-[#3E2D23] font-semibold">
                SafeNest@123
              </code>
              ). Disabled in production mode.
            </p>
          </div>
          <div className="space-y-2">
            {DEMO_ACCOUNTS.map(([label, demoEmail]) => (
              <button
                key={demoEmail}
                type="button"
                onClick={() => {
                  setMode("login");
                  setEmail(demoEmail);
                  setPassword("SafeNest@123");
                }}
                className="w-full text-left px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] hover:border-[#8B5E3C] hover:bg-white border border-[#E5DACB] text-xs transition-colors cursor-pointer"
              >
                <div className="font-semibold text-[#3E2D23]">{label}</div>
                <div className="text-[#786355] mt-0.5">{demoEmail}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
