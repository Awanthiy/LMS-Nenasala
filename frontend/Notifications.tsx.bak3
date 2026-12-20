import { useState, type FormEvent } from "react";
import {
  Send,
  Globe,
  Users,
  UserRound,
  BookOpen,
  Wallet,
  CheckCircle2,
  Trash2,
  RefreshCw,
  Filter,
  Bell,
  type LucideIcon,
} from "lucide-react";
import { Modal } from "../../components/Modal";
import { Stat, SelectBox } from "../../components/ListParts";
import { inputClass } from "../../components/StudentParts";
import { CURRENT_MONTH, courseNames, fmtDateTime, thisMonthSummary, useStudents } from "../../data/studentStore";
import { useTeachers } from "../../data/teacherStore";
import { notificationStore, senderLabel, useNotifications, type Audience } from "../../data/notificationStore";

const MAX_LENGTH = 500;

const audienceInfo: Record<Audience, { label: string; icon: LucideIcon; badge: string; hint: string }> = {
  ALL: {
    label: "Everyone",
    icon: Globe,
    badge: "bg-slate-100 text-slate-700",
    hint: "all active students and teachers",
  },
  STUDENTS: {
    label: "All students",
    icon: Users,
    badge: "bg-brand-50 text-brand-700",
    hint: "all active students",
  },
  TEACHERS: {
    label: "All teachers",
    icon: UserRound,
    badge: "bg-sky-50 text-sky-700",
    hint: "all active teachers",
  },
  COURSE: {
    label: "One class",
    icon: BookOpen,
    badge: "bg-violet-50 text-violet-700",
    hint: "students in the class and its teachers",
  },
  UNPAID: {
    label: "Unpaid students",
    icon: Wallet,
    badge: "bg-red-50 text-red-700",
    hint: "students with an unpaid class this month",
  },
};

const audienceOrder: Audience[] = ["ALL", "STUDENTS", "TEACHERS", "COURSE", "UNPAID"];

const templates: { label: string; audience: Audience; title: string; message: string }[] = [
  {
    label: "Fee reminder",
    audience: "UNPAID",
    title: "Monthly fee reminder",
    message: `Your monthly fee for ${CURRENT_MONTH} has not been recorded yet. Please pay at the Nenasala office to keep your classes open.`,
  },
  {
    label: "Class cancelled",
    audience: "COURSE",
    title: "Class cancelled",
    message: "Today's class is cancelled. We will let you know when the next class is.",
  },
  {
    label: "New lesson",
    audience: "COURSE",
    title: "New lesson uploaded",
    message: "A new lesson is now available. Please watch it before the next class.",
  },
  {
    label: "Holiday notice",
    audience: "ALL",
    title: "Holiday notice",
    message: "The Nenasala will be closed on [date]. Classes will resume on [date].",
  },
];

type ModalState = null | { kind: "delete"; id: number };

function people(n: number) {
  return `${n} ${n === 1 ? "person" : "people"}`;
}

export default function AdminNotifications() {
  const students = useStudents();
  const teachers = useTeachers();
  const messages = useNotifications();

  const [audience, setAudience] = useState<Audience>("STUDENTS");
  const [course, setCourse] = useState(courseNames[0] ?? "");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [filter, setFilter] = useState("ANY");
  const [openId, setOpenId] = useState<number | null>(null);
  const [modal, setModal] = useState<ModalState>(null);
  const [refreshing, setRefreshing] = useState(false);

  const activeStudents = students.filter((s) => s.status === "ACTIVE");
  const activeTeachers = teachers.filter((t) => t.status === "ACTIVE");

  function countFor(a: Audience, c: string) {
    switch (a) {
      case "ALL":
        return activeStudents.length + activeTeachers.length;
      case "STUDENTS":
        return activeStudents.length;
      case "TEACHERS":
        return activeTeachers.length;
      case "COURSE":
        return (
          activeStudents.filter((s) => s.enrollments.some((e) => e.course === c)).length +
          activeTeachers.filter((t) => t.classes.includes(c)).length
        );
      case "UNPAID":
        return activeStudents.filter((s) => thisMonthSummary(s).unpaid > 0).length;
    }
  }

  const recipientCount = countFor(audience, course);
  const info = audienceInfo[audience];

  const totalReached = messages.reduce((sum, m) => sum + m.recipients, 0);
  const shown = filter === "ANY" ? messages : messages.filter((m) => m.audience === filter);
  const deleting = modal?.kind === "delete" ? messages.find((m) => m.id === modal.id) : undefined;

  function applyTemplate(t: (typeof templates)[number]) {
    setAudience(t.audience);
    setTitle(t.title);
    setMessage(t.message);
    setError("");
    setNotice("");
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setNotice("");

    if (audience === "COURSE" && !course) return setError("Please choose a class.");
    if (title.trim().length < 3) return setError("Please enter a title (at least 3 characters).");
    if (message.trim().length < 5) return setError("Please write a message (at least 5 characters).");
    if (/\[[^\]]+\]/.test(title + message)) return setError("Please replace the [bracketed] parts of the message first.");
    if (recipientCount === 0) return setError("There is nobody to send this message to.");

    setError("");
    notificationStore.send({
      title: title.trim(),
      message: message.trim(),
      audience,
      course: audience === "COURSE" ? course : undefined,
      recipients: recipientCount,
    });
    setTitle("");
    setMessage("");
    setNotice(`Sent to ${people(recipientCount)}. This is sample data, so nothing is delivered yet.`);
  }

  function refresh() {
    setRefreshing(true);
    notificationStore.reset();
    setTitle("");
    setMessage("");
    setError("");
    setNotice("");
    setFilter("ANY");
    setTimeout(() => setRefreshing(false), 600);
  }

  return (
    <div className="w-full space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          Send messages to students and teachers
          <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
            Sample data
          </span>
        </p>
        <button
          onClick={refresh}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 sm:w-auto"
        >
          <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat label="Messages sent" value={messages.length} icon={Bell} tint="bg-brand-50 text-brand-700" />
        <Stat label="People reached" value={totalReached} icon={Send} tint="bg-green-50 text-green-700" />
        <Stat label="Active students" value={activeStudents.length} icon={Users} tint="bg-slate-100 text-slate-600" />
        <Stat label="Active teachers" value={activeTeachers.length} icon={UserRound} tint="bg-sky-50 text-sky-700" />
      </div>

      <div className="grid gap-5 sm:gap-6 lg:grid-cols-3 lg:items-start">
        <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 lg:col-span-2">
          <h2 className="mb-4 font-semibold">New message</h2>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {error && (
              <div role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}
            {notice && (
              <div className="flex items-start gap-2 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-800">
                <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
                {notice}
              </div>
            )}

            <div>
              <p className="mb-2 text-sm font-medium">Send to</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {audienceOrder.map((key) => {
                  const { label, icon: Icon } = audienceInfo[key];
                  const active = audience === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setAudience(key)}
                      className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition ${
                        active
                          ? "border-brand-500 bg-brand-50 text-brand-700"
                          : "border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <Icon size={16} />
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {audience === "COURSE" && (
              <div>
                <label htmlFor="n-course" className="mb-1.5 block text-sm font-medium">
                  Class
                </label>
                <select
                  id="n-course"
                  value={course}
                  onChange={(e) => setCourse(e.target.value)}
                  className={`${inputClass} bg-white`}
                >
                  {courseNames.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
            )}

            <p
              className={`flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm ${
                recipientCount === 0 ? "bg-amber-50 text-amber-900" : "bg-slate-50 text-slate-600"
              }`}
            >
              <Users size={16} className={recipientCount === 0 ? "text-amber-700" : "text-brand-600"} />
              {recipientCount === 0
                ? `Nobody to send to (${info.hint}).`
                : `Will reach ${people(recipientCount)}: ${info.hint}.`}
            </p>

            <div>
              <label htmlFor="n-title" className="mb-1.5 block text-sm font-medium">
                Title
              </label>
              <input
                id="n-title"
                value={title}
                maxLength={100}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Example: Class cancelled on Saturday"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="n-message" className="mb-1.5 block text-sm font-medium">
                Message
              </label>
              <textarea
                id="n-message"
                rows={4}
                value={message}
                maxLength={MAX_LENGTH}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write your message here..."
                className={`${inputClass} resize-y`}
              />
              <p className="mt-1 text-right text-xs text-slate-400">
                {message.length}/{MAX_LENGTH}
              </p>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 sm:w-auto"
              >
                <Send size={16} />
                Send message
              </button>
            </div>
          </form>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
          <h2 className="font-semibold">Quick templates</h2>
          <p className="mb-3 text-sm text-slate-500">Fill the form in one click, then edit if needed.</p>
          <ul className="space-y-2">
            {templates.map((t) => {
              const TemplateIcon = audienceInfo[t.audience].icon;
              return (
                <li key={t.label}>
                  <button
                    onClick={() => applyTemplate(t)}
                    className="flex w-full items-center gap-3 rounded-lg border border-slate-200 px-3 py-2.5 text-left transition hover:border-brand-300 hover:bg-brand-50"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                      <TemplateIcon size={17} />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold">{t.label}</span>
                      <span className="block truncate text-xs text-slate-500">
                        To: {audienceInfo[t.audience].label}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold">Sent messages</h2>
          <div className="w-full sm:w-56">
            <SelectBox icon={Filter} value={filter} onChange={setFilter} label="Filter by audience">
              <option value="ANY">All audiences</option>
              {audienceOrder.map((a) => (
                <option key={a} value={a}>
                  {audienceInfo[a].label}
                </option>
              ))}
            </SelectBox>
          </div>
        </div>

        {shown.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">No messages to show.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {shown.map((m) => {
              const mi = audienceInfo[m.audience];
              const open = openId === m.id;
              const long = m.message.length > 110;
              return (
                <li key={m.id} className="py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold">{m.title}</h3>
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${mi.badge}`}>
                          {m.audience === "COURSE" && m.course ? m.course : mi.label}
                        </span>
                      </div>
                      <p className={`mt-1 whitespace-pre-line text-sm text-slate-600 ${open ? "" : "line-clamp-2"}`}>
                        {m.message}
                      </p>
                      {long && (
                        <button
                          onClick={() => setOpenId(open ? null : m.id)}
                          className="mt-1 text-xs font-medium text-brand-700 hover:underline"
                        >
                          {open ? "Show less" : "Show more"}
                        </button>
                      )}
                      <p className="mt-2 text-xs text-slate-400">
                        {senderLabel(m)} &middot; {fmtDateTime(m.sentAt)} &middot; Sent to {people(m.recipients)}
                      </p>
                    </div>
                    <button
                      onClick={() => setModal({ kind: "delete", id: m.id })}
                      aria-label={`Delete ${m.title}`}
                      title="Delete"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {deleting && (
        <Modal title="Delete message" onClose={() => setModal(null)}>
          <p className="text-sm text-slate-600">
            Remove <span className="font-semibold">{deleting.title}</span> from the sent messages?
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <button
              onClick={() => setModal(null)}
              className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                notificationStore.remove(deleting.id);
                setModal(null);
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

