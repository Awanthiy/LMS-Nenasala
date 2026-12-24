import { useMyGrades } from "../../hooks/useMyGrades";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Eye, EyeOff, FileText, Pencil, PlayCircle, Plus, Trash2 } from "lucide-react";
import { SubjectArt, themeFor } from "../../components/SubjectArt";
import { useTeacherContext } from "../../hooks/useTeacherContext";
import { CURRENT_MONTH, MONTHS, useStudents } from "../../data/studentStore";
import { teacherLessonStore, useTeacherLessons } from "../../data/teacherLessonStore";

export default function TeacherLessons() {
  const teacher = useTeacherContext();
  const GRADES = useMyGrades();
  const all = useTeacherLessons();
  const students = useStudents();
  const [params, setParams] = useSearchParams();
  const [confirmId, setConfirmId] = useState<number | null>(null);

  const subject = teacher.classes[0] ?? "";
  const mine = all.filter((l) => l.course === subject);

  const gradeParam = Number(params.get("grade"));
  const firstWithLessons = GRADES.find((g) => mine.some((l) => l.grade === g));
  const grade = GRADES.includes(gradeParam) ? gradeParam : (firstWithLessons ?? GRADES[0]);
  const monthParam = params.get("month") ?? "";
  const month = MONTHS.includes(monthParam) ? monthParam : CURRENT_MONTH;

  function go(next: { grade?: number; month?: string }) {
    setParams({ grade: String(next.grade ?? grade), month: next.month ?? month }, { replace: true });
    setConfirmId(null);
  }

  if (!subject) {
    return (
      <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500">
        No subject is assigned to you yet. Please contact the Nenasala office.
      </p>
    );
  }

  const theme = themeFor(subject);
  const inGrade = mine.filter((l) => l.grade === grade);
  const publishedCount = inGrade.filter((l) => l.published).length;
  const draftCount = inGrade.length - publishedCount;
  const gradeStudents = students.filter(
    (s) => s.status === "ACTIVE" && s.grade === grade && s.enrollments.some((e) => e.course === subject)
  ).length;

  const lessons = inGrade.filter((l) => l.month === month).slice().sort((a, b) => a.seq - b.seq);
  const newLink = `/teacher/subjects/${encodeURIComponent(subject)}/lessons/new?grade=${grade}&month=${encodeURIComponent(month)}`;

  return (
    <div className="w-full space-y-5">
      <div
        className={`relative flex min-h-[130px] items-end overflow-hidden rounded-3xl border p-5 sm:p-6 ${theme.card}`}
      >
        <SubjectArt
          course={subject}
          className="pointer-events-none absolute -right-2 -top-1 h-24 w-32 sm:h-36 sm:w-52"
        />
        <div className="relative">
          <span className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${theme.badge}`}>Grade {grade}</span>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">{subject} lessons</h1>
          <p className="text-sm text-slate-600">
            {inGrade.length} {inGrade.length === 1 ? "lesson" : "lessons"} &middot; {publishedCount} published &middot;{" "}
            {draftCount} {draftCount === 1 ? "draft" : "drafts"} &middot; {gradeStudents}{" "}
            {gradeStudents === 1 ? "student" : "students"}
          </p>
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-semibold text-slate-700">Pick a grade</p>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Grades">
          {GRADES.map((g) => {
            const active = g === grade;
            const count = mine.filter((l) => l.grade === g).length;
            return (
              <button
                key={g}
                role="tab"
                aria-selected={active}
                onClick={() => go({ grade: g })}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition ${
                  active
                    ? "bg-brand-600 text-white shadow-sm"
                    : "border border-slate-200 bg-white text-slate-600 hover:border-brand-300"
                }`}
              >
                Grade {g}
                {count > 0 && (
                  <span
                    className={`rounded-full px-1.5 text-[11px] ${active ? "bg-white/25 text-white" : "bg-slate-100 text-slate-500"}`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-2 text-sm font-semibold text-slate-700">Pick a month</p>
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Months">
            {MONTHS.map((m) => {
              const active = m === month;
              const count = inGrade.filter((l) => l.month === m).length;
              return (
                <button
                  key={m}
                  role="tab"
                  aria-selected={active}
                  onClick={() => go({ month: m })}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition ${
                    active
                      ? "bg-brand-600 text-white shadow-sm"
                      : "border border-slate-200 bg-white text-slate-600 hover:border-brand-300"
                  }`}
                >
                  {m.split(" ")[0]}
                  {count > 0 && (
                    <span
                      className={`rounded-full px-1.5 text-[11px] ${active ? "bg-white/25 text-white" : "bg-slate-100 text-slate-500"}`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <Link
          to={newLink}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700"
        >
          <Plus size={17} />
          Add lesson
        </Link>
      </div>

      <section>
        <h2 className="mb-3 text-lg font-bold">
          {month} <span className="text-sm font-normal text-slate-500">&middot; Grade {grade}</span>
        </h2>

        {lessons.length === 0 && (
          <p className="mb-3 text-sm text-slate-500">
            No lessons for Grade {grade} in {month} yet.
          </p>
        )}

        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {lessons.map((l, i) => {
            const editLink = `/teacher/subjects/${encodeURIComponent(subject)}/lessons/${l.id}`;
            return (
              <li
                key={l.id}
                className={`flex flex-col rounded-3xl border p-4 shadow-sm transition hover:shadow-md sm:p-5 ${
                  l.published ? "border-slate-200 bg-white" : "border-dashed border-amber-300 bg-amber-50/40"
                }`}
              >
                <Link to={editLink} className="flex flex-1 flex-col">
                  <div className="flex items-start gap-3">
                    <span
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-lg font-bold ${theme.badge}`}
                    >
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Lesson {i + 1}</p>
                      <h3 className="font-bold leading-snug">{l.title}</h3>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        l.published ? "bg-green-50 text-green-700" : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {l.published ? "Published" : "Draft"}
                    </span>
                  </div>

                  <p className="mt-3 line-clamp-2 text-sm text-slate-600">{l.intro}</p>

                  <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-medium">
                    <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-1 text-sky-700">
                      <PlayCircle size={13} />
                      {l.videos.length} {l.videos.length === 1 ? "video" : "videos"}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-amber-800">
                      <FileText size={13} />
                      {l.notes.length} {l.notes.length === 1 ? "tute" : "tutes"}
                    </span>
                  </div>
                </Link>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                  {confirmId === l.id ? (
                    <div className="flex w-full flex-wrap items-center gap-2 text-xs">
                      <span className="font-medium text-red-700">Delete this lesson?</span>
                      <button
                        onClick={() => {
                          teacherLessonStore.remove(l.id);
                          setConfirmId(null);
                        }}
                        className="rounded-lg bg-red-600 px-3 py-1.5 font-semibold text-white hover:bg-red-700"
                      >
                        Yes, delete
                      </button>
                      <button
                        onClick={() => setConfirmId(null)}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <>
                      <Link
                        to={editLink}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Pencil size={14} />
                        Edit
                      </Link>
                      <button
                        onClick={() => teacherLessonStore.setPublished(l.id, !l.published)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                          l.published
                            ? "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                            : "bg-brand-600 text-white hover:bg-brand-700"
                        }`}
                      >
                        {l.published ? <EyeOff size={14} /> : <Eye size={14} />}
                        {l.published ? "Unpublish" : "Publish"}
                      </button>
                      <button
                        onClick={() => setConfirmId(l.id)}
                        aria-label={`Delete ${l.title}`}
                        className="ml-auto rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 size={16} />
                      </button>
                    </>
                  )}
                </div>
              </li>
            );
          })}

          <li>
            <Link
              to={newLink}
              className="flex h-full min-h-[190px] flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-slate-300 bg-white/60 p-5 text-sm font-semibold text-slate-500 transition hover:border-brand-400 hover:bg-brand-50 hover:text-brand-700"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100">
                <Plus size={20} />
              </span>
              Add a lesson
            </Link>
          </li>
        </ul>
      </section>
    </div>
  );
}
