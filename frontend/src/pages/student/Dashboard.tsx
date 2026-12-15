import { Link } from "react-router-dom";
import { AlertCircle, ArrowRight, CheckCircle2, PlayCircle } from "lucide-react";
import { ClassCard } from "../../components/ClassCard";
import { useStudentContext } from "../../hooks/useStudentContext";
import { CURRENT_MONTH, fmtDateTime, thisMonthSummary } from "../../data/studentStore";
import { useNotifications } from "../../data/notificationStore";
import { isOpen, lessons, usePortal, visibleMessages } from "../../data/portalStore";

export default function StudentDashboard() {
  const student = useStudentContext();
  const messages = useNotifications();
  const portal = usePortal();

  const done = portal.done[student.id] ?? [];
  const readIds = portal.read[student.id] ?? [];
  const summary = thisMonthSummary(student);
  const visible = visibleMessages(student, messages);
  const latest = visible.slice(0, 3);
  const firstName = student.name.split(" ")[0];

  const next = lessons.find(
    (l) =>
      student.enrollments.some((e) => e.course === l.course) &&
      isOpen(student, l.course, l.month) &&
      !done.includes(l.id)
  );

  return (
    <div className="space-y-5 sm:space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-sm text-slate-500">Hello,</p>
        <h1 className="text-2xl font-bold">{firstName}</h1>
        <p className="font-mono text-xs font-semibold text-brand-700">{student.regNo}</p>

        {summary.total > 0 &&
          (summary.unpaid > 0 ? (
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <span>
                {summary.unpaid} of your {summary.total} {summary.total === 1 ? "class is" : "classes are"} not paid for{" "}
                {CURRENT_MONTH}. Please pay at the Nenasala office to keep your lessons open.
              </span>
            </div>
          ) : (
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-800">
              <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
              <span>All your classes are open for {CURRENT_MONTH}.</span>
            </div>
          ))}
      </section>

      <section>
        <h2 className="mb-3 font-semibold">Continue learning</h2>
        {next ? (
          <Link
            to={`/student/lessons/${next.id}`}
            className="flex items-center gap-4 rounded-2xl border border-brand-200 bg-brand-50 p-4 transition hover:border-brand-400 sm:p-5"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white">
              <PlayCircle size={24} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{next.title}</p>
              <p className="text-sm text-slate-600">
                {next.course} &middot; {next.month}
              </p>
            </div>
            <ArrowRight size={20} className="shrink-0 text-brand-700" />
          </Link>
        ) : (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-6 text-center text-sm text-slate-500">
            You are all caught up. New lessons will appear here.
          </p>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">My classes</h2>
          <Link to="/student/classes" className="text-sm font-medium text-brand-700 hover:underline">
            See all
          </Link>
        </div>
        {student.enrollments.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-6 text-center text-sm text-slate-500">
            You are not in any class yet. Please contact the Nenasala office.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
            {student.enrollments.map((e) => (
              <ClassCard key={e.course} student={student} course={e.course} done={done} showMonths={false} />
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">Latest messages</h2>
          <Link to="/student/messages" className="text-sm font-medium text-brand-700 hover:underline">
            See all
          </Link>
        </div>
        {latest.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-6 text-center text-sm text-slate-500">
            No messages yet.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white shadow-sm">
            {latest.map((m) => (
              <li key={m.id}>
                <Link to="/student/messages" className="flex items-start gap-3 px-4 py-3.5 hover:bg-slate-50">
                  <span
                    className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                      readIds.includes(m.id) ? "bg-transparent" : "bg-red-600"
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{m.title}</p>
                    <p className="line-clamp-1 text-sm text-slate-600">{m.message}</p>
                    <p className="mt-0.5 text-xs text-slate-400">{fmtDateTime(m.sentAt)}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
