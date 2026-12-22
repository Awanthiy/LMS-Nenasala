import { AssignmentCard } from "../../components/AssignmentCard";
import { QuizCard } from "../../components/QuizCard";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  FileText,
  Lock,
  PlayCircle,
  Sparkles,
  Star,
} from "lucide-react";
import { YouTubePlayer } from "../../components/YouTubePlayer";
import { SubjectArt, themeFor } from "../../components/SubjectArt";
import { useStudentContext } from "../../hooks/useStudentContext";
import {
  getLesson,
  isOpen,
  lessons,
  lessonsOf,
  portalStore,
  usePortal,
  type Lesson,
} from "../../data/portalStore";

function Back({ to, label }: { to: string; label: string }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-brand-700">
      <ArrowLeft size={16} /> {label}
    </Link>
  );
}

function LessonContent({ lesson, classLink }: { lesson: Lesson; classLink: string }) {
  const student = useStudentContext();
  const portal = usePortal();
  const [videoIndex, setVideoIndex] = useState(0);
  const [notice, setNotice] = useState(false);

  const theme = themeFor(lesson.course);
  const doneIds = portal.done[student.id] ?? [];
  const done = doneIds.includes(lesson.id);
  const siblings = lessons.filter((l) => l.course === lesson.course && isOpen(student, l.course, l.month));
  const index = siblings.findIndex((l) => l.id === lesson.id);
  const prev = index > 0 ? siblings[index - 1] : undefined;
  const next = index >= 0 && index < siblings.length - 1 ? siblings[index + 1] : undefined;
  const monthLessons = lessonsOf(lesson.course, lesson.month);
  const video = lesson.videos[videoIndex] ?? lesson.videos[0];

  return (
    <div className="space-y-5">
      <Back to={classLink} label={`Back to ${lesson.course}`} />

      <div className={`relative flex min-h-[130px] items-end overflow-hidden rounded-3xl border p-5 sm:p-6 ${theme.card}`}>
        <SubjectArt course={lesson.course} className="pointer-events-none absolute -right-2 -top-1 h-24 w-32 sm:h-36 sm:w-52" />
        <div className="relative">
          <span className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${theme.badge}`}>
            Lesson {lesson.number}
          </span>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">{lesson.title}</h1>
          <p className="text-sm text-slate-600">
            {lesson.course} &middot; {lesson.month}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3 lg:items-start">
        <div className="min-w-0 space-y-5 lg:col-span-2">
          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="flex items-center gap-2 font-bold">
              <Sparkles size={18} className="text-brand-600" />
              About this lesson
            </h2>
            <p className="mt-2 text-sm text-slate-700">{lesson.intro}</p>

            <p className="mt-4 text-sm font-semibold">You will learn</p>
            <ul className="mt-2 space-y-2">
              {lesson.goals.map((g) => (
                <li key={g} className="flex items-start gap-2 text-sm text-slate-700">
                  <Star size={17} className="mt-0.5 shrink-0 fill-amber-300 text-amber-500" />
                  {g}
                </li>
              ))}
            </ul>
          </section>

          <section className="space-y-3">
            {video ? (
              <>
                <YouTubePlayer key={video.videoId + videoIndex} videoId={video.videoId} title={video.title} />
                <p className="flex items-center gap-2 text-sm font-semibold">
                  <PlayCircle size={18} className="text-brand-600" />
                  Now playing: {video.title}
                </p>
              </>
            ) : (
              <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500">
                The video will be added soon.
              </p>
            )}
          </section>

          {lesson.notes.length > 0 && (
            <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="flex items-center gap-2 font-bold">
                <FileText size={18} className="text-amber-600" />
                Tute
              </h2>
              <p className="text-sm text-slate-500">Read the tute to remember what you learned.</p>
              <ul className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">
                {lesson.notes.map((n) => (
                  <li
                    key={n.title}
                    className="flex items-center gap-3 rounded-2xl border border-amber-100 bg-amber-50/60 p-3"
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                      <FileText size={20} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{n.title}</p>
                      <p className="text-xs text-slate-500">
                        {n.pages} {n.pages === 1 ? "page" : "pages"}
                      </p>
                    </div>
                    <button
                      onClick={() => (n.fileUrl ? window.open(n.fileUrl, "_blank", "noopener") : setNotice(true))}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-white px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                    >
                      <Download size={14} />
                      Download
                    </button>
                  </li>
                ))}
              </ul>
              {notice && (
                <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                  These are sample tutes. Downloads will work once file storage is connected.
                </p>
              )}
            </section>
          )}

          {lesson.videos.length > 1 && (
            <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="flex items-center gap-2 font-bold">
                <PlayCircle size={18} className="text-sky-600" />
                More videos to explore
              </h2>
              <p className="text-sm text-slate-500">Tap a video and it plays above.</p>
              <ul className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">
                {lesson.videos.map((v, i) => {
                  const active = i === videoIndex;
                  return (
                    <li key={v.title}>
                      <button
                        onClick={() => {
                          setVideoIndex(i);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        aria-pressed={active}
                        className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition ${
                          active
                            ? "border-sky-300 bg-sky-50"
                            : "border-slate-200 hover:border-sky-300 hover:bg-sky-50/50"
                        }`}
                      >
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
                          <PlayCircle size={22} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">{v.title}</span>
                          <span className="block text-xs text-slate-500">
                            {active ? "Playing now" : `${v.minutes} min`}
                            {i === 0 ? " \u00B7 Main lesson" : ""}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>

        <aside className="min-w-0 space-y-4 lg:sticky lg:top-20">
          {done ? (
            <div className="flex items-center gap-3 rounded-3xl border border-green-200 bg-green-50 p-5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-700">
                <CheckCircle2 size={26} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-bold text-green-900">Great job! You finished this lesson.</p>
                <button
                  onClick={() => portalStore.toggleDone(student.id, lesson.id)}
                  className="text-xs font-medium text-green-800 underline"
                >
                  Undo
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => portalStore.toggleDone(student.id, lesson.id)}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brand-600 px-5 py-4 text-base font-bold text-white shadow-sm transition hover:bg-brand-700"
            >
              <Sparkles size={20} />
              I finished this lesson!
            </button>
          )}

          <div className="grid grid-cols-1 gap-3">
            {next && (
              <Link
                to={`/student/lessons/${next.id}`}
                className="flex items-center justify-between gap-3 rounded-2xl bg-brand-50 px-4 py-3 ring-1 ring-brand-200 hover:ring-brand-400"
              >
                <span className="min-w-0 leading-tight">
                  <span className="block text-xs text-brand-700">Next up</span>
                  <span className="block truncate text-sm font-bold">{next.title}</span>
                </span>
                <ArrowRight size={18} className="shrink-0 text-brand-700" />
              </Link>
            )}
            {prev && (
              <Link
                to={`/student/lessons/${prev.id}`}
                className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 hover:border-brand-300"
              >
                <ArrowLeft size={18} className="shrink-0 text-slate-500" />
                <span className="min-w-0 leading-tight">
                  <span className="block text-xs text-slate-500">Before</span>
                  <span className="block truncate text-sm font-semibold">{prev.title}</span>
                </span>
              </Link>
            )}
          </div>

          <AssignmentCard student={student} course={lesson.course} month={lesson.month} />

          <QuizCard student={student} course={lesson.course} month={lesson.month} />

          <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="mb-2 font-bold">{lesson.month}</h2>
            <ul className="space-y-1">
              {monthLessons.map((l) => {
                const current = l.id === lesson.id;
                return (
                  <li key={l.id}>
                    <Link
                      to={`/student/lessons/${l.id}`}
                      aria-current={current ? "page" : undefined}
                      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
                        current ? `${theme.card} font-semibold` : "hover:bg-slate-50"
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${theme.badge}`}
                      >
                        {l.number}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{l.title}</span>
                      {doneIds.includes(l.id) && <CheckCircle2 size={18} className="shrink-0 text-green-600" />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}

export default function StudentLesson() {
  const student = useStudentContext();
  const { id } = useParams();

  const lesson = getLesson(Number(id));
  const enrolled = lesson ? student.enrollments.some((e) => e.course === lesson.course) : false;

  if (!lesson || !enrolled) {
    return (
      <div className="space-y-4">
        <Back to="/student/classes" label="Back to subjects" />
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500">
          We could not find this lesson.
        </p>
      </div>
    );
  }

  const classLink = `/student/classes/${encodeURIComponent(lesson.course)}`;

  // The locked page below never uses the videos or the tutes of the lesson.
  if (!isOpen(student, lesson.course, lesson.month)) {
    return (
      <div className="space-y-4">
        <Back to={classLink} label={`Back to ${lesson.course}`} />
        <div className="rounded-3xl border border-amber-200 bg-amber-50 p-6 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-800">
            <Lock size={26} />
          </div>
          <h1 className="mt-4 text-lg font-bold text-amber-950">This lesson is locked</h1>
          <p className="mx-auto mt-1 max-w-md text-sm text-amber-900">
            {lesson.month} for {lesson.course} is not paid yet. Ask your parent to pay at the Nenasala office, and this
            lesson will open!
          </p>
        </div>
      </div>
    );
  }

  return <LessonContent key={lesson.id} lesson={lesson} classLink={classLink} />;
}



