import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, ClipboardCheck, FilePenLine, AlertCircle } from "lucide-react";
import { useTeacherContext } from "../../hooks/useTeacherContext";
import { GRADES, useStudents } from "../../data/studentStore";
import { useTeacherLessons } from "../../data/teacherLessonStore";
import { toMarkCount, useAssignments } from "../../data/assignmentStore";

const GRADE_STYLES = [
  { card: "border-sky-200 bg-sky-50", num: "text-sky-200" },
  { card: "border-emerald-200 bg-emerald-50", num: "text-emerald-200" },
  { card: "border-amber-200 bg-amber-50", num: "text-amber-200" },
  { card: "border-rose-200 bg-rose-50", num: "text-rose-200" },
  { card: "border-violet-200 bg-violet-50", num: "text-violet-200" },
  { card: "border-orange-200 bg-orange-50", num: "text-orange-200" },
  { card: "border-teal-200 bg-teal-50", num: "text-teal-200" },
];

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

export default function TeacherDashboard() {
  const teacher = useTeacherContext();
  const students = useStudents();
  const all = useTeacherLessons();
  const assignments = useAssignments();

  const subject = teacher.classes[0] ?? "";

  const mine = all.filter((l) => l.course === subject);
  const published = mine.filter((l) => l.published);
  const drafts = mine.filter((l) => !l.published);
  const toMark = subject ? toMarkCount(assignments, [subject]) : 0;

  const myStudents = students.filter(
    (s) => s.status === "ACTIVE" && s.enrollments.some((e) => e.course === subject)
  );

  function gradeInfo(g: number) {
    const list = myStudents.filter((s) => s.grade === g);
    const waiting = assignments
      .filter((a) => a.course === subject)
      .reduce(
        (sum, a) =>
          sum + a.submissions.filter((sub) => sub.status === "SUBMITTED" && list.some((s) => s.id === sub.studentId)).length,
        0
      );
    return { count: list.length, waiting };
  }

  if (!subject) {
    return (
      <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500">
        No subject is assigned to you yet. Please contact the Nenasala office.
      </p>
    );
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      <section className="relative overflow-hidden rounded-3xl border border-brand-100 bg-gradient-to-br from-brand-50 via-white to-amber-50 p-4 sm:p-5">
        <HeroArt />
        <div className="relative max-w-2xl">
          <h1 className="text-2xl font-bold sm:text-3xl">
            {greeting()}, {teacher.name.split(" ")[0]}
          </h1>

          {toMark > 0 ? (
            <p className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <span>
                {toMark} {toMark === 1 ? "submission is" : "submissions are"} waiting to be marked in your {subject} classes.
              </span>
            </p>
          ) : (
            <p className="mt-1.5 flex items-center gap-2 text-sm text-green-800">
              <CheckCircle2 size={18} className="shrink-0" />
              Everything is marked. Great work!
            </p>
          )}

          {toMark > 0 && (
            <Link
              to="/teacher/assignments"
              className="mt-3 inline-flex max-w-full items-center gap-3 rounded-2xl bg-brand-600 px-5 py-3 text-white shadow-sm transition hover:bg-brand-700"
            >
              <ClipboardCheck size={22} className="shrink-0" />
              <span className="min-w-0 text-left leading-tight">
                <span className="block text-xs text-white/80">Start marking</span>
                <span className="block truncate text-sm font-semibold">
                  {toMark} {toMark === 1 ? "submission" : "submissions"} &middot; {subject}
                </span>
              </span>
              <ArrowRight size={18} className="shrink-0" />
            </Link>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_460px] lg:gap-10">
        <section className="min-w-0">
          <div className="mb-4 flex items-baseline justify-between gap-3">
            <h2 className="text-lg font-bold">My grades</h2>
            <span className="text-sm text-slate-500">
              {subject} &middot; {published.length} lessons published
            </span>
          </div>

          <div className="grid max-w-5xl grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-4">
            {GRADES.map((g, i) => {
              const { count, waiting } = gradeInfo(g);
              const style = GRADE_STYLES[i % GRADE_STYLES.length];
              return (
                <Link
                  key={g}
                  to={`/teacher/subjects/${encodeURIComponent(subject)}`}
                  className={`group relative flex min-h-[150px] flex-col justify-end overflow-hidden rounded-3xl border p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${style.card} ${
                    count === 0 ? "opacity-70" : ""
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute -right-1 -top-3 select-none text-[110px] font-black leading-none ${style.num}`}
                  >
                    {g}
                  </span>
                  {waiting > 0 && (
                    <span className="absolute left-4 top-4 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-900 shadow-sm">
                      {waiting} to mark
                    </span>
                  )}
                  <div className="relative">
                    <h3 className="text-xl font-bold text-slate-900">Grade {g}</h3>
                    <p className="text-sm text-slate-600">
                      {count === 0 ? "No students yet" : `${count} ${count === 1 ? "student" : "students"}`}
                    </p>
                    <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-slate-700">
                      Manage lessons
                      <ArrowRight size={14} className="transition group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <aside className="min-w-0 space-y-6 lg:border-l lg:border-slate-200 lg:pl-8">
          <section>
            <h2 className="mb-1 text-lg font-bold">Drafts to finish</h2>
            {drafts.length === 0 ? (
              <p className="text-sm text-slate-500">No drafts. All your lessons are published.</p>
            ) : (
              <>
                <p className="text-xs text-slate-500">Students cannot see these until you publish them.</p>
                <ul className="mt-2 divide-y divide-slate-100">
                  {drafts.map((l) => (
                    <li key={l.id}>
                      <Link
                        to={`/teacher/subjects/${encodeURIComponent(l.course)}/lessons/${l.id}`}
                        className="flex items-center gap-3 py-3 hover:text-brand-700"
                      >
                        <FilePenLine size={17} className="shrink-0 text-amber-600" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">{l.title}</span>
                          <span className="block text-xs text-slate-500">
                            {l.course} &middot; {l.month}
                          </span>
                        </span>
                        <ArrowRight size={15} className="shrink-0 text-slate-400" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>

          <section>
            <h2 className="mb-1 text-lg font-bold">My students</h2>
            {myStudents.length === 0 ? (
              <p className="text-sm text-slate-500">No students yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {myStudents.slice(0, 6).map((s) => (
                  <li key={s.id} className="flex items-center gap-3 py-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-800">
                      {s.name.charAt(0)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{s.name}</span>
                      <span className="block truncate text-xs text-slate-500">Grade {s.grade}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {myStudents.length > 6 && <p className="mt-2 text-xs text-slate-500">and {myStudents.length - 6} more</p>}
          </section>
        </aside>
      </div>
    </div>
  );
}
