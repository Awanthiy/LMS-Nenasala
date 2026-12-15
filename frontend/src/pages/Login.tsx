import { useState, type FormEvent } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { GraduationCap, Eye, EyeOff, Loader2, HelpCircle } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { roleHome } from "../api/auth.api";

const REMEMBER_KEY = "lms_remembered_username";

const roleLabels: Record<string, string> = {
  student: "Student",
  teacher: "Teacher",
  admin: "Admin",
};

function readRememberedUsername() {
  try {
    return localStorage.getItem(REMEMBER_KEY) ?? "";
  } catch {
    return "";
  }
}

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const roleLabel = roleLabels[params.get("role") ?? ""] ?? "";

  const [username, setUsername] = useState(readRememberedUsername);
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  if (user) return <Navigate to={roleHome[user.role]} replace />;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (!username.trim() || !password) {
      setError("Please enter your username and password.");
      return;
    }

    setLoading(true);
    try {
      const loggedIn = await login(username, password);

      try {
        if (remember) localStorage.setItem(REMEMBER_KEY, username.trim());
        else localStorage.removeItem(REMEMBER_KEY);
      } catch {
        // storage unavailable: ignore
      }

      navigate(roleHome[loggedIn.role], { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-white px-4 py-8 sm:py-10">
      <div className="mx-auto w-full max-w-3xl space-y-8">
        {/* Top box: logo + welcome */}
        <div className="border border-slate-200 px-4 py-6 text-center">
          {logoFailed ? (
            <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-600 text-white">
              <GraduationCap size={32} />
            </div>
          ) : (
            <img
              src="/logo.png"
              alt="Nenasala logo"
              onError={() => setLogoFailed(true)}
              className="mx-auto mb-3 h-24 w-auto object-contain"
            />
          )}
          <p className="text-base font-semibold sm:text-lg">
            Welcome to Nenasala Learning Portal
          </p>
        </div>

        {/* Login box */}
        <div className="border border-slate-200 p-4 sm:p-6">
          {roleLabel && (
            <h1 className="mb-4 text-lg font-bold text-brand-700">{roleLabel} Login</h1>
          )}

          {error && (
            <div role="alert" className="mb-5 bg-red-100 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          <div className="grid gap-6 md:grid-cols-2 md:px-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="username" className="sr-only">
                  Username
                </label>
                <input
                  id="username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200"
                  placeholder="Username"
                />
              </div>

              <div className="relative">
                <label htmlFor="password" className="sr-only">
                  Password
                </label>
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full border border-slate-300 px-3 py-2.5 pr-11 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200"
                  placeholder="Password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-600"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="h-4 w-4 accent-brand-600"
                />
                Remember username
              </label>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded bg-brand-600 py-3 text-base font-medium text-white transition hover:bg-brand-700 disabled:opacity-60"
              >
                {loading && <Loader2 size={18} className="animate-spin" />}
                {loading ? "Logging in..." : "Log in"}
              </button>
            </form>

            <div className="text-sm text-slate-600">
              <p className="flex items-start gap-2">
                <HelpCircle size={18} className="mt-0.5 shrink-0 text-brand-600" />
                <span>
                  Forgot your username or password? Please contact the Nenasala
                  office for help.
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Demo logins (temporary) */}
        <div className="border border-dashed border-slate-300 p-4 text-xs text-slate-500">
          <p className="mb-1 font-semibold text-slate-600">Demo logins (temporary)</p>
          <p>admin / admin123</p>
          <p>teacher / teacher123</p>
          <p>student / student123</p>
          <p>NNS-2027-0002 / student123 (any student ID)</p>
        </div>
      </div>
    </div>
  );
}


