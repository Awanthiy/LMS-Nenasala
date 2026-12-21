import { useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { AlertCircle, CheckCircle2, Loader2, LogOut } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { useStudentContext } from "../../hooks/useStudentContext";
import { changePasswordRequest } from "../../api/auth.api";
import { validatePassword } from "../../utils/password";
import { CURRENT_MONTH, fmtDate, methodLabels, money, type MonthPayment } from "../../data/studentStore";
import { inputClass } from "../../components/StudentParts";

const card = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6";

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

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-slate-100 py-3 text-sm last:border-0">
      <span className="text-slate-500">{label}</span>
      <span className="text-right font-medium text-slate-900">{children}</span>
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
    <div className="w-full space-y-5">
      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        {/* LEFT: profile + classes */}
        <div className="space-y-5">
          <section className={card}>
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-brand-100 text-2xl font-semibold text-brand-800">
                {student.name.charAt(0)}
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-xl font-bold">{student.name}</h1>
                <p className="font-mono text-sm font-semibold text-brand-700">{student.regNo}</p>
              </div>
            </div>

            <div className="mt-5">
              <Row label="Student ID">{student.regNo}</Row>
              <Row label="Phone">{student.phone}</Row>
              <Row label="Batch">{student.batch}</Row>
              <Row label="Joined">{fmtDate(student.joined)}</Row>
            </div>
            <p className="mt-3 text-xs text-slate-500">
              To change your name or phone number, please ask the Nenasala office.
            </p>
          </section>

          <section className={card}>
            <h2 className="text-lg font-bold">My classes</h2>
            {student.enrollments.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">You are not in any class yet.</p>
            ) : (
              <div className="mt-2">
                {student.enrollments.map((e) => {
                  const thisMonth = e.payments.find((p) => p.month === CURRENT_MONTH);
                  return (
                    <div
                      key={e.course}
                      className="flex items-center justify-between gap-4 border-b border-slate-100 py-3 last:border-0"
                    >
                      <span className="font-semibold">{e.course}</span>
                      {thisMonth && (
                        <span className="flex items-center gap-2 text-xs text-slate-500">
                          {CURRENT_MONTH}
                          <Pill status={thisMonth.status} />
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* RIGHT: password + fees */}
        <div className="space-y-5">
          <section className={card}>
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

          <section className={card}>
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
        </div>
      </div>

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