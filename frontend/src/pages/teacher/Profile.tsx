import { useState, type ChangeEvent, type FormEvent } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { inputClass } from "../../components/StudentParts";
import { useAuth } from "../../hooks/useAuth";
import { useTeacherContext } from "../../hooks/useTeacherContext";
import { changePasswordRequest } from "../../api/auth.api";
import { validatePassword } from "../../utils/password";
import { fmtDate, useStudents } from "../../data/studentStore";
import { useTeacherLessons } from "../../data/teacherLessonStore";
import { useAssignments } from "../../data/assignmentStore";

export default function TeacherProfile() {
  const { user } = useAuth();
  const teacher = useTeacherContext();
  const students = useStudents();
  const lessons = useTeacherLessons();
  const assignments = useAssignments();

  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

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
    if (next.length < 8) return setError("The new password must be at least 8 characters.");
    const weak = validatePassword(next, teacher.regNo);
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
    ["Teacher ID", teacher.regNo],
    ["Phone", teacher.phone],
    ["Joined", fmtDate(teacher.joined)],
  ];

  return (
    <div className="grid grid-cols-1 items-start gap-5 sm:gap-6 lg:grid-cols-2">
      <div className="min-w-0 space-y-5 sm:space-y-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-brand-100 text-2xl font-semibold text-brand-800">
              {teacher.name.charAt(0)}
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-xl font-bold">{teacher.name}</h2>
              <p className="font-mono text-sm font-semibold text-brand-700">{teacher.regNo}</p>
            </div>
          </div>
          <dl className="mt-4 divide-y divide-slate-100 text-sm">
            {rows.map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-slate-500">{label}</dt>
                <dd className="font-medium">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-slate-500">
            To change your name or phone number, please ask the Nenasala office.
          </p>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-1 font-semibold">My subjects</h2>
          {teacher.classes.length === 0 ? (
            <p className="py-4 text-sm text-slate-500">No subject is assigned to you yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {teacher.classes.map((c) => {
                const studentCount = students.filter(
                  (s) => s.status === "ACTIVE" && s.enrollments.some((e) => e.course === c)
                ).length;
                const published = lessons.filter((l) => l.course === c && l.published).length;
                const assignmentCount = assignments.filter((a) => a.course === c).length;
                return (
                  <li key={c} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <span className="font-semibold">{c}</span>
                    <span className="text-xs text-slate-500">
                      {studentCount} {studentCount === 1 ? "student" : "students"} &middot; {published}{" "}
                      {published === 1 ? "lesson" : "lessons"} &middot; {assignmentCount}{" "}
                      {assignmentCount === 1 ? "assignment" : "assignments"}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-1 font-semibold">Change password</h2>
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
            <label htmlFor="tp-current" className="mb-1.5 block text-sm font-medium">
              Current password
            </label>
            <input
              id="tp-current"
              type="password"
              autoComplete="current-password"
              value={current}
              onChange={change(setCurrent)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="tp-new" className="mb-1.5 block text-sm font-medium">
              New password
            </label>
            <input
              id="tp-new"
              type="password"
              autoComplete="new-password"
              value={next}
              onChange={change(setNext)}
              className={inputClass}
            />
            <p className="mt-1 text-xs text-slate-500">At least 8 characters.</p>
          </div>
          <div>
            <label htmlFor="tp-confirm" className="mb-1.5 block text-sm font-medium">
              Confirm new password
            </label>
            <input
              id="tp-confirm"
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
    </div>
  );
}
