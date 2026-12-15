import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, CheckCircle2, Download, FileText, Lock } from "lucide-react";
import { YouTubePlayer } from "../../components/YouTubePlayer";
import { useStudentContext } from "../../hooks/useStudentContext";
import { getLesson, isOpen, lessons, portalStore, usePortal } from "../../data/portalStore";

function Back({ to, label }: { to: string; label: string }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-brand-700">
      <ArrowLeft size={16} /> {label}
    </Link>
  );
}

export default function StudentLesson() {
  const student = useStudentContext();
  const { id } = useParams();
  const portal = usePortal();
  const [notice, setNotice] = useState(false);

  const lesson = getLesson(Number(id));
  const enrolled = lesson ? student.enrollments.some((e) => e.course === lesson.course) : false;

  if (!lesson || !enrolled) {
    return (
      <div className="space-y-4">
        <Back to="/student/classes" label="Back to classes" />
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500">
          This lesson was not found.
        </p>
      </div>
    );
  }

  const classLink = `/student/classes/${encodeURIComponent(lesson.course)}`;

  // The locked page below never uses the video or the notes of the lesson.
  if (!isOpen(student, lesson.course, lesson.month)) {
    return (
      <div className="space-y-4">
        <Back to={classLink} label={`Back to ${lesson.course}`} />
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-800">
            <Lock size={26} />
          </div>
          <h1 className="mt-4 text-lg font-semibold text-amber-950">This lesson is locked</h1>
          <p className="mt-1 text-sm text-amber-900">
            {lesson.month} for {lesson.course} is not paid yet. Please pay at the Nenasala office, and the lesson will open.
          </p>
        </div>
      </div>
    );
  }

  const done = (portal.done[student.id] ?? []).includes(lesson.id);
  const siblings = lessons.filter((l) => l.course === lesson.course && isOpen(student, l.course, l.month));
  const index = siblings.findIndex((l) => l.id === lesson.id);
  const prev = index > 0 ? siblings[index - 1] : undefined;
  const next = index >= 0 && index < siblings.length - 1 ? siblings[index + 1] : undefined;

  return (
    <div className="space-y-5">
      <Back to={classLink} label={`Back to ${lesson.course}`} />

      <div>
        <p className="text-sm text-slate-500">
          {lesson.course} &middot; {lesson.month}
        </p>
        <h1 className="text-2xl font-bold">{lesson.title}</h1>
      </div>

      <YouTubePlayer videoId={lesson.videoId} title={lesson.title} />

      <p className="text-sm text-slate-700">{lesson.description}</p>

      <button
        onClick={() => portalStore.toggleDone(student.id, lesson.id)}
        className={`flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-base font-semibold transition sm:w-auto ${
          done
            ? "border border-green-300 bg-green-50 text-green-800 hover:bg-green-100"
            : "bg-brand-600 text-white hover:bg-brand-700"
        }`}
      >
        <CheckCircle2 size={20} />
        {done ? "Done (tap to undo)" : "Mark as done"}
      </button>

      {lesson.notes.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <h2 className="mb-2 font-semibold">Notes</h2>
          <ul className="divide-y divide-slate-100">
            {lesson.notes.map((n) => (
              <li key={n} className="flex items-center gap-3 py-3">
                <FileText size={20} className="shrink-0 text-brand-600" />
                <span className="min-w-0 flex-1 truncate text-sm">{n}</span>
                <button
                  onClick={() => setNotice(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-brand-300 hover:bg-brand-50"
                >
                  <Download size={14} />
                  Download
                </button>
              </li>
            ))}
          </ul>
          {notice && (
            <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
              These are sample notes. Downloads will work once file storage is connected.
            </p>
          )}
        </section>
      )}

      <div className="grid grid-cols-2 gap-3">
        {prev ? (
          <Link
            to={`/student/lessons/${prev.id}`}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium hover:border-brand-300"
          >
            <ArrowLeft size={16} className="shrink-0" />
            <span className="truncate">{prev.title}</span>
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link
            to={`/student/lessons/${next.id}`}
            className="flex items-center justify-end gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium hover:border-brand-300"
          >
            <span className="truncate">{next.title}</span>
            <ArrowRight size={16} className="shrink-0" />
          </Link>
        ) : (
          <span />
        )}
      </div>
    </div>
  );
}
