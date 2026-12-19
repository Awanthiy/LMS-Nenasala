import { useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, FileImage, FileText, Lock } from "lucide-react";
import { Modal } from "../../components/Modal";
import { inputClass } from "../../components/StudentParts";
import { useTeacherContext } from "../../hooks/useTeacherContext";
import { fmtDate, fmtDateTime, useStudents, type Student } from "../../data/studentStore";
import { isOpen } from "../../data/portalStore";
import {
  assignmentStore,
  formatMarks,
  isOverdue,
  useAssignments,
  type Assignment,
  type Submission,
} from "../../data/assignmentStore";

type RowStatus = "TOMARK" | "MARKED" | "RETURNED" | "NONE" | "LOCKED";
type Filter = "ALL" | "TOMARK" | "MARKED" | "RETURNED" | "NONE";

interface Row {
  student: Student;
  submission?: Submission;
  status: RowStatus;
}

function StatusPill({ row, max }: { row: Row; max: number }) {
  switch (row.status) {
    case "TOMARK":
      return <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800">To mark</span>;
    case "MARKED":
      return (
        <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">
          {formatMarks(row.submission?.marks ?? 0)} / {max}
        </span>
      );
    case "RETURNED":
      return <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-medium text-violet-700">Sent back</span>;
    case "LOCKED":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-500">
          <Lock size={12} />
          Month locked
        </span>
      );
    default:
      return <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">Not submitted</span>;
  }
}

function MarkForm({
  assignment,
  student,
  submission,
  onCancel,
  onMark,
  onSendBack,
}: {
  assignment: Assignment;
  student: Student;
  submission: Submission;
  onCancel: () => void;
  onMark: (marks: number, comment: string) => void;
  onSendBack: (comment: string) => void;
}) {
  const [marks, setMarks] = useState(submission.marks !== undefined ? String(submission.marks) : "");
  const [comment, setComment] = useState(submission.comment ?? "");
  const [error, setError] = useState("");

  function save(e: FormEvent) {
    e.preventDefault();
    const value = Number(marks);
    if (marks.trim() === "" || !Number.isFinite(value)) return setError("Enter the marks.");
    if (value < 0 || value > assignment.maxMarks) return setError(`Marks must be between 0 and ${assignment.maxMarks}.`);
    if (Math.round(value * 10) !== value * 10) return setError("Use at most one decimal place, like 7.5.");
    onMark(value, comment.trim());
  }

  function sendBack() {
    if (comment.trim().length < 5) return setError("Write a comment that tells the student what to fix.");
    onSendBack(comment.trim());
  }

  return (
    <form onSubmit={save} className="space-y-4" noValidate>
      <div>
        <p className="text-sm font-semibold">{student.name}</p>
        <p className="text-xs text-slate-500">
          {student.regNo} &middot; Submitted {fmtDateTime(submission.submittedAt)}
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 p-3">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Uploaded work</p>
        <ul className="space-y-2">
          {submission.files.map((f) => (
            <li key={f.name} className="flex items-center gap-3 rounded-lg bg-slate-50 px-3 py-2 text-sm">
              {f.kind === "image" ? (
                <FileImage size={18} className="shrink-0 text-sky-600" />
              ) : (
                <FileText size={18} className="shrink-0 text-amber-600" />
              )}
              <span className="min-w-0 flex-1 truncate">{f.name}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-slate-500">
          The photo or PDF will open here once file storage is connected. For now only the file names show.
        </p>
        {submission.note && (
          <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
            <span className="font-medium">Student note: </span>
            {submission.note}
          </p>
        )}
      </div>

      {error && (
        <div role="alert" className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      <div>
        <label htmlFor="m-marks" className="mb-1.5 block text-sm font-medium">
          Marks (out of {assignment.maxMarks})
        </label>
        <input
          id="m-marks"
          inputMode="decimal"
          value={marks}
          onChange={(e) => {
            setMarks(e.target.value);
            setError("");
          }}
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="m-comment" className="mb-1.5 block text-sm font-medium">
          Comment for the student
        </label>
        <textarea
          id="m-comment"
          rows={3}
          maxLength={300}
          value={comment}
          onChange={(e) => {
            setComment(e.target.value);
            setError("");
          }}
          placeholder="Write something kind and helpful."
          className={`${inputClass} resize-y`}
        />
      </div>

      <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={sendBack}
          className="rounded-lg border border-violet-300 px-4 py-2.5 text-sm font-semibold text-violet-700 hover:bg-violet-50"
        >
          Send back for another try
        </button>
        <button
          type="submit"
          className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
        >
          Save marks
        </button>
      </div>
    </form>
  );
}

export default function TeacherAssignmentDetail() {
  const teacher = useTeacherContext();
  const { id } = useParams();
  const all = useAssignments();
  const students = useStudents();

  const [filter, setFilter] = useState<Filter>("ALL");
  const [markingId, setMarkingId] = useState<number | null>(null);

  const assignment = all.find((a) => a.id === Number(id));

  if (!assignment || !teacher.classes.includes(assignment.course)) {
    return (
      <div className="space-y-4">
        <Link
          to="/teacher/assignments"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-brand-700"
        >
          <ArrowLeft size={16} /> Back to assignments
        </Link>
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500">
          We could not find this assignment. This is sample data, so assignments you added earlier disappear when the page is refreshed.
        </p>
      </div>
    );
  }

  const a = assignment;
  const overdue = isOverdue(a);

  const rows: Row[] = students
    .filter((s) => s.status === "ACTIVE" && s.enrollments.some((e) => e.course === a.course))
    .map((s) => {
      const submission = a.submissions.find((x) => x.studentId === s.id);
      let status: RowStatus;
      if (submission) status = submission.status === "SUBMITTED" ? "TOMARK" : submission.status === "GRADED" ? "MARKED" : "RETURNED";
      else status = isOpen(s, a.course, a.month) ? "NONE" : "LOCKED";
      return { student: s, submission, status };
    })
    .sort((x, y) => {
      const order: Record<RowStatus, number> = { TOMARK: 0, RETURNED: 1, NONE: 2, LOCKED: 3, MARKED: 4 };
      return order[x.status] - order[y.status] || x.student.name.localeCompare(y.student.name);
    });

  const counts: Record<Filter, number> = {
    ALL: rows.length,
    TOMARK: rows.filter((r) => r.status === "TOMARK").length,
    MARKED: rows.filter((r) => r.status === "MARKED").length,
    RETURNED: rows.filter((r) => r.status === "RETURNED").length,
    NONE: rows.filter((r) => r.status === "NONE" || r.status === "LOCKED").length,
  };

  const shown = rows.filter((r) => {
    if (filter === "ALL") return true;
    if (filter === "NONE") return r.status === "NONE" || r.status === "LOCKED";
    return r.status === filter;
  });

  const marking = markingId !== null ? rows.find((r) => r.student.id === markingId) : undefined;

  const tabs: { key: Filter; label: string }[] = [
    { key: "ALL", label: "All" },
    { key: "TOMARK", label: "To mark" },
    { key: "MARKED", label: "Marked" },
    { key: "RETURNED", label: "Sent back" },
    { key: "NONE", label: "Not submitted" },
  ];

  return (
    <div className="w-full space-y-5">
      <Link
        to="/teacher/assignments"
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-brand-700"
      >
        <ArrowLeft size={16} /> Back to assignments
      </Link>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-xl font-bold">{a.title}</h2>
          {overdue && (
            <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-700">Deadline passed</span>
          )}
        </div>
        <p className="mt-0.5 text-sm text-slate-500">
          {a.course} &middot; {a.month} &middot; {a.maxMarks} marks &middot; Deadline {fmtDate(a.deadline)}
        </p>
        <p className="mt-3 text-sm text-slate-700">{a.instructions}</p>
      </section>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter students">
        {tabs.map((t) => {
          const active = filter === t.key;
          return (
            <button
              key={t.key}
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(t.key)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                active
                  ? "bg-brand-600 text-white shadow-sm"
                  : "border border-slate-200 bg-white text-slate-600 hover:border-brand-300"
              }`}
            >
              {t.label}
              <span className={`rounded-full px-1.5 text-xs ${active ? "bg-white/25" : "bg-slate-100"}`}>
                {counts[t.key]}
              </span>
            </button>
          );
        })}
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        {shown.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">No students here.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {shown.map((r) => (
              <li key={r.student.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-800">
                  {r.student.name.charAt(0)}
                </div>
                <div className="min-w-0 flex-1 basis-44">
                  <p className="truncate text-sm font-semibold">{r.student.name}</p>
                  <p className="truncate text-xs text-slate-500">
                    {r.student.regNo}
                    {r.submission ? ` \u00B7 Submitted ${fmtDateTime(r.submission.submittedAt)}` : ""}
                  </p>
                </div>
                <StatusPill row={r} max={a.maxMarks} />
                <div className="flex w-28 justify-end">
                  {r.submission && (
                    <button
                      onClick={() => setMarkingId(r.student.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                        r.status === "TOMARK"
                          ? "bg-brand-600 text-white hover:bg-brand-700"
                          : "border border-slate-200 text-slate-700 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
                      }`}
                    >
                      {r.status === "TOMARK" ? "Mark" : "Review"}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
          Students whose month is not paid cannot submit, so they show as locked. Inactive students are not listed.
        </p>
      </section>

      {marking && marking.submission && (
        <Modal title="Mark the work" onClose={() => setMarkingId(null)}>
          <MarkForm
            key={marking.student.id}
            assignment={a}
            student={marking.student}
            submission={marking.submission}
            onCancel={() => setMarkingId(null)}
            onMark={(marks, comment) => {
              assignmentStore.mark(a.id, marking.student.id, marks, comment);
              setMarkingId(null);
            }}
            onSendBack={(comment) => {
              assignmentStore.sendBack(a.id, marking.student.id, comment);
              setMarkingId(null);
            }}
          />
        </Modal>
      )}
    </div>
  );
}
