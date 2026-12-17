import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileText,
  Lock,
  PlayCircle,
  Sparkles,
  Trophy,
  Unlock,
} from "lucide-react";
import { useStudentContext } from "../../hooks/useStudentContext";
import { SubjectBanner, themeFor } from "../../components/SubjectArt";
import { CURRENT_MONTH, money } from "../../data/studentStore";
import { lessonsOf, usePortal, type Lesson } from "../../data/portalStore";

function LessonCard({ lesson, done, badge }: { lesson: Lesson; done: boolean; badge: string }) {
  return (
    <Link
      to={`/student/lessons/${lesson.id}`}
      className={`group flex flex-col rounded-3xl border p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-5 ${
        done ? "border-green-200 bg-green-50/50" : "border-slate-200 bg-white hover:border-brand-300"
      }`}
    >
      <div className="flex items-start gap-3">
        <span
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-lg font-bold ${badge}`}
        >
          {lesson.number}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Lesson {lesson.number}</p>
          <h3 className="font-bold leading-snug">{lesson.title}</h3>
        </div>
        {done ? (
          <CheckCircle2 size={26} className="shrink-0 text-green-600" />
        ) : (
          <span className="h-6 w-6 shrink-0 rounded-full border-2 border-dashed border-slate-300" />
        )}
      </div>

      <p className="mt-3 line-clamp-2 text-sm text-slate-600">{lesson.intro}</p>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-medium">
        <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-1 text-sky-700">
          <PlayCircle size={13} />
          {lesson.videos.length} {lesson.videos.length === 1 ? "video" : "videos"}
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-amber-800">
          <FileText size={13} />
          {lesson.notes.length} {lesson.notes.length === 1 ? "tute" : "tutes"}
        </span>
        <span className="ml-auto inline-flex items-center gap-1 text-brand-700">
          {done ? "Review" : "Start"}
          <ArrowRight size={14} className="transition group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
}

export default function StudentClassDetail() {
  const student = useStudentContext();
  const { course = "" } = useParams();
  const done = usePortal().done[student.id] ?? [];

  const enrollment = student.enrollments.find((e) => e.course === course);
  const startMonth = enrollment?.payments.some((p) => p.month === CURRENT_MONTH)
    ? CURRENT_MONTH
    : (enrollment?.payments[0]?.month ?? "");
  const [selected, setSelected] = useState(startMonth);

  if (!enrollment) {
    return (
      <div className="space-y-4">
        <Link
          to="/student/classes"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-brand-700"
        >
          <ArrowLeft size={16} /> Back to subjects
        </Link>
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500">
          You are not in this subject.
        </p>
      </div>
    );
  }

  const theme = themeFor(course);
  const openLessonsList = enrollment.payments
    .filter((p) => p.status === "PAID")
    .flatMap((p) => lessonsOf(course, p.month));
  const doneCount = openLessonsList.filter((l) => done.includes(l.id)).length;
  const percent = openLessonsList.length > 0 ? Math.round((doneCount / openLessonsList.length) * 100) : 0;

  const payment = enrollment.payments.find((p) => p.month === selected) ?? enrollment.payments[0];
  const monthLessons = payment ? lessonsOf(course, payment.month) : [];
  const monthDone = monthLessons.filter((l) => done.includes(l.id)).length;
  const allDone = monthLessons.length > 0 && monthDone === monthLessons.length;

  return (
    <div className="space-y-5">
      <Link
        to="/student/classes"
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-brand-700"
      >
        <ArrowLeft size={16} /> Back to subjects
      </Link>

      <SubjectBanner course={course} />

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        {openLessonsList.length === 0 ? (
          <p className="text-sm text-slate-600">
            Your lessons will show up here as soon as a month is open. Ask your parent to pay the fee at the Nenasala
            office.
          </p>
        ) : (
          <>
            <div className="flex items-center justify-between gap-3">
              <p className="font-semibold">
                You finished {doneCount} of {openLessonsList.length}{" "}
                {openLessonsList.length === 1 ? "lesson" : "lessons"}
              </p>
              <span className="text-sm font-semibold text-slate-500">{percent}%</span>
            </div>
            <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-100">
              <div className={`h-full rounded-full transition-all ${theme.bar}`} style={{ width: `${percent}%` }} />
            </div>
            <p className="mt-2 text-sm text-slate-500">
              {percent === 100 ? "Wow, you finished everything that is open. Amazing!" : "Keep going, you are doing great!"}
            </p>
          </>
        )}
      </section>

      <div>
        <p className="mb-2 text-sm font-semibold text-slate-700">Pick a month</p>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Months">
          {enrollment.payments.map((p) => {
            const active = p.month === payment?.month;
            const open = p.status === "PAID";
            return (
              <button
                key={p.month}
                role="tab"
                aria-selected={active}
                onClick={() => setSelected(p.month)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition ${
                  active
                    ? "bg-brand-600 text-white shadow-sm"
                    : "border border-slate-200 bg-white text-slate-600 hover:border-brand-300"
                }`}
              >
                {open ? <Unlock size={15} /> : <Lock size={15} />}
                {p.month.split(" ")[0]}
              </button>
            );
          })}
        </div>
      </div>

      {payment && (
        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold">{payment.month}</h2>
            {payment.status === "PAID" && monthLessons.length > 0 &&
              (allDone ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-900">
                  <Trophy size={15} />
                  All done! Great job!
                </span>
              ) : (
                <span className="text-sm text-slate-500">
                  {monthDone} of {monthLessons.length} done
                </span>
              ))}
          </div>

          {payment.status === "PAID" &&
            (monthLessons.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500">
                No lessons yet. Your teacher will add some soon!
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {monthLessons.map((l) => (
                  <LessonCard key={l.id} lesson={l} done={done.includes(l.id)} badge={theme.badge} />
                ))}
              </div>
            ))}

          {payment.status === "UNPAID" && (
            <div className="rounded-3xl border border-amber-200 bg-amber-50 p-6 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-800">
                <Lock size={26} />
              </div>
              <h3 className="mt-3 text-lg font-bold text-amber-950">This month is locked</h3>
              <p className="mx-auto mt-1 max-w-md text-sm text-amber-900">
                Ask your parent to pay the fee of {money(payment.amount)} at the Nenasala office, and your lessons will
                open!
              </p>
              {monthLessons.length > 0 && (
                <p className="mt-2 text-sm font-medium text-amber-900">
                  {monthLessons.length} {monthLessons.length === 1 ? "lesson is" : "lessons are"} waiting for you.
                </p>
              )}
            </div>
          )}

          {payment.status === "UPCOMING" && (
            <div className="rounded-3xl border border-slate-200 bg-white p-6 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                <Sparkles size={26} />
              </div>
              <h3 className="mt-3 text-lg font-bold">Coming soon</h3>
              <p className="mt-1 text-sm text-slate-600">This month starts later. Come back soon!</p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}


