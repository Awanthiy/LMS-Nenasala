import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, CalendarDays, FilePenLine, Megaphone, Plus, Send, Users } from "lucide-react";
import { useTeacherContext } from "../../hooks/useTeacherContext";
import { GRADES, fmtDateTime, useStudents } from "../../data/studentStore";
import { useNotifications } from "../../data/notificationStore";
import { useTeacherLessons } from "../../data/teacherLessonStore";
import { useAssignments } from "../../data/assignmentStore";
import { usePortal } from "../../data/portalStore";

const GRADE_STYLES = [
  { card: "border-sky-200 bg-sky-50", num: "text-sky-200", bar: "bg-sky-500" },
  { card: "border-emerald-200 bg-emerald-50", num: "text-emerald-200", bar: "bg-emerald-500" },
  { card: "border-amber-200 bg-amber-50", num: "text-amber-200", bar: "bg-amber-500" },
  { card: "border-rose-200 bg-rose-50", num: "text-rose-200", bar: "bg-rose-500" },
  { card: "border-violet-200 bg-violet-50", num: "text-violet-200", bar: "bg-violet-500" },
  { card: "border-orange-200 bg-orange-50", num: "text-orange-200", bar: "bg-orange-500" },
  { card: "border-teal-200 bg-teal-50", num: "text-teal-200", bar: "bg-teal-500" },
];

const hoursAgo = (h: number) => new Date(Date.now() - h * 3600 * 1000).toISOString();

const DUMMY_ADMIN_MESSAGES = [
  {
    id: 90001,
    title: "Monthly staff meeting",
    message: "The monthly staff meeting will be held this Saturday at 9.00 AM in the main hall. Please be on time.",
    sentAt: hoursAgo(3),
  },
  {
    id: 90002,
    title: "Update student attendance",
    message: "Please make sure attendance for all your classes is updated before the end of this week.",
    sentAt: hoursAgo(27),
  },
  {
    id: 90003,
    title: "Term test papers",
    message: "Term test papers must be submitted to the office by the 28th. Contact the office if you need printing help.",
    sentAt: hoursAgo(72),
  },
  {
    id: 90004,
    title: "Holiday notice",
    message: "The Nenasala will be closed on Poya day. Classes will resume on the following day as usual.",
    sentAt: hoursAgo(120),
  },
  {
    id: 90005,
    title: "New lessons format",
    message: "From next month, please add a short summary to every lesson you publish so students can review quickly.",
    sentAt: hoursAgo(200),
  },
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
  const portal = usePortal();
  const notifications = useNotifications();
  const [showAllMessages, setShowAllMessages] = useState(false);

  const subject = teacher.classes[0] ?? "";

  const mine = all.filter((l) => l.course === subject);
  const published = mine.filter((l) => l.published);
  const drafts = mine.filter((l) => !l.published);
  const publishedIds = published.map((l) => l.id);

  const myStudents = students.filter(
    (s) => s.status === "ACTIVE" && s.enrollments.some((e) => e.course === subject)
  );

  // Messages sent by the admin that are meant for teachers.
  // Adjust the audience values below to match what your Admin Notifications page uses.
  const realAdminMessages = notifications.filter((m) => {
    if (m.sender !== "ADMIN") return false;
    const audience = String(m.audience);
    if (audience === "TEACHERS" || audience === "ALL") return true;
    return Boolean(m.course) && teacher.classes.includes(m.course as string);
  });
  // Dummy data: shown only while there are no real admin messages. Delete DUMMY_ADMIN_MESSAGES when done testing.
  const adminMessages = realAdminMessages.length > 0 ? realAdminMessages : DUMMY_ADMIN_MESSAGES;
  const visibleMessages = showAllMessages ? adminMessages : adminMessages.slice(0, 3);

  function gradeInfo(g: number) {
    const list = myStudents.filter((s) => s.grade === g);
    const waiting = assignments
      .filter((a) => a.course === subject)
      .reduce(
        (sum, a) =>
          sum + a.submissions.filter((sub) => sub.status === "SUBMITTED" && list.some((s) => s.id === sub.studentId)).length,
        0
      );
    let percent = 0;
    if (list.length > 0 && publishedIds.length > 0) {
      const doneTotal = list.reduce(
        (sum, s) => sum + (portal.done[s.id] ?? []).filter((id) => publishedIds.includes(id)).length,
        0
      );
      percent = Math.round((doneTotal / (list.length * publishedIds.length)) * 100);
    }
    return { count: list.length, waiting, percent };
  }

  if (!subject) {
    return (
      <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500">
        No subject is assigned to you yet. Please contact the Nenasala office.
      </p>
    );
  }

  const action = "flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-semibold transition";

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
            {greeting()}, {teacher.name.split(" ")[0]}
          </h1>
          <p className="mt-1 text-sm text-slate-600">{subject} teacher &middot; Nenasala</p>

          <div className="mt-5 flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm">
              <Users size={14} className="text-sky-500" />
              {myStudents.length} {myStudents.length === 1 ? "student" : "students"}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm">
              <BookOpen size={14} className="text-emerald-500" />
              {published.length} lessons published
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm">
              <FilePenLine size={14} className="text-amber-500" />
              {drafts.length} {drafts.length === 1 ? "draft" : "drafts"}
            </span>
          </div>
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

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {GRADES.map((g, i) => {
              const { count, waiting, percent } = gradeInfo(g);
              const style = GRADE_STYLES[i % GRADE_STYLES.length];
              return (
                <Link
                  key={g}
                  to={`/teacher/subjects?grade=${g}`}
                  className={`group relative flex min-h-[170px] flex-col justify-end overflow-hidden rounded-3xl border p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${style.card} ${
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
                    {count > 0 && (
                      <div className="mt-2">
                        <div className="h-2 overflow-hidden rounded-full bg-white/80">
                          <div className={`h-full rounded-full ${style.bar}`} style={{ width: `${percent}%` }} />
                        </div>
                        <p className="mt-1 text-[11px] text-slate-600">{percent}% lessons finished</p>
                      </div>
                    )}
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

        <aside className="min-w-0 space-y-7 lg:border-l lg:border-slate-200 lg:pl-8">
          <section>
            <h2 className="mb-3 text-lg font-bold">Quick actions</h2>
            <div className="grid grid-cols-2 gap-3">
              <Link
                to={`/teacher/subjects/${encodeURIComponent(subject)}/lessons/new`}
                className={`${action} bg-brand-600 text-white hover:bg-brand-700`}
              >
                <Plus size={18} className="shrink-0" />
                Add lesson
              </Link>
              <Link
                to="/teacher/messages"
                className={`${action} border border-slate-200 bg-white text-slate-800 hover:border-brand-300 hover:bg-brand-50`}
              >
                <Send size={18} className="shrink-0 text-brand-600" />
                Send message
              </Link>
            </div>
          </section>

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
            <div className="mb-1 flex items-baseline justify-between gap-3">
              <h2 className="text-lg font-bold">Messages from admin</h2>
              {adminMessages.length > 3 && (
                <button
                  type="button"
                  onClick={() => setShowAllMessages((v) => !v)}
                  className="text-sm font-medium text-brand-700 hover:underline"
                >
                  {showAllMessages ? "Show less" : "See all"}
                </button>
              )}
            </div>
            {adminMessages.length === 0 ? (
              <p className="text-sm text-slate-500">No messages from the admin yet.</p>
            ) : (
              <ul className="mt-2 space-y-3">
                {visibleMessages.map((m) => (
                  <li key={m.id} className="rounded-xl border border-slate-200 bg-white p-3.5">
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
                        <Megaphone size={16} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-semibold">{m.title}</h3>
                        <p className="mt-0.5 whitespace-pre-line text-sm text-slate-600">{m.message}</p>
                        <p className="mt-1.5 text-xs text-slate-400">{fmtDateTime(m.sentAt)}</p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}