import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  GraduationCap,
  PlayCircle,
} from "lucide-react";
import { ClassCard } from "../../components/ClassCard";
import { MessagesPanel } from "../../components/MessagesPanel";
import { useStudentContext } from "../../hooks/useStudentContext";
import { CURRENT_MONTH, money, thisMonthSummary } from "../../data/studentStore";
import { isOpen, lessons, usePortal } from "../../data/portalStore";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function HeroArt() {
  return (
    <svg
      viewBox="0 0 200 160"
      className="pointer-events-none absolute -right-4 top-0 hidden h-full w-64 sm:block"
      aria-hidden="true"
    >
      <circle cx="140" cy="62" r="68" className="fill-brand-100" />
      <circle cx="52" cy="122" r="38" className="fill-amber-100" />
      <circle cx="172" cy="132" r="20" className="fill-rose-100" />
      <path d="M150 54 L184 69 L150 84 L116 69 Z" className="fill-brand-500" />
      <path d="M132 79 V98 Q150 110 168 98 V79 L150 87 Z" className="fill-brand-600" />
      <path d="M184 69 V92" className="stroke-amber-500" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="184" cy="97" r="4.5" className="fill-amber-500" />
    </svg>
  );
}

export default function StudentDashboard() {
  const student = useStudentContext();
  const portal = usePortal();

  const done = portal.done[student.id] ?? [];
  const summary = thisMonthSummary(student);
  const firstName = student.name.split(" ")[0];

  const next = lessons.find(
    (l) =>
      student.enrollments.some((e) => e.course === l.course) &&
      isOpen(student, l.course, l.month) &&
      !done.includes(l.id)
  );

  const dueNow = student.enrollments.reduce((sum, e) => {
    const p = e.payments.find((x) => x.month === CURRENT_MONTH && x.status === "UNPAID");
    return sum + (p ? p.amount : 0);
  }, 0);

  const chip =
    "inline-flex items-center gap-1.5 rounded-full border bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm";

  return (
    <div className="space-y-6 sm:space-y-8">
      <section className="relative overflow-hidden rounded-3xl border border-amber-100 bg-gradient-to-r from-amber-50 via-white to-sky-50 p-6 sm:p-8">
        <HeroArt />
        <div className="relative max-w-2xl">
          <p className="flex items-center gap-1.5 text-sm font-medium text-brand-700">
            <CalendarDays size={15} />
            {new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-4xl">
            {greeting()}, {firstName}
          </h1>

          {summary.total === 0 ? (
            <p className="mt-1.5 text-sm text-slate-600">You are not in any subject yet.</p>
          ) : summary.unpaid > 0 ? (
            <p className="mt-1.5 flex items-start gap-2 text-sm text-amber-900">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <span>
                {summary.unpaid} of your {summary.total} {summary.total === 1 ? "subject is" : "subjects are"} not paid for {CURRENT_MONTH} ({money(dueNow)}). Please ask your parent to pay at the Nenasala office.{" "}
                <Link to="/student/profile" className="font-semibold underline">
                  View fees
                </Link>
              </span>
            </p>
          ) : (
            <p className="mt-1.5 flex items-center gap-2 text-sm text-green-800">
              <CheckCircle2 size={18} className="shrink-0" />
              All your subjects are open for {CURRENT_MONTH}.
            </p>
          )}

          {summary.total > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              <span className={`${chip} border-amber-200`}>
                <GraduationCap size={14} className="text-amber-500" />
                Grade {student.grade}
              </span>
              <span className={`${chip} border-sky-200`}>
                <BookOpen size={14} className="text-sky-500" />
                {student.enrollments.length} {student.enrollments.length === 1 ? "subject" : "subjects"}
              </span>
              <span className={`${chip} border-emerald-200`}>
                <CheckCircle2 size={14} className="text-emerald-500" />
                {done.length} {done.length === 1 ? "lesson" : "lessons"} finished
              </span>
            </div>
          )}

          {next ? (
            <Link
              to={`/student/lessons/${next.id}`}
              className="mt-4 inline-flex max-w-full items-center gap-3 rounded-2xl bg-brand-600 px-5 py-3 text-white shadow-sm transition hover:bg-brand-700"
            >
              <PlayCircle size={22} className="shrink-0" />
              <span className="min-w-0 text-left leading-tight">
                <span className="block text-xs text-white/80">Continue learning</span>
                <span className="block truncate text-sm font-semibold">
                  {next.title} &middot; {next.course}
                </span>
              </span>
              <ArrowRight size={18} className="shrink-0" />
            </Link>
          ) : (
            summary.total > 0 && <p className="mt-4 text-sm font-medium text-slate-700">You are all caught up.</p>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-10">
        <section className="min-w-0">
          <div className="mb-4 flex items-baseline justify-between gap-3">
            <h2 className="text-lg font-bold">My classes</h2>
            <Link to="/student/classes" className="text-sm font-medium text-brand-700 hover:underline">
              See all
            </Link>
          </div>

          {student.enrollments.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              You are not in any subject yet. Please contact the Nenasala office.
            </p>
          ) : (
            <div className="grid max-w-5xl grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-4">
              {student.enrollments.map((e) => (
                <ClassCard key={e.course} student={student} course={e.course} done={done} showMonths={false} />
              ))}
            </div>
          )}
        </section>

        <div className="hidden md:contents"><MessagesPanel student={student} /></div>
      </div>
    </div>
  );
}