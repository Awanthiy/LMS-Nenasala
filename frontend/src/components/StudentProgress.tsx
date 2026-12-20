import { ClipboardList, ListChecks } from "lucide-react";
import type { Student } from "../data/studentStore";
import { formatMarks, isOverdue, useAssignments } from "../data/assignmentStore";
import { useQuizzes } from "../data/quizStore";

type WithGrade = { grade?: number };

const STATUS = {
  GRADED: { label: "Marked", tone: "bg-green-50 text-green-700" },
  SUBMITTED: { label: "To mark", tone: "bg-amber-50 text-amber-800" },
  RETURNED: { label: "Sent back", tone: "bg-violet-50 text-violet-700" },
  NONE: { label: "Not submitted", tone: "bg-slate-100 text-slate-600" },
  LATE: { label: "Missed", tone: "bg-red-50 text-red-700" },
} as const;

export function StudentProgress({ student }: { student: Student }) {
  const assignments = useAssignments();
  const quizzes = useQuizzes();

  const courses = student.enrollments.map((e) => e.course);

  const mine = assignments
    .filter((a) => {
      const g = (a as WithGrade).grade;
      return courses.includes(a.course) && (!g || String(g) === String(student.grade));
    })
    .map((a) => {
      const sub = a.submissions.find((s) => s.studentId === student.id);
      const key = sub ? sub.status : isOverdue(a) ? "LATE" : "NONE";
      return { a, sub, key: key as keyof typeof STATUS };
    });

  const myQuizzes = quizzes
    .filter((q) => courses.includes(q.course) && String(q.grade) === String(student.grade))
    .map((q) => ({ q, attempt: q.attempts.find((x) => x.studentId === student.id) }));

  const marked = mine.filter((r) => r.key === "GRADED");
  const avg =
    marked.length > 0
      ? Math.round(marked.reduce((s, r) => s + ((r.sub?.marks ?? 0) / Math.max(r.a.maxMarks, 1)) * 100, 0) / marked.length)
      : null;
  const taken = myQuizzes.filter((r) => r.attempt);
  const quizAvg =
    taken.length > 0
      ? Math.round(taken.reduce((s, r) => s + (r.attempt!.score / Math.max(r.attempt!.total, 1)) * 100, 0) / taken.length)
      : null;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <h2 className="font-semibold">Assignments and quizzes</h2>

      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl bg-slate-50 p-3">
          <p className="text-xs text-slate-500">Assignments done</p>
          <p className="text-lg font-bold">
            {mine.filter((r) => r.sub).length} / {mine.length}
          </p>
        </div>
        <div className="rounded-xl bg-slate-50 p-3">
          <p className="text-xs text-slate-500">Average marks</p>
          <p className="text-lg font-bold">{avg === null ? "-" : `${avg}%`}</p>
        </div>
        <div className="rounded-xl bg-slate-50 p-3">
          <p className="text-xs text-slate-500">Quizzes taken</p>
          <p className="text-lg font-bold">
            {taken.length} / {myQuizzes.length}
          </p>
        </div>
        <div className="rounded-xl bg-slate-50 p-3">
          <p className="text-xs text-slate-500">Quiz average</p>
          <p className="text-lg font-bold">{quizAvg === null ? "-" : `${quizAvg}%`}</p>
        </div>
      </div>

      <h3 className="mb-2 mt-5 flex items-center gap-2 text-sm font-semibold">
        <ClipboardList size={16} className="text-brand-600" />
        Assignments
      </h3>
      {mine.length === 0 ? (
        <p className="text-sm text-slate-500">No assignments for this student yet.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {mine.map(({ a, sub, key }) => (
            <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5">
              <div className="min-w-0 flex-1 basis-48">
                <p className="truncate text-sm font-medium">{a.title}</p>
                <p className="text-xs text-slate-500">
                  {a.course} &middot; {a.month}
                </p>
                {sub?.comment && <p className="mt-0.5 text-xs text-slate-600">Teacher&apos;s note: {sub.comment}</p>}
              </div>
              {key === "GRADED" && (
                <span className="text-sm font-bold">
                  {formatMarks(sub?.marks ?? 0)} / {a.maxMarks}
                </span>
              )}
              <span className={`rounded-full px-3 py-1 text-xs font-medium ${STATUS[key].tone}`}>{STATUS[key].label}</span>
            </li>
          ))}
        </ul>
      )}

      <h3 className="mb-2 mt-5 flex items-center gap-2 text-sm font-semibold">
        <ListChecks size={16} className="text-brand-600" />
        Quizzes
      </h3>
      {myQuizzes.length === 0 ? (
        <p className="text-sm text-slate-500">No quizzes for this student yet.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {myQuizzes.map(({ q, attempt }) => (
            <li key={q.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5">
              <div className="min-w-0 flex-1 basis-48">
                <p className="truncate text-sm font-medium">{q.title}</p>
                <p className="text-xs text-slate-500">
                  {q.course} &middot; {q.month}
                </p>
              </div>
              {attempt ? (
                <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">
                  {attempt.score} / {attempt.total} &middot; {Math.round((attempt.score / Math.max(attempt.total, 1)) * 100)}%
                </span>
              ) : (
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">Not taken</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
