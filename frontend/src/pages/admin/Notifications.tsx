import { useState, type FormEvent, type ReactNode } from "react";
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
  ChevronDown,
  type LucideIcon,
} from "lucide-react";
import { Modal } from "../../components/Modal";
import { CURRENT_MONTH, courseNames, fmtDateTime, thisMonthSummary, useStudents } from "../../data/studentStore";
import { useTeachers } from "../../data/teacherStore";
import { notificationStore, senderLabel, useNotifications, type Audience } from "../../data/notificationStore";

// Sample data only. Set to false once this page is connected to real data to hide the "Sample data" badge.
const IS_SAMPLE_DATA = true;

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
  GRADE: {
    label: "Selected grades",
    icon: Users,
    badge: "bg-amber-50 text-amber-700",
    hint: "students in the chosen grades",
  },
  UNPAID: {
    label: "Unpaid students",
    icon: Wallet,
    badge: "bg-rose-50 text-rose-700",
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

/* ------------------------------------------------------------------ */
/* Small UI pieces (same look as the Students page)                    */
/* ------------------------------------------------------------------ */

const fieldClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-brand-400 focus:ring-4 focus:ring-brand-100";

function Stat({
  label,
  value,
  icon: Icon,
  iconTint,
}: {
  label: string;
  value: number;
  icon: LucideIcon;
  iconTint: string;
}) {
  return (
    <div className="flex items-start justify-between bg-white p-4 sm:p-5">
      <div>
        <p className="text-xs font-medium text-slate-500 sm:text-sm">{label}</p>
        <p className="mt-1.5 text-2xl font-semibold tabular-nums tracking-tight text-slate-900 sm:text-3xl">{value}</p>
      </div>
      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${iconTint}`}>
        <Icon size={18} />
      </div>
    </div>
  );
}

function SelectBox({
  icon: Icon,
  value,
  onChange,
  label,
  highlight = true,
  children,
}: {
  icon: LucideIcon;
  value: string;
  onChange: (v: string) => void;
  label: string;
  highlight?: boolean;
  children: ReactNode;
}) {
  const active = highlight && value !== "ANY";
  return (
    <div className="relative">
      <Icon
        size={15}
        className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 ${
          active ? "text-brand-600" : "text-slate-400"
        }`}
      />
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        className={`h-10 w-full appearance-none rounded-lg border pl-9 pr-8 text-sm outline-none transition focus:border-brand-400 focus:ring-4 focus:ring-brand-100 ${
          active
            ? "border-brand-300 bg-brand-50/60 font-medium text-brand-800"
            : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
        }`}
      >
        {children}
      </select>
      <ChevronDown size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
    </div>
  );
}

function Card({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
      {hint && <p className="mt-0.5 text-sm text-slate-500">{hint}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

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
      case "GRADE":
        return 0; // only teachers send to grades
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
    <div className="w-full space-y-6">
      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="sr-only">Notifications</h1>
            {IS_SAMPLE_DATA && (
              <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-inset ring-amber-200">
                Sample data
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-500">Send messages to students and teachers.</p>
        </div>
        <button
          onClick={refresh}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-100 sm:w-auto"
        >
          <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
          Refresh
        </button>
      </header>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 shadow-sm lg:grid-cols-4">
        <Stat label="Messages sent" value={messages.length} icon={Bell} iconTint="bg-brand-50 text-brand-700" />
        <Stat label="People reached" value={totalReached} icon={Send} iconTint="bg-emerald-50 text-emerald-600" />
        <Stat label="Active students" value={activeStudents.length} icon={Users} iconTint="bg-slate-100 text-slate-600" />
        <Stat label="Active teachers" value={activeTeachers.length} icon={UserRound} iconTint="bg-sky-50 text-sky-700" />
      </div>

      {/* Compose + templates */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <Card title="New message" hint="Choose who gets the message, then write it.">
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {error && (
              <div role="alert" className="rounded-lg bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                {error}
              </div>
            )}
            {notice && (
              <div className="flex items-start gap-2 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
                {notice}
              </div>
            )}

            <div>
              <p className="mb-1.5 text-sm font-medium text-slate-700">Send to</p>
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
                      className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-100 ${
                        active
                          ? "border-brand-400 bg-brand-50 text-brand-700"
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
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
                <label htmlFor="n-course" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Class
                </label>
                <SelectBox icon={BookOpen} value={course} onChange={setCourse} label="Class" highlight={false}>
                  {courseNames.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </SelectBox>
              </div>
            )}

            <p
              className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-sm ${
                recipientCount === 0
                  ? "border-amber-200 bg-amber-50 text-amber-900"
                  : "border-slate-200 bg-slate-50 text-slate-600"
              }`}
            >
              <Users size={16} className={recipientCount === 0 ? "text-amber-700" : "text-brand-600"} />
              {recipientCount === 0
                ? `Nobody to send to (${info.hint}).`
                : `Will reach ${people(recipientCount)}: ${info.hint}.`}
            </p>

            <div>
              <label htmlFor="n-title" className="mb-1.5 block text-sm font-medium text-slate-700">
                Title
              </label>
              <input
                id="n-title"
                value={title}
                maxLength={100}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Example: Class cancelled on Saturday"
                className={`${fieldClass} h-10`}
              />
            </div>

            <div>
              <label htmlFor="n-message" className="mb-1.5 block text-sm font-medium text-slate-700">
                Message
              </label>
              <textarea
                id="n-message"
                rows={4}
                value={message}
                maxLength={MAX_LENGTH}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write your message here..."
                className={`${fieldClass} resize-y py-2.5`}
              />
              <p className="mt-1 text-right text-xs text-slate-400">
                {message.length}/{MAX_LENGTH}
              </p>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-brand-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-200 sm:w-auto"
              >
                <Send size={15} />
                Send message
              </button>
            </div>
          </form>
        </Card>

        <Card title="Quick templates" hint="Fill the form in one click, then edit if needed.">
          <ul className="space-y-2">
            {templates.map((t) => {
              const TemplateIcon = audienceInfo[t.audience].icon;
              return (
                <li key={t.label}>
                  <button
                    type="button"
                    onClick={() => applyTemplate(t)}
                    className="flex w-full items-center gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-left transition hover:border-brand-300 hover:bg-brand-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-100"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                      <TemplateIcon size={17} />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-slate-900">{t.label}</span>
                      <span className="block truncate text-xs text-slate-500">
                        To: {audienceInfo[t.audience].label}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>

      {/* Sent messages */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-3 sm:p-4">
          <h2 className="px-1 text-sm font-semibold text-slate-900">Sent messages</h2>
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
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <Bell size={20} />
            </div>
            <p className="mt-4 text-sm font-semibold text-slate-900">No messages found</p>
            <p className="mt-1 max-w-xs text-sm text-slate-500">
              {filter !== "ANY"
                ? "No messages were sent to this audience. Try a different filter."
                : "Messages you send will show up here."}
            </p>
            {filter !== "ANY" && (
              <button
                onClick={() => setFilter("ANY")}
                className="mt-4 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
              >
                Clear filter
              </button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {shown.map((m) => {
              const mi = audienceInfo[m.audience];
              const open = openId === m.id;
              const long = m.message.length > 110;
              return (
                <li key={m.id} className="px-4 py-4 transition hover:bg-slate-50/60 sm:px-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <span
                        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${mi.badge}`}
                      >
                        <mi.icon size={16} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold text-slate-900">{m.title}</h3>
                          <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${mi.badge}`}>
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
                        <p className="mt-2 text-xs text-slate-500">
                          {senderLabel(m)} &middot; {fmtDateTime(m.sentAt)} &middot; Sent to {people(m.recipients)}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setModal({ kind: "delete", id: m.id })}
                      aria-label={`Delete ${m.title}`}
                      title="Delete"
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-rose-100"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {/* Footer */}
        {shown.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/60 px-4 py-3 text-sm text-slate-500 sm:px-5">
            <p>
              Showing <span className="font-medium text-slate-700">{shown.length}</span>{" "}
              {shown.length === 1 ? "message" : "messages"}
              {shown.length !== messages.length ? ` (${messages.length} in total)` : ""}
            </p>
            {filter !== "ANY" && (
              <button onClick={() => setFilter("ANY")} className="font-medium text-brand-700 hover:underline">
                Clear filter
              </button>
            )}
          </div>
        )}
      </section>

      {deleting && (
        <Modal title="Delete message" onClose={() => setModal(null)}>
          <p className="text-sm text-slate-600">
            Remove <span className="font-semibold text-slate-900">{deleting.title}</span> from the sent messages?
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <button
              onClick={() => setModal(null)}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                notificationStore.remove(deleting.id);
                setModal(null);
              }}
              className="rounded-lg bg-rose-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-rose-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-rose-200"
            >
              Delete
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
