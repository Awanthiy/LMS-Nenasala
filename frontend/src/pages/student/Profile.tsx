import { useState, type ChangeEvent, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, Info, Loader2, LogOut } from "lucide-react";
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

export default function StudentProfile() {
  const { user, logout } = useAuth();
  const student = useStudentContext();

  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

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

  const rows: [string, string][] = [
    ["Student ID", student.regNo],
    ["Phone", student.phone],
    ["Batch", student.batch],
    ["Joined", fmtDate(student.joined)],
  ];

  return (
    <div className="mx-auto grid max-w-5xl grid-cols-1 items-start gap-5 lg:grid-cols-[360px_minmax(0,1fr)]">
      <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-start-1 lg:row-start-1">
        <div className="-mx-5 -mt-5 flex items-center gap-4 rounded-t-2xl bg-gradient-to-br from-brand-100 to-amber-50 p-5">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-white text-2xl font-semibold text-brand-800">
            {student.name.charAt(0)}
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-xl font-bold">{student.name}</h1>
            <p className="font-mono text-sm font-semibold text-brand-700">{student.regNo}</p>
          </div>
        </div>

        <dl className="mt-4 divide-y divide-slate-100 text-sm">
          {rows.map(([label, value]) => (
            <div key={label} className="flex items-center justify-between gap-3 py-2.5">
              <dt className="text-slate-500">{label}</dt>
              <dd className="font-medium">{value}</dd>
            </div>
          ))}
          <div className="flex items-start justify-between gap-3 py-2.5">
            <dt className="text-slate-500">Subjects</dt>
            <dd className="flex flex-wrap justify-end gap-1.5">
              {student.enrollments.length === 0 ? (
                <span className="font-medium">None</span>
              ) : (
                student.enrollments.map((e) => (
                  <span key={e.course} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                    {e.course}
                  </span>
                ))
              )}
            </dd>
          </div>
        </dl>
      </section>

      <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <h2 className="font-semibold">Fees</h2>
        <p className="mb-4 text-sm text-slate-500">Fees are paid at the Nenasala office.</p>

        {owed > 0 ? (
          <div className="flex items-start gap-3 rounded-2xl bg-amber-50 px-4 py-4 text-amber-900">
            <AlertCircle size={20} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold">You have {money(owed)} to pay</p>
              <p className="text-sm">Your lessons open as soon as the office records the payment.</p>
            </div>
          </div>
        ) : (
          <div className="flex items-start gap-3 rounded-2xl bg-green-50 px-4 py-4 text-green-800">
            <CheckCircle2 size={20} className="mt-0.5 shrink-0" />
            <p className="font-semibold">All your fees are paid. Thank you!</p>
          </div>
        )}

        {student.enrollments.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-500">
            You are not in any subject yet.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {student.enrollments.map((e) => (
              <div key={e.course} className="rounded-2xl border border-slate-200 p-4">
                <h3 className="mb-1 text-sm font-semibold">{e.course}</h3>
                <ul className="divide-y divide-slate-100">
                  {e.payments.map((p) => (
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
            ))}
          </div>
        )}

        <p className="mt-4 flex items-start gap-2 rounded-xl bg-slate-100 px-4 py-3 text-xs text-slate-600">
          <Info size={15} className="mt-0.5 shrink-0" />
          If a payment looks wrong, please talk to the Nenasala office and show your receipt.
        </p>
      </section>

      <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-start-1 lg:row-start-2">
        <details><summary className="cursor-pointer font-semibold">Change password</summary>
        <p className="mb-4 mt-2 text-sm text-slate-500">If you forget your password, ask the Nenasala office.</p>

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
            <label htmlFor="p-current" className="mb-1.5 block text-sm font-medium">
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
            <label htmlFor="p-new" className="mb-1.5 block text-sm font-medium">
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
            <label htmlFor="p-confirm" className="mb-1.5 block text-sm font-medium">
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
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy && <Loader2 size={16} className="animate-spin" />}
            Change password
          </button>
        </form></details>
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
