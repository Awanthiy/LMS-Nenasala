import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  CalendarDays,
  ClipboardCheck,
  Clock,
  Eye,
  MoreHorizontal,
  Pencil,
  Trash2,
  Users,
} from "lucide-react";
import { Modal } from "../../components/Modal";
import { api } from "../../api/client";
import { inputClass } from "../../components/StudentParts";
import { useTeacherContext } from "../../hooks/useTeacherContext";
import { CURRENT_MONTH, MONTHS, fmtDate, todayISO, useStudents } from "../../data/studentStore";
import {
  isOverdue,
  type Assignment,
  type AssignmentInput,
} from "../../data/assignmentStore";

type ModalState = null | { kind: "form"; editing?: Assignment } | { kind: "delete"; id: number };
type WithGrade = Assignment & { grade?: number; published?: boolean };
type ApiAssignment = {
  id: number;
  course: { name: string };
  grade?: number | null;
  month: string;
  title: string;
  instructions: string;
  deadline: string;
  maxMarks: number;
  createdAt: string;
  createdBy: string;
  published: boolean;
  submissions?: Array<{
    studentId: number;
    files: unknown;
    note?: string | null;
    submittedAt: string;
    status: "SUBMITTED" | "GRADED" | "RETURNED";
    marks?: number | null;
    comment?: string | null;
    markedAt?: string | null;
  }>;
};

function mapApiAssignment(a: ApiAssignment): WithGrade {
  return {
    id: a.id,
    course: a.course.name,
    grade: a.grade ?? undefined,
    month: a.month,
    title: a.title,
    instructions: a.instructions,
    deadline: a.deadline.slice(0, 10),
    maxMarks: a.maxMarks,
    createdAt: a.createdAt,
    createdBy: String(a.createdBy ?? ""),
    published: a.published,
    submissions: (a.submissions ?? []).map((s) => ({
      studentId: s.studentId,
      files: (Array.isArray(s.files) ? s.files : []) as Assignment["submissions"][number]["files"],
      note: s.note ?? "",
      submittedAt: s.submittedAt,
      status: s.status,
      marks: s.marks ?? undefined,
      comment: s.comment ?? undefined,
      markedAt: s.markedAt ?? undefined,
    })),
  };
}

const GRADES = [6, 7, 8, 9, 10, 11];
const MARK_CHOICES = [10, 20, 25, 50, 100];
const DEADLINE_CHOICES = [
  { label: "Tomorrow", days: 1 },
  { label: "In 3 days", days: 3 },
  { label: "In 1 week", days: 7 },
  { label: "In 2 weeks", days: 14 },
];
const INSTRUCTION_IDEAS = [
  "Do the work on paper, then upload a clear photo.",
  "Show all your steps.",
  "Write neatly and label everything.",
  "You can upload up to 5 photos or a PDF.",
];

const gradeOf = (a: Assignment) => (a as WithGrade).grade;
const monthName = (m: string) => m.split(" ")[0];

function plusDays(n: number) {
  return new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
}

function daysLeft(deadline: string) {
  return Math.round((Date.parse(deadline) - Date.parse(todayISO())) / 86400000);
}

function dueText(deadline: string) {
  const d = daysLeft(deadline);
  if (d < 0) return `Overdue by ${-d} ${d === -1 ? "day" : "days"}`;
  if (d === 0) return "Due today";
  if (d === 1) return "Due tomorrow";
  return `Due in ${d} days`;
}

function Pill({ label, count, active, onClick }: { label: string; count: number; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition ${
        active
          ? "bg-brand-600 text-white shadow-md shadow-brand-600/25"
          : "border border-slate-200 bg-white text-slate-600 hover:border-brand-300 hover:text-brand-700"
      }`}
    >
      {label}
      <span
        className={`flex h-5 min-w-[1.25rem] items-center justify-center rounded-full px-1.5 text-xs font-semibold ${
          active ? "bg-white/25 text-white" : "bg-slate-100 text-slate-500"
        }`}
      >
        {count}
      </span>
    </button>
  );
}

function Chip({ label, active, onClick }: { label: string; active?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-3 py-1 text-xs font-medium transition ${
        active
          ? "bg-brand-600 text-white"
          : "border border-slate-200 text-slate-600 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
      }`}
    >
      {label}
    </button>
  );
}

function FieldError({ text }: { text?: string }) {
  if (!text) return null;
  return (
    <p role="alert" className="mt-1 text-xs font-medium text-red-600">
      {text}
    </p>
  );
}

function AssignmentForm({
  courses,
  editing,
  defaultGrade,
  defaultMonth,
  studentCount,
  onCancel,
  onSave,
}: {
  courses: string[];
  editing?: Assignment;
  defaultGrade: number;
  defaultMonth: string;
  studentCount: (course: string, grade: number) => number;
  onCancel: () => void;
  onSave: (input: AssignmentInput & { grade: number }) => void;
}) {
  const [course, setCourse] = useState(editing?.course ?? courses[0] ?? "");
  const [grade, setGrade] = useState<number>((editing ? gradeOf(editing) : undefined) ?? defaultGrade);
  const [month, setMonth] = useState(editing?.month ?? defaultMonth);
  const [title, setTitle] = useState(editing?.title ?? "");
  const [instructions, setInstructions] = useState(editing?.instructions ?? "");
  const [deadline, setDeadline] = useState(editing?.deadline ?? plusDays(7));
  const [maxMarks, setMaxMarks] = useState(String(editing?.maxMarks ?? 10));
  const [errors, setErrors] = useState<Record<string, string>>({});

  function clear(key: string) {
    if (errors[key]) setErrors((e) => ({ ...e, [key]: "" }));
  }

  function addIdea(text: string) {
    setInstructions((prev) => {
      if (prev.includes(text)) return prev;
      return (prev.trim() ? `${prev.trim()} ${text}` : text).slice(0, 400);
    });
    clear("instructions");
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const max = Number(maxMarks);
    const next: Record<string, string> = {};

    if (!course) next.course = "Please choose a subject.";
    if (title.trim().length < 3) next.title = "Enter a title (at least 3 characters).";
    if (instructions.trim().length < 10) next.instructions = "Write the instructions (at least 10 characters).";
    if (!deadline) next.deadline = "Choose a deadline.";
    else if (!editing && deadline < todayISO()) next.deadline = "The deadline cannot be in the past.";
    if (!Number.isInteger(max) || max < 1 || max > 100) next.maxMarks = "Use a whole number from 1 to 100.";
    else if (editing) {
      const highest = editing.submissions.reduce((m, s) => Math.max(m, s.marks ?? 0), 0);
      if (max < highest) next.maxMarks = `A student already has ${highest} marks, so this cannot be lower.`;
    }

    setErrors(next);
    if (Object.keys(next).length > 0) return;
    onSave({ course, grade, month, title: title.trim(), instructions: instructions.trim(), deadline, maxMarks: max });
  }

  const previewOverdue = deadline !== "" && daysLeft(deadline) < 0;
  const students = course ? studentCount(course, grade) : 0;

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      {courses.length > 1 && (
        <div>
          <p className="mb-2 text-sm font-medium">Subject</p>
          <div className="flex flex-wrap gap-2">
            {courses.map((c) => (
              <button
                key={c}
                type="button"
                disabled={Boolean(editing)}
                onClick={() => setCourse(c)}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed ${
                  course === c ? "bg-brand-600 text-white" : "border border-slate-200 text-slate-600 hover:border-brand-300 disabled:opacity-50"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <p className="mb-2 text-sm font-medium">Grade</p>
        <div className="flex flex-wrap gap-2">
          {GRADES.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGrade(g)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                grade === g ? "bg-brand-600 text-white shadow-sm" : "border border-slate-200 text-slate-600 hover:border-brand-300"
              }`}
            >
              Grade {g}
            </button>
          ))}
        </div>
        <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-500">
          <Users size={13} />
          {students} active {students === 1 ? "student" : "students"} in Grade {grade} will see this
        </p>
      </div>

      <div>
        <p className="mb-2 text-sm font-medium">Month</p>
        <div className="flex flex-wrap gap-2">
          {MONTHS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMonth(m)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                month === m ? "bg-brand-600 text-white shadow-sm" : "border border-slate-200 text-slate-600 hover:border-brand-300"
              }`}
            >
              {monthName(m)}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-500">Only students whose month is paid can upload work.</p>
      </div>

      <div>
        <div className="flex items-baseline justify-between">
          <label htmlFor="a-title" className="mb-1.5 block text-sm font-medium">
            Title
          </label>
          <span className="text-xs text-slate-400">{title.length}/80</span>
        </div>
        <input
          id="a-title"
          value={title}
          maxLength={80}
          onChange={(e) => {
            setTitle(e.target.value);
            clear("title");
          }}
          placeholder="Example: Draw and label a plant cell"
          className={`${inputClass} ${errors.title ? "border-red-400" : ""}`}
        />
        <FieldError text={errors.title} />
      </div>

      <div>
        <div className="flex items-baseline justify-between">
          <label htmlFor="a-instructions" className="mb-1.5 block text-sm font-medium">
            Instructions for the student
          </label>
          <span className="text-xs text-slate-400">{instructions.length}/400</span>
        </div>
        <textarea
          id="a-instructions"
          rows={4}
          maxLength={400}
          value={instructions}
          onChange={(e) => {
            setInstructions(e.target.value);
            clear("instructions");
          }}
          placeholder="Tell the student what to do and what to upload."
          className={`${inputClass} resize-y ${errors.instructions ? "border-red-400" : ""}`}
        />
        <FieldError text={errors.instructions} />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {INSTRUCTION_IDEAS.map((t) => (
            <Chip key={t} label={`+ ${t}`} onClick={() => addIdea(t)} />
          ))}
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="a-deadline" className="mb-1.5 block text-sm font-medium">
            Deadline
          </label>
          <input
            id="a-deadline"
            type="date"
            value={deadline}
            onChange={(e) => {
              setDeadline(e.target.value);
              clear("deadline");
            }}
            className={`${inputClass} ${errors.deadline ? "border-red-400" : ""}`}
          />
          <FieldError text={errors.deadline} />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {DEADLINE_CHOICES.map((d) => (
              <Chip
                key={d.label}
                label={d.label}
                active={deadline === plusDays(d.days)}
                onClick={() => {
                  setDeadline(plusDays(d.days));
                  clear("deadline");
                }}
              />
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="a-max" className="mb-1.5 block text-sm font-medium">
            Maximum marks
          </label>
          <input
            id="a-max"
            inputMode="numeric"
            value={maxMarks}
            onChange={(e) => {
              setMaxMarks(e.target.value);
              clear("maxMarks");
            }}
            className={`${inputClass} ${errors.maxMarks ? "border-red-400" : ""}`}
          />
          <FieldError text={errors.maxMarks} />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {MARK_CHOICES.map((m) => (
              <Chip
                key={m}
                label={String(m)}
                active={maxMarks === String(m)}
                onClick={() => {
                  setMaxMarks(String(m));
                  clear("maxMarks");
                }}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">How students will see it</p>
        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h3 className="min-w-0 break-words text-sm font-semibold">{title.trim() || "Assignment title"}</h3>
            <span className={`inline-flex items-center gap-1 text-xs ${previewOverdue ? "font-medium text-red-700" : "text-slate-500"}`}>
              <CalendarDays size={12} />
              {deadline ? fmtDate(deadline) : "No deadline"} &middot; {maxMarks || "0"} marks
            </span>
          </div>
          <p className="mt-1 break-words text-sm text-slate-600">{instructions.trim() || "Your instructions will appear here."}</p>
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-slate-50"
        >
          Cancel
        </button>
        <button type="submit" className="rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">
          {editing ? "Save changes" : "Create assignment"}
        </button>
      </div>
    </form>
  );
}

export default function TeacherAssignments() {
  const teacher = useTeacherContext();
  const students = useStudents();
  const [all, setAll] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");

  async function loadAssignments() {
    try {
      setApiError("");
      const data = await api<ApiAssignment[]>("/assignments");
      setAll(data.map(mapApiAssignment));
    } catch (error) {
      setApiError(error instanceof Error ? error.message : "Could not load assignments.");
    } finally {
      setLoading(false);
    }
  }


  async function togglePublish(a: Assignment) {
    try {
      setApiError("");
      const published = (a as WithGrade).published === true;
      await api(`/assignments/${a.id}/publish`, {
        method: "PATCH",
        body: JSON.stringify({ published: !published }),
      });
      await loadAssignments();
    } catch (error) {
      setApiError(error instanceof Error ? error.message : "Could not update publishing status.");
    }
  }
  useEffect(() => {
    void loadAssignments();
  }, []);

  const [grade, setGrade] = useState<number>(8);
  const [month, setMonth] = useState<string>(MONTHS.includes(CURRENT_MONTH) ? CURRENT_MONTH : MONTHS[0]);
  const [modal, setModal] = useState<ModalState>(null);
  const [menuId, setMenuId] = useState<number | null>(null);

  const studentCount = (course: string, g: number) =>
    students.filter((s) => s.status === "ACTIVE" && String(s.grade) === String(g) && s.enrollments.some((e) => e.course === course)).length;

  const mine = useMemo(() => all.filter((a) => teacher.classes.includes(a.course)), [all, teacher.classes]);
  const inGrade = (a: Assignment, g: number) => !gradeOf(a) || gradeOf(a) === g;

  const rows = useMemo(
    () =>
      mine
        .filter((a) => inGrade(a, grade) && a.month === month)
        .map((a) => {
          const g = gradeOf(a) ?? grade;
          const roster = studentCount(a.course, g);
          const submitted = a.submissions.length;
          const toMark = a.submissions.filter((s) => s.status === "SUBMITTED").length;
          const marked = a.submissions.filter((s) => s.status === "GRADED").length;
          const sentBack = submitted - toMark - marked;
          const total = Math.max(roster, submitted);
          return { a, roster, submitted, toMark, marked, sentBack, total, overdue: isOverdue(a) };
        }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mine, students, grade, month]
  );

  const shown = rows
    .slice()
    .sort((x, y) => Number(y.toMark > 0) - Number(x.toMark > 0) || x.a.deadline.localeCompare(y.a.deadline));

  const totalToMark = mine.reduce((s, a) => s + a.submissions.filter((x) => x.status === "SUBMITTED").length, 0);
  const totalMarked = mine.reduce((s, a) => s + a.submissions.filter((x) => x.status === "GRADED").length, 0);

  const deleting = modal?.kind === "delete" ? all.find((a) => a.id === modal.id) : undefined;
  const subject = teacher.classes.join(", ") || "Your";

  return (
    <div className="w-full space-y-6">
      {apiError && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {apiError}
        </div>
      )}
      {loading && (
        <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-500">Loading assignments...</p>
      )}

      <section className="rounded-3xl border border-emerald-100 bg-emerald-50 px-5 py-5 sm:px-7">
        <span className="rounded-full bg-emerald-200/70 px-3 py-1 text-xs font-semibold text-emerald-900">Grade {grade}</span>
        <h1 className="mt-2 text-2xl font-bold text-emerald-950">{subject} assignments</h1>
        <p className="mt-1 text-sm text-emerald-800">
          {mine.length} {mine.length === 1 ? "assignment" : "assignments"} &middot; {totalToMark} to mark &middot; {totalMarked} marked
        </p>
      </section>

      <div>
        <p className="mb-2 text-sm font-semibold text-slate-700">Pick a grade</p>
        <div className="flex flex-wrap gap-2.5">
          {GRADES.map((g) => (
            <Pill key={g} label={`Grade ${g}`} count={mine.filter((a) => inGrade(a, g)).length} active={grade === g} onClick={() => setGrade(g)} />
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-semibold text-slate-700">Pick a month</p>
        <div className="flex flex-wrap gap-2.5">
          {MONTHS.map((m) => (
            <Pill
              key={m}
              label={monthName(m)}
              count={mine.filter((a) => inGrade(a, grade) && a.month === m).length}
              active={month === m}
              onClick={() => setMonth(m)}
            />
          ))}
        </div>
      </div>

      <h2 className="text-lg font-bold">
        {month} <span className="text-sm font-normal text-slate-500">&middot; Grade {grade}</span>
      </h2>

      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {shown.map(({ a, roster, submitted, toMark, marked, sentBack, total, overdue }) => {
          const pct = (n: number) => (total > 0 ? (n / total) * 100 : 0);
          const notSubmitted = Math.max(roster - submitted, 0);
          const edge = toMark > 0 ? "border-l-brand-500" : overdue ? "border-l-red-400" : "border-l-slate-200";
          const chip = overdue ? "bg-red-50 text-red-700" : daysLeft(a.deadline) <= 2 ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-600";
          return (
            <li key={a.id} className={`flex flex-col gap-3 rounded-2xl border border-l-4 border-slate-200 bg-white p-4 shadow-sm sm:p-5 ${edge}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                  {gradeOf(a) ? `Grade ${gradeOf(a)}` : "All grades"} &middot; {a.month}
                </span>
                <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${chip}`}>
                  {overdue ? <AlertCircle size={12} /> : <Clock size={12} />}
                  {dueText(a.deadline)}
                </span>
              </div>

              <div>
                <h3 className="text-base font-semibold">{a.title}</h3>
                <p className="text-xs text-slate-500">
                  {a.maxMarks} marks &middot; Deadline {fmtDate(a.deadline)}
                </p>
              </div>

              <div>
                <div className="flex h-2 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full bg-green-500" style={{ width: `${pct(marked)}%` }} />
                  <div className="h-full bg-brand-500" style={{ width: `${pct(toMark)}%` }} />
                  <div className="h-full bg-violet-400" style={{ width: `${pct(sentBack)}%` }} />
                </div>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <i className="h-2 w-2 rounded-full bg-green-500" />
                    {marked} marked
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <i className="h-2 w-2 rounded-full bg-brand-500" />
                    {toMark} to mark
                  </span>
                  {sentBack > 0 && (
                    <span className="inline-flex items-center gap-1.5">
                      <i className="h-2 w-2 rounded-full bg-violet-400" />
                      {sentBack} sent back
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5">
                    <i className="h-2 w-2 rounded-full bg-slate-300" />
                    {notSubmitted} not submitted
                  </span>
                </div>
              </div>

              <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                <Link
                  to={`/teacher/assignments/${a.id}`}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
                    toMark > 0
                      ? "bg-brand-600 text-white hover:bg-brand-700"
                      : "border border-slate-200 text-slate-700 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
                  }`}
                >
                  {toMark > 0 ? <ClipboardCheck size={14} /> : <Eye size={14} />}
                  {toMark > 0 ? `Mark ${toMark} ${toMark === 1 ? "submission" : "submissions"}` : submitted > 0 ? "View results" : "Open"}
                </Link>
                <button
                  onClick={() => setModal({ kind: "form", editing: a })}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
                >
                  <Pencil size={14} />
                  Edit
                </button>

                <button
                  onClick={() => void togglePublish(a)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold ${
                    (a as WithGrade).published
                      ? "border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                      : "bg-emerald-600 text-white hover:bg-emerald-700"
                  }`}
                >
                  {(a as WithGrade).published ? "Unpublish" : "Publish"}
                </button>
                <div className="relative ml-auto">
                  <button
                    onClick={() => setMenuId(menuId === a.id ? null : a.id)}
                    aria-label={`More options for ${a.title}`}
                    aria-expanded={menuId === a.id}
                    className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <MoreHorizontal size={16} />
                  </button>
                  {menuId === a.id && (
                    <>
                      <button type="button" aria-label="Close menu" className="fixed inset-0 z-10 cursor-default" onClick={() => setMenuId(null)} />
                      <div className="absolute bottom-full right-0 z-20 mb-1 w-40 rounded-xl border border-slate-200 bg-white p-1 shadow-lg">
                        <button
                          onClick={() => {
                            setMenuId(null);
                            setModal({ kind: "delete", id: a.id });
                          }}
                          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-red-700 hover:bg-red-50"
                        >
                          <Trash2 size={15} />
                          Delete
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </li>
          );
        })}

        {shown.length === 0 && (
          <li className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-12 text-center text-sm text-slate-500">
            No assignments here yet.{" "}
            <Link to={`/teacher/subjects?grade=${grade}&month=${encodeURIComponent(month)}`} className="font-semibold text-brand-700 hover:underline">
              Add them from the Lessons page
            </Link>
            .
          </li>
        )}
      </ul>

      {modal?.kind === "form" && (
        <Modal title={modal.editing ? "Edit assignment" : "New assignment"} onClose={() => setModal(null)}>
          <AssignmentForm
            courses={teacher.classes}
            editing={modal.editing}
            defaultGrade={grade}
            defaultMonth={month}
            studentCount={studentCount}
            onCancel={() => setModal(null)}
            onSave={async (input) => {
              try {
                setApiError("");
                const payload = {
                  course: input.course,
                  grade: input.grade,
                  month: input.month,
                  title: input.title,
                  instructions: input.instructions,
                  deadline: input.deadline,
                  maxMarks: input.maxMarks,
                };

                if (modal.editing) {
                  await api(`/assignments/${modal.editing.id}`, {
                    method: "PATCH",
                    body: JSON.stringify(payload),
                  });
                } else {
                  await api("/assignments", {
                    method: "POST",
                    body: JSON.stringify(payload),
                  });
                }

                await loadAssignments();
                setGrade(input.grade);
                setMonth(input.month);
                setModal(null);
              } catch (error) {
                setApiError(error instanceof Error ? error.message : "Could not save assignment.");
              }
            }}
          />
        </Modal>
      )}

      {deleting && (
        <Modal title="Delete assignment" onClose={() => setModal(null)}>
          <p className="text-sm text-slate-600">
            Delete <span className="font-semibold">{deleting.title}</span>?
            {deleting.submissions.length > 0 &&
              ` The ${deleting.submissions.length} ${deleting.submissions.length === 1 ? "submission" : "submissions"} and any marks will be removed too.`}{" "}
            This cannot be undone.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <button onClick={() => setModal(null)} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-slate-50">
              Cancel
            </button>
            <button
              onClick={async () => {
                try {
                  setApiError("");
                  await api(`/assignments/${deleting.id}`, { method: "DELETE" });
                  await loadAssignments();
                  setModal(null);
                } catch (error) {
                  setApiError(error instanceof Error ? error.message : "Could not delete assignment.");
                }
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

