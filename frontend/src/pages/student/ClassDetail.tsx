import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Circle, FileText, Lock } from "lucide-react";
import { useStudentContext } from "../../hooks/useStudentContext";
import { CURRENT_MONTH, money } from "../../data/studentStore";
import { lessonsOf, usePortal } from "../../data/portalStore";

export default function StudentClassDetail() {
  const student = useStudentContext();
  const { course = "" } = useParams();
  const done = usePortal().done[student.id] ?? [];

  const enrollment = student.enrollments.find((e) => e.course === course);

  if (!enrollment) {
    return (
      <div className="space-y-4">
        <Link to="/student/classes" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-brand-700">
          <ArrowLeft size={16} /> Back to classes
        </Link>
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500">
          You are not in this class.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <Link to="/student/classes" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-brand-700">
        <ArrowLeft size={16} /> Back to classes
      </Link>

      <div>
        <h1 className="text-2xl font-bold">{course}</h1>
        <p className="text-sm text-slate-500">A month opens when its fee is paid. Paid months stay open.</p>
      </div>

      <div className="space-y-4">
        {enrollment.payments.map((p) => {
          const list = lessonsOf(course, p.month);
          return (
            <section key={p.month} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 font-semibold">
                  {p.month}
                  {p.month === CURRENT_MONTH && (
                    <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-700">
                      This month
                    </span>
                  )}
                </h2>
                {p.status === "PAID" && (
                  <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700">Open</span>
                )}
                {p.status === "UNPAID" && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800">
                    <Lock size={12} />
                    Locked
                  </span>
                )}
                {p.status === "UPCOMING" && (
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                    Opens later
                  </span>
                )}
              </div>

              {p.status === "PAID" &&
                (list.length === 0 ? (
                  <p className="py-3 text-sm text-slate-500">No lessons have been added yet.</p>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {list.map((l) => (
                      <li key={l.id}>
                        <Link
                          to={`/student/lessons/${l.id}`}
                          className="flex items-center gap-3 py-3 hover:text-brand-700"
                        >
                          {done.includes(l.id) ? (
                            <CheckCircle2 size={22} className="shrink-0 text-green-600" />
                          ) : (
                            <Circle size={22} className="shrink-0 text-slate-300" />
                          )}
                          <span className="min-w-0 flex-1 truncate text-sm font-medium">{l.title}</span>
                          {l.notes.length > 0 && <FileText size={16} className="shrink-0 text-slate-400" />}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ))}

              {p.status === "UNPAID" && (
                <div className="flex items-start gap-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
                  <Lock size={18} className="mt-0.5 shrink-0" />
                  <div>
                    <p className="font-semibold">Payment needed</p>
                    <p>
                      The fee of {money(p.amount)} for {p.month} has not been recorded. Please pay at the Nenasala
                      office, and this month will open.
                    </p>
                    {list.length > 0 && (
                      <p className="mt-1 text-xs">
                        {list.length} {list.length === 1 ? "lesson is" : "lessons are"} waiting for you.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {p.status === "UPCOMING" && (
                <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
                  This month is not due yet. It will open after its fee is paid.
                </p>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
