import { useState, type ChangeEvent, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, Loader2, LogOut } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { useStudentContext } from "../../hooks/useStudentContext";
import { changePasswordRequest } from "../../api/auth.api";
import { validatePassword } from "../../utils/password";
import { fmtDate, methodLabels, money, type MonthPayment } from "../../data/studentStore";
import { inputClass } from "../../components/StudentParts";

function Pill({ status }: { status: MonthPayment["status"] }) {
  if (status === "PAID") {
    return <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700">Paid</span>;
  }
  if (status === "UNPAID") {
    return <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700">Unpaid</span>;
  }
  return <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">Not due</span>;
}

function detail(p: MonthPayment) {
  if (p.status !== "PAID") return "";
  const method = p.method ? methodLabels[p.method] : "";
  return [fmtDate(p.date), method].filter(Boolean).join(" \u00B7 ");
}

function Field({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? "sm:col-span-2" : ""}>
      <p className="mb-1.5 text-sm font-semibold text-slate-800">{label}</p>
      <div className="flex min-h-[42px] flex-wrap items-center gap-1.5 rounded-lg bg-slate-100 px-3.5 py-2.5 text-sm text-slate-700">
        {children}
      </div>
    </div>
  );
}

export default function StudentProfile() {
  const { user, logout } = useAuth();
  const student = useStudentContext();

  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showAll, setShowAll] = useState(false);

  const owed = student.enrollments
    .flatMap((e) => e.payments)
    .filter((p) => p.status === "UNPAID")
    .reduce((sum, p) => sum + p.amount, 0);

  function change(setter: (v: string) => void) {
    return (e: ChangeEvent<HTMLInputElement>) => {
      setter(e.target.value);
      setSaved(false);
      setError("");
    };
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!user) return;

    if (!current) return setError("Enter your current password.");
    const weak = validatePassword(next, student.regNo);
    if (weak) return setError(weak);
    if (next === current) return setError("The new password must be different from the old one.");
    if (next !== confirm) return setError("The new password and the confirmation do not match.");

    setBusy(true);
    try {
      await changePasswordRequest(user.id, current, next);
      setCurrent("");
      setNext("");
      setConfirm("");
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-24 w-24 items-center justify-center rounded-full bg-brand-100 text-4xl font-semibold text-brand-800">
            {student.name.charAt(0)}
          </div>
          <h1 className="mt-3 text-xl font-bold">{student.name}</h1>
          <p className="font-mono text-sm font-semibold text-brand-700">{student.regNo}</p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Full name">{student.name}</Field>
          <Field label="Student ID">{student.regNo}</Field>
          <Field label="Phone">{student.phone}</Field>
          <Field label="Batch">{student.batch}</Field>
          <Field label="Joined">{fmtDate(student.joined)}</Field>
          <Field label="Subjects">
            {student.enrollments.length === 0
              ? "None"
              : student.enrollments.map((e) => (
                  <span key={e.course} className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium">
                    {e.course}
                  </span>
                ))}
          </Field>
        </div>
        <p className="mt-3 text-xs text-slate-500">To change these details, please ask the Nenasala office.</p>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
        <h2 className="text-lg font-bold">Change password</h2>
        <p className="mb-4 text-sm text-slate-500">If you forget your password, ask the Nenasala office.</p>

        <form onSubmit={submit} className="space-y-4" noValidate>
          {error && (
            <div role="alert" className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}
          {saved && (
            <div className="flex items-center gap-2 rounded-lg bg-green-50 px-3 py-2.5 text-sm text-green-800">
              <CheckCircle2 size={17} className="shrink-0" />
              Password changed. Use the new one next time you log in.
            </div>
          )}
          <div>
            <label htmlFor="p-current" className="mb-1.5 block text-sm font-semibold">
              Current password
            </label>
            <input
              id="p-current"
              type="password"
              autoComplete="current-password"
              value={current}
              onChange={change(setCurrent)}
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="p-new" className="mb-1.5 block text-sm font-semibold">
                New password
              </label>
              <input
                id="p-new"
                type="password"
                autoComplete="new-password"
                value={next}
                onChange={change(setNext)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="p-confirm" className="mb-1.5 block text-sm font-semibold">
                Confirm new password
              </label>
              <input
                id="p-confirm"
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={change(setConfirm)}
                className={inputClass}
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={busy || (!current && !next && !confirm)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy && <Loader2 size={16} className="animate-spin" />}
            Change password
          </button>
        </form>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">Fees</h2>
            <p className="text-sm text-slate-500">Fees are paid at the Nenasala office.</p>
          </div>
          {student.enrollments.some((e) => e.payments.length > 3) && (
            <button
              onClick={() => setShowAll((s) => !s)}
              className="shrink-0 text-sm font-medium text-brand-700 hover:underline"
            >
              {showAll ? "Show recent" : "Show all months"}
            </button>
          )}
        </div>

        {owed > 0 ? (
          <div className="mt-4 flex items-start gap-3 rounded-xl bg-amber-50 px-4 py-3 text-amber-900">
            <AlertCircle size={20} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold">You have {money(owed)} to pay</p>
              <p className="text-sm">Your lessons open as soon as the office records the payment.</p>
            </div>
          </div>
        ) : (
          <div className="mt-4 flex items-start gap-3 rounded-xl bg-green-50 px-4 py-3 text-green-800">
            <CheckCircle2 size={20} className="mt-0.5 shrink-0" />
            <p className="font-semibold">All your fees are paid. Thank you!</p>
          </div>
        )}

        <div className="mt-4 space-y-5">
          {student.enrollments.map((e) => {
            const list = showAll ? e.payments : e.payments.slice(-3);
            return (
              <div key={e.course}>
                <h3 className="text-sm font-semibold text-slate-800">{e.course}</h3>
                <ul className="mt-1 divide-y divide-slate-100">
                  {list.map((p) => (
                    <li key={p.month} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <p className="text-sm font-medium">{p.month}</p>
                        <p className="text-xs text-slate-500">
                          {money(p.amount)}
                          {detail(p) ? ` \u00B7 ${detail(p)}` : ""}
                        </p>
                      </div>
                      <Pill status={p.status} />
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      <button
        onClick={logout}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 md:hidden"
      >
        <LogOut size={17} />
        Log out
      </button>
    </div>
  );
}
