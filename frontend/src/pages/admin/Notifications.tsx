import { useState, type FormEvent } from "react";
import {
  Send,
  Users,
  UserRound,
  Globe,
  BookOpen,
  CheckCircle2,
  type LucideIcon,
} from "lucide-react";

type Audience = "ALL" | "STUDENTS" | "TEACHERS" | "COURSE";

interface SentMessage {
  id: number;
  title: string;
  message: string;
  audience: Audience;
  course?: string;
  sentAt: string;
}

const audienceInfo: Record<Audience, { label: string; icon: LucideIcon; badge: string }> = {
  ALL: { label: "Everyone", icon: Globe, badge: "bg-slate-100 text-slate-700" },
  STUDENTS: { label: "All students", icon: Users, badge: "bg-brand-50 text-brand-700" },
  TEACHERS: { label: "All teachers", icon: UserRound, badge: "bg-sky-50 text-sky-700" },
  COURSE: { label: "One course", icon: BookOpen, badge: "bg-violet-50 text-violet-700" },
};

const audienceOrder: Audience[] = ["ALL", "STUDENTS", "TEACHERS", "COURSE"];

const courses = ["Web Development", "Graphic Design", "English", "Mathematics"];

const MAX_LENGTH = 500;

// Sample data only. Real messages will come from the API later.
const initialMessages: SentMessage[] = [
  {
    id: 1,
    title: "Class cancelled on Saturday",
    message: "Saturday classes are cancelled because of the public holiday. Normal classes resume next week.",
    audience: "ALL",
    sentAt: "10 Dec, 09:15",
  },
  {
    id: 2,
    title: "New lesson uploaded",
    message: "The HTML Forms lesson is now available. Please watch it before the next class.",
    audience: "COURSE",
    course: "Web Development",
    sentAt: "08 Dec, 16:40",
  },
  {
    id: 3,
    title: "Staff meeting",
    message: "All teachers please meet in the office on Monday at 3 PM.",
    audience: "TEACHERS",
    sentAt: "05 Dec, 11:00",
  },
];

function nowLabel() {
  return new Date()
    .toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })
    .replace(",", ",");
}

export default function AdminNotifications() {
  const [messages, setMessages] = useState<SentMessage[]>(initialMessages);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [audience, setAudience] = useState<Audience>("STUDENTS");
  const [course, setCourse] = useState(courses[0]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setNotice("");

    if (title.trim().length < 3) {
      setError("Please enter a title (at least 3 characters).");
      return;
    }
    if (message.trim().length < 5) {
      setError("Please write a message (at least 5 characters).");
      return;
    }
    setError("");

    const item: SentMessage = {
      id: Date.now(),
      title: title.trim(),
      message: message.trim(),
      audience,
      course: audience === "COURSE" ? course : undefined,
      sentAt: nowLabel(),
    };

    setMessages((prev) => [item, ...prev]);
    setTitle("");
    setMessage("");
    setNotice("Message added to the list (sample only, not saved or delivered yet).");
  }

  return (
    <div className="max-w-4xl space-y-5 sm:space-y-6">
      <p className="text-sm text-slate-500">
        Send a message to students, teachers or a whole course.
        <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
          Sample data
        </span>
      </p>

      <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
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
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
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
              <label htmlFor="course" className="mb-1.5 block text-sm font-medium">
                Course
              </label>
              <select
                id="course"
                value={course}
                onChange={(e) => setCourse(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200"
              >
                {courses.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label htmlFor="title" className="mb-1.5 block text-sm font-medium">
              Title
            </label>
            <input
              id="title"
              value={title}
              maxLength={100}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Example: Class cancelled on Saturday"
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200"
            />
          </div>

          <div>
            <label htmlFor="message" className="mb-1.5 block text-sm font-medium">
              Message
            </label>
            <textarea
              id="message"
              rows={4}
              value={message}
              maxLength={MAX_LENGTH}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your message here..."
              className="w-full resize-y rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200"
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
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">Sent messages</h2>
          <span className="text-xs text-slate-500">{messages.length} total</span>
        </div>

        {messages.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">No messages sent yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {messages.map((m) => {
              const info = audienceInfo[m.audience];
              return (
                <li key={m.id} className="py-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold">{m.title}</h3>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${info.badge}`}>
                      {m.audience === "COURSE" ? m.course : info.label}
                    </span>
                  </div>
                  <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{m.message}</p>
                  <p className="mt-2 text-xs text-slate-400">{m.sentAt}</p>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

