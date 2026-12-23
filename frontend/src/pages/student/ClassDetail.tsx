import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  Lock,
  Megaphone,
  Pin,
  PlayCircle,
  Sparkles,
  Trophy,
  Unlock,
} from "lucide-react";
import { useStudentContext } from "../../hooks/useStudentContext";
import { SubjectBanner, themeFor } from "../../components/SubjectArt";
import { CURRENT_MONTH, fmtDateTime, money, type Student } from "../../data/studentStore";
import { Modal } from "../../components/Modal";
import { QuizItem } from "../../components/QuizCard";
import { useQuizzes, type Quiz } from "../../data/quizStore";
import { lessonsOf, usePortal, visibleMessages, type Lesson } from "../../data/portalStore";
import { useNotifications } from "../../data/notificationStore";

/* ------------------------------------------------------------------ */
/* Announcements                                                       */
/* ------------------------------------------------------------------ */

function AnnouncementsSection({ course }: { course: string }) {
  const [showAll, setShowAll] = useState(false);
  const student = useStudentContext();
  const messages = useNotifications();

  // Real teacher messages for this subject (newest first).
  const items = visibleMessages(student, messages)
    .filter((m) => m.sender === "TEACHER" && (m.courses?.includes(course) ?? m.course === course))
    .map((m) => ({ id: m.id, title: m.title, message: m.message, date: fmtDateTime(m.sentAt), pinned: false }));

  const visible = showAll ? items : items.slice(0, 2);

  return (
    <section className="space-y-2">
      <h2 className="flex items-center gap-2 font-bold">
        <Megaphone size={18} className="text-brand-600" />
        Announcements
      </h2>
      {items.length === 0 && (
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-6 text-center text-sm text-slate-500">
          No announcements this time.
        </p>
      )}
      <ul className="space-y-2">
        {visible.map((a) => (
          <li
            key={a.id}
            className={`rounded-2xl border p-4 ${
              a.pinned ? "border-amber-200 bg-amber-50" : "border-slate-200 bg-white"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-start gap-2">
                <span
                  className={`mt-2 h-2 w-2 shrink-0 rounded-full ${a.pinned ? "bg-amber-600" : "bg-brand-600"}`}
                  aria-hidden="true"
                />
                <p className="font-semibold">{a.title}</p>
              </div>
              {a.pinned && <Pin size={15} className="shrink-0 text-amber-700" />}
            </div>
            <p className="mt-1 pl-4 text-sm text-slate-700">{a.message}</p>
            <p className="mt-2 pl-4 text-xs text-slate-500">{a.date}</p>
          </li>
        ))}
      </ul>
      {items.length > 2 && (
        <button
          onClick={() => setShowAll((v) => !v)}
          className="text-sm font-medium text-brand-700 hover:underline"
        >
          {showAll ? "Show less" : `View all (${items.length})`}
        </button>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Quizzes (teacher publishes a quiz for the whole subject)            */
/* ------------------------------------------------------------------ */

type TeacherQuiz = {
  id: number;
  course: string;
  number: number; // Quiz 1, Quiz 2, ...
  title: string; // topic, like a lesson name
  opensAt: string; // ISO date-time
  closesAt: string; // ISO date-time
  minutes: number;
  questions: number;
  submitted?: boolean;
  score?: string; // e.g. "8 / 10", only after submitting
  lessonId?: number; // the lesson page that holds this quiz
};

// Real quizzes for this subject in the student's grade. A quiz shows as "Submitted" once the student has taken it.
// Quizzes have no opening or closing time yet, so they are always open.
function realQuizzes(all: Quiz[], course: string, student: Student): TeacherQuiz[] {
  return all
    .filter((q) => q.course === course && q.grade === student.grade && (q.questions.length > 0 || Date.parse(q.opensAt ?? "") > Date.now()))
    .sort((a, b) => a.id - b.id)
    .map((q, i) => {
      const attempt = q.attempts.find((a) => a.studentId === student.id);
      return {
        id: q.id,
        course: q.course,
        number: i + 1,
        title: q.title,
        opensAt: q.opensAt ?? "2000-01-01T00:00:00",
        closesAt: q.closesAt ?? "2999-12-31T23:59:59",
        minutes: q.minutes ?? 0,
        questions: q.questions.length,
        submitted: Boolean(attempt),
        score: attempt ? `${attempt.score} / ${attempt.total}` : undefined,
        lessonId: lessonsOf(course, q.month)[0]?.id,
      };
    });
}

type QuizStatus = "Live" | "Upcoming" | "Submitted" | "Closed";

function quizStatus(q: TeacherQuiz, now: number): QuizStatus {
  if (q.submitted) return "Submitted";
  if (now < new Date(q.opensAt).getTime()) return "Upcoming";
  if (now > new Date(q.closesAt).getTime()) return "Closed";
  return "Live";
}

const statusStyle: Record<QuizStatus, string> = {
  Live: "bg-sky-100 text-sky-800",
  Upcoming: "bg-sky-50 text-sky-700",
  Submitted: "bg-green-100 text-green-800",
  Closed: "bg-slate-100 text-slate-600",
};

function formatWhen(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function QuizzesSection({ course, student }: { course: string; student: Student }) {
  const [openId, setOpenId] = useState<number | null>(null);
  const allQuizzes = useQuizzes();
  const now = Date.now();

  const openQuiz = allQuizzes.find((q) => q.id === openId);
  const items = realQuizzes(allQuizzes, course, student)
    .filter((q) => q.course === course)
    .map((q) => ({ quiz: q, status: quizStatus(q, now) }));

  // Only ONE quiz is shown at a time:
  // 1) the live quiz (closing soonest), 2) the next upcoming quiz (opening soonest),
  // 3) otherwise the most recent submitted/closed quiz.
  const time = (iso: string) => new Date(iso).getTime();
  const pick = (status: QuizStatus, sort: (a: TeacherQuiz, b: TeacherQuiz) => number) =>
    items
      .filter((i) => i.status === status)
      .sort((a, b) => sort(a.quiz, b.quiz))[0];

  const current =
    pick("Live", (a, b) => time(a.closesAt) - time(b.closesAt)) ??
    pick("Upcoming", (a, b) => time(a.opensAt) - time(b.opensAt)) ??
    [...items]
      .filter((i) => i.status === "Submitted" || i.status === "Closed")
      .sort((a, b) => time(b.quiz.closesAt) - time(a.quiz.closesAt))[0];

  const heading = (
    <h2 className="flex items-center gap-2 font-bold">
      <ClipboardList size={18} className="text-sky-600" />
      Quiz
    </h2>
  );

  // No quiz from the teacher yet: tell the student one will appear here.
  if (!current) {
    return (
      <section className="space-y-2">
        {heading}
        <p className="rounded-2xl border border-dashed border-sky-200 bg-sky-50/50 px-4 py-6 text-center text-sm text-sky-800">
          <span className="block font-semibold">No quizzes this time.</span>
          Your upcoming quiz will appear here.
        </p>
      </section>
    );
  }

  const { quiz, status } = current;

  return (
    <section className="space-y-2">
      {heading}

      <div className="flex flex-col rounded-3xl border border-sky-200 bg-sky-50/70 p-4 shadow-sm sm:p-5">
        <div className="flex items-start gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sky-100 text-lg font-bold text-sky-800">
            {quiz.number}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium uppercase tracking-wide text-sky-700/70">Quiz {quiz.number}</p>
            <h3 className="font-bold leading-snug">{quiz.title}</h3>
          </div>
          <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${statusStyle[status]}`}>
            {status}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-medium">
          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-sky-800">
            <Clock size={13} />
            {quiz.minutes > 0 ? `${quiz.minutes} min` : "No time limit"}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-sky-800">
            <FileText size={13} />
            {quiz.questions} questions
          </span>
        </div>

        <p className="mt-3 text-xs text-slate-600">
          {status === "Upcoming" ? `Opens ${formatWhen(quiz.opensAt)}` : quiz.closesAt.startsWith("2999") ? "Open any time" : `Due ${formatWhen(quiz.closesAt)}`}
        </p>

        <div className="mt-3">
          {status === "Live" && (
            <button
              onClick={() => setOpenId(quiz.id)}
              className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-sm font-bold text-white hover:bg-sky-700"
            >
              Start quiz
              <ArrowRight size={15} />
            </button>
          )}
          {status === "Submitted" && (
            <button
              onClick={() => setOpenId(quiz.id)}
              className="inline-flex items-center gap-2 rounded-xl border border-sky-200 bg-white px-4 py-2 text-sm font-semibold text-sky-800 hover:bg-sky-100"
            >
              View result{quiz.score ? ` (${quiz.score})` : ""}
            </button>
          )}
          {(status === "Upcoming" || status === "Closed") && (
            <button
              disabled
              className="cursor-not-allowed rounded-xl bg-white px-4 py-2 text-sm font-semibold text-slate-400"
            >
              {status === "Upcoming" ? "Not open yet" : "Closed"}
            </button>
          )}
        </div>
      </div>

      {openQuiz && (
        <Modal title="Quiz" onClose={() => setOpenId(null)}>
          <ul className="max-h-[70vh] overflow-y-auto">
            <QuizItem key={openQuiz.id} quiz={openQuiz} student={student} />
          </ul>
        </Modal>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Lessons                                                             */
/* ------------------------------------------------------------------ */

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

      {/* Teacher announcements (shows "No announcements this time" when empty) */}
      <AnnouncementsSection course={course} />

      {/* Teacher quiz, right below the announcements (one quiz at a time) */}
      <QuizzesSection course={course} student={student} />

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