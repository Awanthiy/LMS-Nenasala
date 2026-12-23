import { useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  BookOpen,
  ClipboardCheck,
  Clock,
  Eye,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { Modal } from "../../components/Modal";
import { SelectBox } from "../../components/ListParts";
import { inputClass } from "../../components/StudentParts";
import { useTeacherContext } from "../../hooks/useTeacherContext";
import { CURRENT_MONTH, MONTHS, fmtDate, todayISO, useStudents } from "../../data/studentStore";
import {
  assignmentStore,
  isOverdue,
  useAssignments,
  type Assignment,
  type AssignmentInput,
} from "../../data/assignmentStore";

type ModalState = null | { kind: "form"; editing?: Assignment } | { kind: "delete"; id: number };
type StatusFilter = "ALL" | "TOMARK" | "OVERDUE";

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

function AssignmentForm({
  courses,
  editing,
  onCancel,
  onSave,
}: {
  courses: string[];
  editing?: Assignment;
  onCancel: () => void;
  onSave: (input: AssignmentInput) => void;
}) {
  const [course, setCourse] = useState(editing?.course ?? courses[0] ?? "");
  const [month, setMonth] = useState(editing?.month ?? CURRENT_MONTH);
  const [title, setTitle] = useState(editing?.title ?? "");
  const [instructions, setInstructions] = useState(editing?.instructions ?? "");
  const [deadline, setDeadline] = useState(editing?.deadline ?? plusDays(7));
  const [maxMarks, setMaxMarks] = useState(String(editing?.maxMarks ?? 10));
  const [error, setError] = useState("");

  function submit(e: FormEvent) {
    e.preventDefault();
    const max = Number(maxMarks);

    if (!course) return setError("Please choose a subject.");
    if (title.trim().length < 3) return setError("Please enter a title (at least 3 characters).");
    if (instructions.trim().length < 10) return setError("Please write the instructions (at least 10 characters).");
    if (!deadline) return setError("Please choose a deadline.");
    if (!editing && deadline < todayISO()) return setError("The deadline cannot be in the past.");
    if (!Number.isInteger(max) || max < 1 || max > 100) return setError("Maximum marks must be a whole number from 1 to 100.");

    if (editing) {
      const highest = editing.submissions.reduce((m, s) => Math.max(m, s.marks ?? 0), 0);
      if (max < highest) return setError(`A student already has ${highest} marks, so the maximum cannot be lower than that.`);
    }

    onSave({ course, month, title: title.trim(), instructions: instructions.trim(), deadline, maxMarks: max });
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {error && (
        <div role="alert" className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="a-course" className="mb-1.5 block text-sm font-medium">
            Subject
          </label>
          <select
            id="a-course"
            value={course}
            disabled={Boolean(editing)}
            onChange={(e) => setCourse(e.target.value)}
            className={`${inputClass} bg-white disabled:bg-slate-50 disabled:text-slate-600`}
          >
            {courses.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="a-month" className="mb-1.5 block text-sm font-medium">
            Month
          </label>
          <select id="a-month" value={month} onChange={(e) => setMonth(e.target.value)} className={`${inputClass} bg-white`}>
            {MONTHS.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="a-title" className="mb-1.5 block text-sm font-medium">
          Title
        </label>
        <input
          id="a-title"
          value={title}
          maxLength={80}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Example: Draw and label a plant cell"
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="a-instructions" className="mb-1.5 block text-sm font-medium">
          Instructions for the student
        </label>
        <textarea
          id="a-instructions"
          rows={4}
          maxLength={400}
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
          placeholder="Tell the student what to do and what to upload."
          className={`${inputClass} resize-y`}
        />
        <p className="mt-1 text-right text-xs text-slate-400">{instructions.length}/400</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="a-deadline" className="mb-1.5 block text-sm font-medium">
            Deadline
          </label>
          <input
            id="a-deadline"
            type="date"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="a-max" className="mb-1.5 block text-sm font-medium">
            Maximum marks
          </label>
          <input
            id="a-max"
            inputMode="numeric"
            value={maxMarks}
            onChange={(e) => setMaxMarks(e.target.value)}
            className={inputClass}
          />
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
        >
          {editing ? "Save changes" : "Create assignment"}
        </button>
      </div>
    </form>
  );
}

export default function TeacherAssignments() {
  const teacher = useTeacherContext();
  const students = useStudents();
  const all = useAssignments();

  const [courseFilter, setCourseFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [modal, setModal] = useState<ModalState>(null);
  const [menuId, setMenuId] = useState<number | null>(null);

  const rows = useMemo(
    () =>
      all
        .filter((a) => teacher.classes.includes(a.course))
        .map((a) => {
          const roster = students.filter(
            (s) => s.status === "ACTIVE" && s.enrollments.some((e) => e.course === a.course)
          ).length;
          const submitted = a.submissions.length;
          const toMark = a.submissions.filter((s) => s.status === "SUBMITTED").length;
          const marked = a.submissions.filter((s) => s.status === "GRADED").length;
          const sentBack = submitted - toMark - marked;
          const total = Math.max(roster, submitted);
          return { a, roster, submitted, toMark, marked, sentBack, total, overdue: isOverdue(a) };
        }),
    [all, students, teacher.classes]
  );

  const inCourse = rows.filter((r) => courseFilter === "ALL" || r.a.course === courseFilter);
  const counts = {
    ALL: inCourse.length,
    TOMARK: inCourse.filter((r) => r.toMark > 0).length,
    OVERDUE: inCourse.filter((r) => r.overdue).length,
  };

  const shown = inCourse
    .filter((r) => statusFilter === "ALL" || (statusFilter === "TOMARK" ? r.toMark > 0 : r.overdue))
    .slice()
    .sort((x, y) => Number(y.toMark > 0) - Number(x.toMark > 0) || x.a.deadline.localeCompare(y.a.deadline));

  const pills: { key: StatusFilter; label: string }[] = [
    { key: "ALL", label: "All" },
    { key: "TOMARK", label: "To mark" },
    { key: "OVERDUE", label: "Past deadline" },
  ];

  const deleting = modal?.kind === "delete" ? all.find((a) => a.id === modal.id) : undefined;

  return (
    <div className="w-full space-y-5 sm:space-y-6">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-emerald-100 bg-emerald-50 px-5 py-5 sm:px-7">
        <div>
          <h1 className="text-2xl font-bold text-emerald-950">Assignments</h1>
          <p className="mt-1 text-sm text-emerald-800">
            Create assignments and mark the work students upload.
          </p>
        </div>
        <button
          onClick={() => setModal({ kind: "form" })}
          disabled={teacher.classes.length === 0}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
        >
          <Plus size={16} />
          New assignment
        </button>
      </section>

      <div className="flex flex-wrap items-center gap-2">
        {pills.map((p) => {
          const active = statusFilter === p.key;
          return (
            <button
              key={p.key}
              onClick={() => setStatusFilter(p.key)}
              aria-pressed={active}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                active
                  ? "bg-brand-600 text-white shadow-sm"
                  : "border border-slate-200 bg-white text-slate-600 hover:border-brand-300"
              }`}
            >
              {p.label}
              <span className={`rounded-full px-2 text-xs ${active ? "bg-white/25" : "bg-slate-100"}`}>{counts[p.key]}</span>
            </button>
          );
        })}
        <div className="w-full sm:ml-auto sm:w-64">
          <SelectBox icon={BookOpen} value={courseFilter} onChange={setCourseFilter} label="Filter by subject">
            <option value="ALL">All my subjects</option>
            {teacher.classes.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </SelectBox>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-12 text-center text-sm text-slate-500">
          No assignments yet. Press New assignment to create the first one.
        </p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {shown.map(({ a, roster, submitted, toMark, marked, sentBack, total, overdue }) => {
            const pct = (n: number) => (total > 0 ? (n / total) * 100 : 0);
            const notSubmitted = Math.max(roster - submitted, 0);
            const edge = toMark > 0 ? "border-l-brand-500" : overdue ? "border-l-red-400" : "border-l-slate-200";
            const chip = overdue ? "bg-red-50 text-red-700" : daysLeft(a.deadline) <= 2 ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-600";
            return (
              <li key={a.id} className={`flex flex-col gap-3 rounded-2xl border border-l-4 border-slate-200 bg-white p-4 shadow-sm sm:p-5 ${edge}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                    {a.course} &middot; {a.month}
                  </span>
                  <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${chip}`}>
                    {overdue ? <AlertCircle size={12} /> : <Clock size={12} />}
                    {dueText(a.deadline)}
                  </span>
                </div>

                <div>
                  <h2 className="text-base font-semibold">{a.title}</h2>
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
                        <button
                          type="button"
                          aria-label="Close menu"
                          className="fixed inset-0 z-10 cursor-default"
                          onClick={() => setMenuId(null)}
                        />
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

          {statusFilter === "ALL" && teacher.classes.length > 0 && (
            <li>
              <button
                onClick={() => setModal({ kind: "form" })}
                className="flex h-full min-h-[11rem] w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 text-sm font-medium text-slate-500 transition hover:border-brand-400 hover:bg-brand-50 hover:text-brand-700"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100">
                  <Plus size={20} />
                </span>
                Add an assignment
              </button>
            </li>
          )}
        </ul>
      )}

      {rows.length > 0 && shown.length === 0 && (
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500">
          No assignments match.
        </p>

)}

      {modal?.kind === "form" && (
        <Modal title={modal.editing ? "Edit assignment" : "New assignment"} onClose={() => setModal(null)}>
          <AssignmentForm
            courses={teacher.classes}
            editing={modal.editing}
            onCancel={() => setModal(null)}
            onSave={(input) => {
              if (modal.editing) assignmentStore.update(modal.editing.id, input);
              else assignmentStore.add(input, teacher.name);
              setModal(null);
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
            <button
              onClick={() => setModal(null)}
              className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                assignmentStore.remove(deleting.id);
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
