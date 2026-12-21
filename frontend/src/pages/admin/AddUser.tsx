import { createStaff as saveStaff } from "../../api/user.api";
import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Check, CheckCircle2, Copy, RefreshCw } from "lucide-react";
import { generatePassword, userStore, type StaffRole } from "../../data/userStore";

type Created = { name: string; username: string; password: string; role: StaffRole };

const inputClass =
  "h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-brand-400 focus:ring-4 focus:ring-brand-100";

const roleInfo: Record<StaffRole, { label: string; hint: string }> = {
  OFFICE: {
    label: "Office staff",
    hint: "Adds and edits students, records payments, and views courses and teachers.",
  },
  ADMIN: {
    label: "Admin",
    hint: "Full access: payments, courses, teachers, messages and all accounts.",
  },
};

function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

function Credentials({ created, onDone }: { created: Created; onDone: () => void }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(`Username: ${created.username}\nPassword: ${created.password}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">
        Give these login details to <span className="font-semibold text-slate-900">{created.name}</span>. The password is
        shown only now and can't be viewed again, but you can always reset it.
      </p>
      <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Role</span>
          <span className="font-semibold">{roleInfo[created.role].label}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Username</span>
          <span className="font-mono font-semibold">{created.username}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Password</span>
          <span className="font-mono font-semibold">{created.password}</span>
        </div>
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        <button
          onClick={copy}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        >
          {copied ? <Check size={15} /> : <Copy size={15} />}
          {copied ? "Copied" : "Copy"}
        </button>
        <button
          onClick={onDone}
          className="rounded-lg bg-brand-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-brand-700"
        >
          Done
        </button>
      </div>
    </div>
  );
}

export default function AdminAddUser() {
  const navigate = useNavigate();
  const [created, setCreated] = useState<Created | null>(null);

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [role, setRole] = useState<StaffRole>("OFFICE");
  const [password, setPassword] = useState(() => generatePassword());
  const [showPassword, setShowPassword] = useState(true);
  const [error, setError] = useState("");

  function resetForm() {
    setName("");
    setUsername("");
    setRole("OFFICE");
    setPassword(generatePassword());
    setShowPassword(true);
    setError("");
    setCreated(null);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanUsername = username.trim();
    if (!cleanName) return setError("Enter the full name.");
    if (cleanUsername.length < 4) return setError("Username must be at least 4 characters.");
    if (!/^[a-zA-Z0-9._-]+$/.test(cleanUsername)) {
      return setError("Username can only use letters, numbers, dot, dash and underscore.");
    }
    if (userStore.usernameTaken(cleanUsername)) return setError("That username is already taken.");
    if (password.length < 8) return setError("Password must be at least 8 characters.");

    const user = await saveStaff({ name: cleanName, username: cleanUsername, role }, password).catch((err: Error) => {
      setError(err.message);
      return null;
    });
    if (!user) return;
    // The server saves the password when the account is created.
    setCreated({ name: user.name, username: user.username, password, role: user.role });
    window.scrollTo({ top: 0 });
  }

  return (
    <div className="w-full space-y-6">
      <header>
        <Link
          to="/admin/users"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900"
        >
          <ArrowLeft size={16} /> Back to staff accounts
        </Link>
        <h1 className="sr-only">{created ? "Account created" : "Add staff account"}</h1>
        <p className="mt-1 text-sm text-slate-500">
          {created
            ? `${created.name} can now sign in with the details below.`
            : "Enter the person's details, choose their role and set a password."}
        </p>
      </header>

      {created ? (
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 size={22} />
            </div>
            <p className="text-sm font-semibold text-slate-900">Account ready</p>
          </div>

          <div className="max-w-xl">
            <Credentials created={created} onDone={() => navigate("/admin/users")} />
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-5 border-t border-slate-100 pt-4 text-sm font-medium">
            <Link to="/admin/users" className="text-brand-700 hover:underline">
              View staff accounts
            </Link>
            <button onClick={resetForm} className="text-brand-700 hover:underline">
              Add another account
            </button>
          </div>
        </section>
      ) : (
        <form onSubmit={submit} className="space-y-5">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="mb-4 font-semibold">Account details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name">
                <input
                  className={inputClass}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Nimal Perera"
                />
              </Field>
              <Field label="Username" hint="Letters, numbers, dot, dash and underscore. At least 4 characters.">
                <input
                  className={inputClass}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. office2"
                  autoComplete="off"
                />
              </Field>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="mb-4 font-semibold">Role</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {(Object.keys(roleInfo) as StaffRole[]).map((key) => {
                const on = role === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setRole(key)}
                    aria-pressed={on}
                    className={`rounded-lg border p-4 text-left transition ${
                      on
                        ? "border-brand-500 bg-brand-50 ring-4 ring-brand-100"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <p className={`text-sm font-semibold ${on ? "text-brand-800" : "text-slate-900"}`}>
                      {roleInfo[key].label}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">{roleInfo[key].hint}</p>
                  </button>
                );
              })}
            </div>
            {role === "ADMIN" && (
              <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
                Only create admin accounts for people you fully trust. Admins can change payments, courses and other accounts.
              </p>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="mb-4 font-semibold">Password</h2>
            <div className="max-w-md">
              <Field label="Password" hint="At least 8 characters. A strong one is generated for you.">
                <div className="flex gap-2">
                  <input
                    className={`${inputClass} font-mono`}
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="shrink-0 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPassword(generatePassword())}
                    aria-label="Generate a new password"
                    title="Generate a new password"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50"
                  >
                    <RefreshCw size={15} />
                  </button>
                </div>
              </Field>
            </div>
          </section>

          {error && (
            <div role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => navigate("/admin/users")}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
            >
              Create account
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
