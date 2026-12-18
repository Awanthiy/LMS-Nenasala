import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  FileText,
  Lock,
  Pencil,
  PlayCircle,
  Plus,
  Trash2,
  Unlock,
} from "lucide-react";
import { Modal } from "../../components/Modal";
import { SubjectBanner } from "../../components/SubjectArt";
import { useTeacherContext } from "../../hooks/useTeacherContext";
import { CURRENT_MONTH, MONTHS, useStudents } from "../../data/studentStore";
import { isOpen, openLessons, usePortal } from "../../data/portalStore";
import { teacherLessonStore, useTeacherLessons, type TeacherLesson } from "../../data/teacherLessonStore";

type Tab = "LESSONS" | "STUDENTS";

export default function TeacherSubjectDetail() {
  const teacher = useTeacherContext();
  const { course = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const students = useStudents();
  const all = useTeacherLessons();
  const portal = usePortal();

  const [tab, setTab] = useState<Tab>("LESSONS");
  const [removeId, setRemoveId] = useState<number | null>(null);
  const [notice, setNotice] = useState("");

  if (!teacher.classes.includes(course)) {
    return (
      <div className="space-y-4">
        <Link
          to="/teacher/subjects"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-brand-700"
        >
          <ArrowLeft size={16} /> Back to my subjects
        </Link>
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500">
          This subject is not assigned to you.
        </p>
      </div>
    );
  }

  const monthParam = params.get("month") ?? "";
  const month = MONTHS.includes(monthParam) ? monthParam : CURRENT_MONTH;
  const base = `/teacher/subjects/${encodeURIComponent(course)}`;

  const inSubject = all.filter((l) => l.course === course).slice().sort((a, b) => a.seq - b.seq);
  const monthLessons = inSubject.filter((l) => l.month === month);
  let counter = 0;
  const numbered = monthLessons.map((l) => ({ lesson: l, number: l.published ? ++counter : 0 }));

  const enrolled = students.filter((s) => s.status === "ACTIVE" && s.enrollments.some((e) => e.course === course));
  const removing = removeId !== null ? all.find((l) => l.id === removeId) : undefined;

  function togglePublish(l: TeacherLesson) {
    if (!l.published && l.videos.length === 0) {
      setNotice(`"${l.title}" needs a main video before it can be published. Open it and add one.`);
      return;
    }
    setNotice("");
    teacherLessonStore.setPublished(l.id, !l.published);
  }

  return (
    <div className="w-full space-y-5">
      <Link
        to="/teacher/subjects"
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-brand-700"
      >
        <ArrowLeft size={16} /> Back to my subjects
      </Link>

      <SubjectBanner course={course} />

      <div className="flex gap-2" role="tablist" aria-label="Subject sections">
        {(
          [
            ["LESSONS", "Lessons"],
            ["STUDENTS", `Students (${enrolled.length})`],
          ] as [Tab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              tab === key
                ? "bg-brand-600 text-white shadow-sm"
                : "border border-slate-200 bg-white text-slate-600 hover:border-brand-300"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "LESSONS" && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Months">
              {MONTHS.map((m) => {
                const count = inSubject.filter((l) => l.month === m).length;
                const active = m === month;
                return (
                  <button
                    key={m}
                    role="tab"
                    aria-selected={active}
                    onClick={() => setParams({ month: m })}
                    className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                      active
                        ? "border border-brand-500 bg-white text-brand-700 ring-1 ring-brand-500"
                        : "border border-slate-200 bg-white text-slate-600 hover:border-slate-400"
                    }`}
                  >
                    {m.split(" ")[0]}
                    <span className={`rounded-full px-1.5 text-xs ${active ? "bg-brand-50 text-brand-700" : "bg-slate-100"}`}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <Link
              to={`${base}/lessons/new?month=${encodeURIComponent(month)}`}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 sm:w-auto"
            >
              <Plus size={16} />
              Add lesson
            </Link>
          </div>

          {notice && (
            <div role="alert" className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
              {notice}
            </div>
          )}

          {numbered.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-12 text-center text-sm text-slate-500">
              No lessons in {month} yet. Press Add lesson to create the first one.
            </p>
          ) : (
            <ul className="space-y-3">
              {numbered.map(({ lesson: l, number }) => (
                <li
                  key={l.id}
                  className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${
                      l.published ? "bg-brand-50 text-brand-700" : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {l.published ? number : "D"}
                  </span>

                  <div className="min-w-0 flex-1 basis-56">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate font-semibold">{l.title}</p>
                      {l.published ? (
                        <span className="rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-medium text-green-700">
                          Published
                        </span>
                      ) : (
                        <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                          Draft
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-sm text-slate-500">{l.intro}</p>
                    <div className="mt-1.5 flex flex-wrap gap-2 text-xs font-medium">
                      <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-1 text-sky-700">
                        <PlayCircle size={13} />
                        {l.videos.length} {l.videos.length === 1 ? "video" : "videos"}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-amber-800">
                        <FileText size={13} />
                        {l.notes.length} {l.notes.length === 1 ? "tute" : "tutes"}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`${base}/lessons/${l.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
                    >
                      <Pencil size={14} />
                      Edit
                    </Link>
                    <button
                      onClick={() => togglePublish(l)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-slate-400"
                    >
                      {l.published ? <EyeOff size={14} /> : <Eye size={14} />}
                      {l.published ? "Move to draft" : "Publish"}
                    </button>
                    <button
                      onClick={() => setRemoveId(l.id)}
                      aria-label={`Delete ${l.title}`}
                      title="Delete"
                      className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {tab === "STUDENTS" && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <p className="mb-2 text-sm text-slate-500">
            Progress counts the published lessons in the months a student has paid for.
          </p>
          {enrolled.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No active students are in this subject yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {enrolled.map((s) => {
                const open = openLessons(s, course);
                const doneIds = portal.done[s.id] ?? [];
                const doneCount = open.filter((l) => doneIds.includes(l.id)).length;
                const percent = open.length > 0 ? Math.round((doneCount / open.length) * 100) : 0;
                const thisOpen = isOpen(s, course, CURRENT_MONTH);
                return (
                  <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-800">
                      {s.name.charAt(0)}
                    </div>
                    <div className="min-w-0 flex-1 basis-40">
                      <p className="truncate text-sm font-semibold">{s.name}</p>
                      <p className="text-xs text-slate-500">{s.regNo}</p>
                    </div>
                    {thisOpen ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700">
                        <Unlock size={12} />
                        {CURRENT_MONTH.split(" ")[0]} open
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800">
                        <Lock size={12} />
                        {CURRENT_MONTH.split(" ")[0]} locked
                      </span>
                    )}
                    <div className="w-full sm:w-44">
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div className="h-full rounded-full bg-brand-500" style={{ width: `${percent}%` }} />
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {open.length === 0 ? "No lessons open yet" : `${doneCount} of ${open.length} lessons done`}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      {removing && (
        <Modal title="Delete lesson" onClose={() => setRemoveId(null)}>
          <p className="text-sm text-slate-600">
            Delete <span className="font-semibold">{removing.title}</span>? Students will no longer see it. This cannot be undone.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <button
              onClick={() => setRemoveId(null)}
              className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                teacherLessonStore.remove(removing.id);
                setRemoveId(null);
              }}
              className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
            >
              Delete
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
