import { useMyGrades } from "../../hooks/useMyGrades";
import { useMemo, useState, type FormEvent } from "react";
import { CheckCircle2, Search, Send, Trash2, Users, X } from "lucide-react";
import { Modal } from "../../components/Modal";
import { inputClass } from "../../components/StudentParts";
import { useTeacherContext } from "../../hooks/useTeacherContext";
import { fmtDateTime, useStudents } from "../../data/studentStore";
import { notificationStore, useNotifications } from "../../data/notificationStore";

const MAX_LENGTH = 500;

type Mode = "ALL" | "GRADE" | "STUDENTS";

const modes: { value: Mode; label: string }[] = [
  { value: "ALL", label: "All students" },
  { value: "GRADE", label: "Grade wise" },
  { value: "STUDENTS", label: "Individual" },
];

const templates = [
  {
    label: "Quiz reminder",
    title: "Quiz on Friday",
    message: "We will have a short quiz on Friday. Please watch the lessons and read the tutes before then.",
  },
  {
    label: "Class cancelled",
    title: "Class cancelled",
    message: "Today's class is cancelled. I will tell you when the next class is.",
  },
  {
    label: "Bring materials",
    title: "Please bring your things",
    message: "Please bring your notebook, a pencil and a ruler to the next class.",
  },
  {
    label: "New lesson",
    title: "New lesson uploaded",
    message: "A new lesson is now available. Please watch it before the next class.",
  },
];

function people(n: number) {
  return `${n} ${n === 1 ? "student" : "students"}`;
}

function gradeLabel(g: string | number) {
  const s = String(g);
  return s.toLowerCase().startsWith("grade") ? s : `Grade ${s}`;
}

export default function TeacherMessages() {
  const teacher = useTeacherContext();
  const GRADES = useMyGrades();
  const students = useStudents();
  const messages = useNotifications();

  const [mode, setMode] = useState<Mode>("ALL");
  const [selectedGrades, setSelectedGrades] = useState<string[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [query, setQuery] = useState("");

  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [deleteId, setDeleteId] = useState<number | null>(null);

  // Active students enrolled in any subject this teacher teaches
  const myStudents = useMemo(
    () =>
      students.filter(
        (s) => s.status === "ACTIVE" && s.enrollments.some((e) => teacher.classes.includes(e.course))
      ),
    [students, teacher.classes]
  );

  const recipientList = useMemo(() => {
    if (mode === "ALL") return myStudents;
    if (mode === "GRADE") return myStudents.filter((s) => selectedGrades.includes(String(s.grade)));
    return myStudents.filter((s) => selectedIds.includes(String(s.id)));
  }, [mode, myStudents, selectedGrades, selectedIds]);

  const recipients = recipientList.length;

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return myStudents
      .filter((s) => !selectedIds.includes(String(s.id)))
      .filter((s) => s.name.toLowerCase().includes(q) || String(s.id).toLowerCase().includes(q))
      .slice(0, 6);
  }, [query, myStudents, selectedIds]);

  const sent = messages.filter((m) => m.sender === "TEACHER" && m.senderName === teacher.name);
  const deleting = deleteId !== null ? sent.find((m) => m.id === deleteId) : undefined;

  function toggleGrade(g: string) {
    setSelectedGrades((prev) => (prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]));
  }

  function addStudent(id: string) {
    setSelectedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setQuery("");
  }

  function removeStudent(id: string) {
    setSelectedIds((prev) => prev.filter((x) => x !== id));
  }

  function audienceText() {
    if (mode === "ALL") return "all your students";
    if (mode === "GRADE") return selectedGrades.map(gradeLabel).join(", ");
    return people(recipients);
  }

  function send(e: FormEvent) {
    e.preventDefault();
    setNotice("");

    if (mode === "GRADE" && selectedGrades.length === 0) return setError("Please choose at least one grade.");
    if (mode === "STUDENTS" && selectedIds.length === 0) return setError("Please add at least one student.");
    if (title.trim().length < 3) return setError("Please enter a title (at least 3 characters).");
    if (message.trim().length < 5) return setError("Please write a message (at least 5 characters).");
    if (recipients === 0) return setError("There are no active students to send this message to.");

    setError("");
    notificationStore.send({
      title: title.trim(),
      message: message.trim(),
      audience: mode,
      courses: teacher.classes,
      grades: mode === "GRADE" ? selectedGrades : undefined,
      studentIds: mode === "STUDENTS" ? selectedIds : undefined,
      recipients,
      sender: "TEACHER",
      senderName: teacher.name,
    });

    const target = audienceText();
    setTitle("");
    setMessage("");
    setSelectedIds([]);
    setSelectedGrades([]);
    setQuery("");
    setNotice(`Sent to ${people(recipients)} (${target}). They will see it on their Messages.`);
  }

  function sentLabel(m: (typeof sent)[number]) {
    if (m.audience === "GRADE" && m.grades?.length) return m.grades.map(gradeLabel).join(", ");
    if (m.audience === "STUDENTS") return "Selected students";
    if (m.audience === "ALL") return "All students";
    return m.course ?? "";
  }

  if (teacher.classes.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-12 text-center text-sm text-slate-500">
        No subject is assigned to you yet, so there is nobody to message. Please contact the Nenasala office.
      </p>
    );
  }

  return (
    <div className="w-full space-y-5 sm:space-y-6">
      <p className="text-sm text-slate-500">Write to all your students, a whole grade, or individual students.</p>

      <div className="grid gap-5 sm:gap-6 lg:grid-cols-3 lg:items-start">
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 lg:col-span-2">
          <h2 className="mb-4 font-semibold">New message</h2>

          <form onSubmit={send} className="space-y-4" noValidate>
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

            {/* Recipient mode */}
            <div>
              <span className="mb-1.5 block text-sm font-medium">Send to</span>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
                {modes.map((m) => (
                  <button
                    key={m.value}
                    type="button"
                    onClick={() => {
                      setMode(m.value);
                      setError("");
                    }}
                    className={`rounded-md px-2 py-2 text-sm font-medium transition ${
                      mode === m.value ? "bg-white text-brand-700 shadow-sm" : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Grade chips */}
            {mode === "GRADE" && (
              <div>
                <span className="mb-1.5 block text-sm font-medium">Choose grade(s)</span>
                <div className="flex flex-wrap gap-2">
                  {GRADES.map((g) => {
                    const key = String(g);
                    const active = selectedGrades.includes(key);
                    const count = myStudents.filter((s) => String(s.grade) === key).length;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => toggleGrade(key)}
                        aria-pressed={active}
                        className={`rounded-full border px-3 py-1.5 text-sm font-medium transition ${
                          active
                            ? "border-brand-600 bg-brand-600 text-white"
                            : "border-slate-300 bg-white text-slate-700 hover:border-brand-300 hover:bg-brand-50"
                        }`}
                      >
                        {gradeLabel(g)} <span className={active ? "text-white/80" : "text-slate-400"}>({count})</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Individual picker */}
            {mode === "STUDENTS" && (
              <div>
                <label htmlFor="tm-search" className="mb-1.5 block text-sm font-medium">
                  Add students (search by name or student ID)
                </label>
                <div className="relative">
                  <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="tm-search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Type a name or ID..."
                    className={`${inputClass} pl-9`}
                    autoComplete="off"
                  />
                </div>

                {query.trim() && (
                  <ul className="mt-2 divide-y divide-slate-100 overflow-hidden rounded-lg border border-slate-200 bg-white">
                    {searchResults.length === 0 ? (
                      <li className="px-3 py-2.5 text-sm text-slate-500">No matching student.</li>
                    ) : (
                      searchResults.map((s) => (
                        <li key={s.id}>
                          <button
                            type="button"
                            onClick={() => addStudent(String(s.id))}
                            className="flex w-full items-center justify-between px-3 py-2.5 text-left text-sm hover:bg-brand-50"
                          >
                            <span className="font-medium">{s.name}</span>
                            <span className="text-xs text-slate-500">
                              {gradeLabel(s.grade)} &middot; ID {s.id}
                            </span>
                          </button>
                        </li>
                      ))
                    )}
                  </ul>
                )}

                {selectedIds.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {recipientList.map((s) => (
                      <span
                        key={s.id}
                        className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 py-1 pl-3 pr-1.5 text-sm font-medium text-brand-700"
                      >
                        {s.name}
                        <button
                          type="button"
                          onClick={() => removeStudent(String(s.id))}
                          aria-label={`Remove ${s.name}`}
                          className="rounded-full p-0.5 hover:bg-brand-100"
                        >
                          <X size={14} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            <p
              className={`flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm ${
                recipients === 0 ? "bg-amber-50 text-amber-900" : "bg-slate-50 text-slate-600"
              }`}
            >
              <Users size={16} className={recipients === 0 ? "text-amber-700" : "text-brand-600"} />
              {recipients === 0
                ? mode === "ALL"
                  ? "You have no active students yet."
                  : "Nobody selected yet."
                : `Will reach ${people(recipients)}.`}
            </p>

            <div>
              <label htmlFor="tm-title" className="mb-1.5 block text-sm font-medium">
                Title
              </label>
              <input
                id="tm-title"
                value={title}
                maxLength={100}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Example: Quiz on Friday"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="tm-message" className="mb-1.5 block text-sm font-medium">
                Message
              </label>
              <textarea
                id="tm-message"
                rows={4}
                maxLength={MAX_LENGTH}
                value={message}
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

        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <h2 className="font-semibold">Quick templates</h2>
          <p className="mb-3 text-sm text-slate-500">Fill the form in one click, then edit if needed.</p>
          <ul className="space-y-2">
            {templates.map((t) => (
              <li key={t.label}>
                <button
                  type="button"
                  onClick={() => {
                    setTitle(t.title);
                    setMessage(t.message);
                    setError("");
                    setNotice("");
                  }}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-left transition hover:border-brand-300 hover:bg-brand-50"
                >
                  <span className="block text-sm font-semibold">{t.label}</span>
                  <span className="block truncate text-xs text-slate-500">{t.title}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-semibold">Sent messages</h2>
          <span className="text-xs text-slate-500">{sent.length} total</span>
        </div>

        {sent.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">You have not sent any messages yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {sent.map((m) => (
              <li key={m.id} className="py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold">{m.title}</h3>
                      {sentLabel(m) && (
                        <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-medium text-violet-700">
                          {sentLabel(m)}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{m.message}</p>
                    <p className="mt-2 text-xs text-slate-400">
                      {fmtDateTime(m.sentAt)} &middot; Sent to {people(m.recipients)}
                    </p>
                  </div>
                  <button
                    onClick={() => setDeleteId(m.id)}
                    aria-label={`Delete ${m.title}`}
                    title="Delete"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {deleting && (
        <Modal title="Delete message" onClose={() => setDeleteId(null)}>
          <p className="text-sm text-slate-600">
            Remove <span className="font-semibold">{deleting.title}</span>? Students will no longer see it.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <button
              onClick={() => setDeleteId(null)}
              className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                notificationStore.remove(deleting.id);
                setDeleteId(null);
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