import { useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Filter,
  Inbox,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { Modal } from "../../components/Modal";
import { SelectBox, Stat } from "../../components/ListParts";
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

function plusDays(n: number) {
  return new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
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
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [modal, setModal] = useState<ModalState>(null);

  const rows = useMemo(
    () =>
      all
        .filter((a) => teacher.classes.includes(a.course))
        .map((a) => ({
          a,
          roster: students.filter((s) => s.status === "ACTIVE" && s.enrollments.some((e) => e.course === a.course)).length,
          submitted: a.submissions.length,
          toMark: a.submissions.filter((s) => s.status === "SUBMITTED").length,
          marked: a.submissions.filter((s) => s.status === "GRADED").length,
          overdue: isOverdue(a),
        })),
    [all, students, teacher.classes]
  );

  const shown = rows
    .filter((r) => courseFilter === "ALL" || r.a.course === courseFilter)
    .filter((r) => statusFilter === "ALL" || (statusFilter === "TOMARK" ? r.toMark > 0 : r.overdue))
    .slice()
    .sort((x, y) => Number(y.toMark > 0) - Number(x.toMark > 0) || x.a.deadline.localeCompare(y.a.deadline));

  const totalToMark = rows.reduce((s, r) => s + r.toMark, 0);
  const totalMarked = rows.reduce((s, r) => s + r.marked, 0);
  const overdueCount = rows.filter((r) => r.overdue).length;

  const deleting = modal?.kind === "delete" ? all.find((a) => a.id === modal.id) : undefined;

  return (
    <div className="w-full space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">Create assignments and mark the work students upload.</p>
        <button
          onClick={() => setModal({ kind: "form" })}
          disabled={teacher.classes.length === 0}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
        >
          <Plus size={16} />
          New assignment
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat label="Assignments" value={rows.length} icon={ClipboardCheck} tint="bg-brand-50 text-brand-700" />
        <Stat
          label="To mark"
          value={totalToMark}
          icon={Inbox}
          tint={totalToMark > 0 ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-600"}
        />
        <Stat label="Marked" value={totalMarked} icon={CheckCircle2} tint="bg-green-50 text-green-700" />
        <Stat
          label="Past deadline"
          value={overdueCount}
          icon={Clock}
          tint={overdueCount > 0 ? "bg-red-50 text-red-700" : "bg-slate-100 text-slate-600"}
        />
      </div>

      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:grid-cols-2 sm:p-4">
        <SelectBox icon={BookOpen} value={courseFilter} onChange={setCourseFilter} label="Filter by subject">
          <option value="ALL">All my subjects</option>
          {teacher.classes.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </SelectBox>
        <SelectBox icon={Filter} value={statusFilter} onChange={setStatusFilter} label="Filter by status">
          <option value="ALL">All assignments</option>
          <option value="TOMARK">Needs marking</option>
          <option value="OVERDUE">Past deadline</option>
        </SelectBox>
      </div>

      {shown.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-12 text-center text-sm text-slate-500">
          {rows.length === 0 ? "No assignments yet. Press New assignment to create the first one." : "No assignments match."}
        </p>
      ) : (
        <ul className="space-y-3">
          {shown.map(({ a, roster, submitted, toMark, overdue }) => {
            const percent = roster > 0 ? Math.round((submitted / roster) * 100) : 0;
            return (
              <li key={a.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 basis-64">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-semibold">{a.title}</h2>
                      {toMark > 0 && (
                        <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                          {toMark} to mark
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-sm text-slate-500">
                      {a.course} &middot; {a.month} &middot; {a.maxMarks} marks
                    </p>
                    <p className={`mt-0.5 text-sm ${overdue ? "font-medium text-red-700" : "text-slate-500"}`}>
                      {overdue ? "Deadline passed: " : "Deadline: "}
                      {fmtDate(a.deadline)}
                    </p>
                  </div>

                  <div className="w-full sm:w-52">
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-brand-500" style={{ width: `${percent}%` }} />
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {submitted} of {roster} submitted
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Link
                    to={`/teacher/assignments/${a.id}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-700"
                  >
                    {toMark > 0 ? "Mark work" : "Open"}
                  </Link>
                  <button
                    onClick={() => setModal({ kind: "form", editing: a })}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
                  >
                    <Pencil size={14} />
                    Edit
                  </button>
                  <button
                    onClick={() => setModal({ kind: "delete", id: a.id })}
                    aria-label={`Delete ${a.title}`}
                    title="Delete"
                    className="ml-auto rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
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
