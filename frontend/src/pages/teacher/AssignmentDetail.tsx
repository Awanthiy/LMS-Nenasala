import { useEffect, useState } from "react";
import { api } from "../../api/client";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Clock, FileImage, FileText, Lock, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { inputClass } from "../../components/StudentParts";
import { useTeacherContext } from "../../hooks/useTeacherContext";
import { fmtDate, fmtDateTime, type Student } from "../../data/studentStore";
import { isOpen } from "../../data/portalStore";
import {
  formatMarks,
  isOverdue,

  type Assignment,
  type Submission,
  type SubmissionFile,
} from "../../data/assignmentStore";
import { samplePage } from "../../utils/samplePage";

type RowStatus = "TOMARK" | "MARKED" | "RETURNED" | "NONE" | "LOCKED";
type Filter = "ALL" | "TOMARK" | "MARKED" | "RETURNED" | "NONE";
type ApiSubmission = {
  id: number;
  studentId: number;
  files: unknown;
  note: string;
  submittedAt: string;
  status: "SUBMITTED" | "GRADED" | "RETURNED";
  marks: number | null;
  comment: string | null;
  markedAt: string | null;
};

type ApiAssignment = {
  id: number;
  courseId: number;
  grade: number | null;
  month: string;
  title: string;
  instructions: string;
  deadline: string;
  maxMarks: number;
  createdAt: string;
  attachment: unknown;
  course: { id: number; name: string };
  teacher?: { user?: { name?: string } };
  submissions: ApiSubmission[];
};

type ApiStudent = {
  id: number;
  phone: string;
  grade: number;
  batch: string;
  guardianName: string;
  guardianPhone: string;
  user: {
    name: string;
    username: string;
    status: "ACTIVE" | "INACTIVE";
    createdAt: string;
  };
  enrollments: {
    id: number;
    course: { id: number; name: string };
    payments: { month: string; status: string; amount: number }[];
  }[];
};

function mapApiStudent(s: ApiStudent): Student {
  return {
    id: s.id,
    name: s.user.name,
    regNo: s.user.username,
    phone: s.phone,
    batch: s.batch,
    grade: s.grade,
    status: s.user.status,
    joined: s.user.createdAt,
    guardianName: s.guardianName,
    guardianPhone: s.guardianPhone,
    lastLogin: null,
    notes: "",
    enrollments: s.enrollments.map((e) => ({
      course: e.course.name,
      payments: e.payments.map((p) => ({
        month: new Date(p.month).toISOString().slice(0, 7),
        status: p.status,
        amount: p.amount,
      })),
    })),
  } as unknown as Student;
}

function mapApiAssignment(a: ApiAssignment): Assignment {
  return {
    id: a.id,
    course: a.course.name,
    month: a.month,
    grade: a.grade ?? undefined,
    title: a.title,
    instructions: a.instructions,
    deadline: a.deadline,
    maxMarks: a.maxMarks,
    createdAt: a.createdAt,
    createdBy: a.teacher?.user?.name ?? "",
    attachment: (Array.isArray(a.attachment) ? a.attachment[0] : a.attachment) as Assignment["attachment"],
    submissions: (a.submissions ?? []).map((s) => ({
      id: s.id,
      studentId: s.studentId,
      files: (s.files ?? []) as SubmissionFile[],
      note: s.note ?? "",
      submittedAt: s.submittedAt,
      status: s.status,
      marks: s.marks ?? undefined,
      comment: s.comment ?? undefined,
      markedAt: s.markedAt ?? undefined,
    })),
  };
}

interface Row {
  student: Student;
  submission?: Submission;
  status: RowStatus;
}

const QUICK_NOTES = [
  "Well done!",
  "Neat and clear.",
  "Check your spelling.",
  "Please show your steps.",
  "Draw it a little bigger.",
];

function ratingOf(marks: number, max: number) {
  const p = max > 0 ? (marks / max) * 100 : 0;
  if (p >= 90) return { label: "Excellent", tone: "bg-green-100 text-green-800" };
  if (p >= 75) return { label: "Very good", tone: "bg-emerald-100 text-emerald-800" };
  if (p >= 50) return { label: "Good effort", tone: "bg-amber-100 text-amber-800" };
  return { label: "Needs more work", tone: "bg-rose-100 text-rose-800" };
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

function WorkViewer({ files, studentName }: { files: SubmissionFile[]; studentName: string }) {
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  const f = files[index] ?? files[0];

  if (!f) {
    return (
      <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
        No file was uploaded.
      </section>
    );
  }

  const realPdf = f.kind === "pdf" && Boolean(f.url);
  const src = f.url ?? samplePage(f.name, f.kind, studentName);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex min-w-0 items-center gap-2 font-semibold">
          {f.kind === "image" ? (
            <FileImage size={18} className="shrink-0 text-sky-600" />
          ) : (
            <FileText size={18} className="shrink-0 text-amber-600" />
          )}
          <span className="truncate">{f.name}</span>
        </h2>
        {!realPdf && (
          <button
            type="button"
            onClick={() => setZoom((z) => !z)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            {zoom ? <ZoomOut size={14} /> : <ZoomIn size={14} />}
            {zoom ? "Fit to width" : "Zoom in"}
          </button>
        )}
      </div>

      <div className="max-h-[72vh] overflow-auto rounded-xl border border-slate-200 bg-slate-100">
        {realPdf ? (
          <iframe src={f.url} title={f.name} className="h-[70vh] w-full" />
        ) : (
          <img src={src} alt={`Work: ${f.name}`} className={zoom ? "w-[170%] max-w-none" : "w-full"} />
        )}
      </div>

      {!f.url && (
        <p className="mt-2 text-xs text-slate-500">
          This is a sample page. The student&apos;s real photo or PDF shows here once file storage is connected.
        </p>
      )}

      {files.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {files.map((g, i) => (
            <button
              key={g.name + i}
              type="button"
              onClick={() => setIndex(i)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                i === index ? "bg-brand-600 text-white" : "border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              Page {i + 1}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

function Review({
  a,
  student,
  submission,
  nextName,
  onClose,
  onDone,
}: {
  a: Assignment;
  student: Student;
  submission: Submission;
  nextName?: string;
  onClose: () => void;
  onDone: () => void;
}) {
  const [marks, setMarks] = useState(submission.marks !== undefined ? String(submission.marks) : "");
  const [comment, setComment] = useState(submission.comment ?? "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const value = marks.trim() === "" ? null : Number(marks);
  const num = value ?? 0;
  const valid = value !== null && Number.isFinite(value) && value >= 0 && value <= a.maxMarks;
  const rating = valid ? ratingOf(num, a.maxMarks) : null;
  const late = submission.submittedAt.slice(0, 10) > a.deadline;
  const alreadyMarked = submission.status === "GRADED";

  async function save() {
    if (value === null || !Number.isFinite(value)) return setError("Rate the work first: enter the marks.");
    if (value < 0 || value > a.maxMarks) return setError(`Marks must be between 0 and ${a.maxMarks}.`);
    if (Math.abs(value * 10 - Math.round(value * 10)) > 1e-9) return setError("Use at most one decimal place, like 7.5.");

    setError("");
    setSaving(true);
    try {
      await api(`/assignments/${a.id}/submissions/${submission.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          marks: value,
          comment: comment.trim(),
          status: "GRADED",
        }),
      });
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save marks. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function sendBack() {
    if (comment.trim().length < 5) return setError("Write a note that tells the student what to fix.");

    setError("");
    setSaving(true);
    try {
      await api(`/assignments/${a.id}/submissions/${submission.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          marks: submission.marks ?? 0,
          comment: comment.trim(),
          status: "RETURNED",
        }),
      });
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not return this submission. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="w-full space-y-5">
      <button
        type="button"
        onClick={onClose}
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-brand-700"
      >
        <ArrowLeft size={16} /> Back to all students
      </button>

      <div className="flex flex-wrap items-center gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-100 text-lg font-semibold text-brand-800">
          {student.name.charAt(0)}
        </span>
        <div className="min-w-0">
          <h1 className="truncate text-xl font-bold">{student.name}</h1>
          <p className="text-sm text-slate-500">
            {student.regNo} &middot; Grade {student.grade} &middot; Submitted {fmtDateTime(submission.submittedAt)}
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium ${
            late ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"
          }`}
        >
          {late ? <Clock size={12} /> : <CheckCircle2 size={12} />}
          {late ? "Submitted late" : "On time"}
        </span>
        {alreadyMarked && (
          <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">Already marked</span>
        )}
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <WorkViewer key={student.id} files={submission.files} studentName={student.name} />

        <div className="space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <h2 className="font-semibold">{a.title}</h2>
            <p className="text-xs text-slate-500">
              {a.course} &middot; {a.month} &middot; {a.maxMarks} marks &middot; Deadline {fmtDate(a.deadline)}
            </p>
            <p className="mt-2 text-sm text-slate-700">{a.instructions}</p>
            {a.attachment && (
          <a
            href={a.attachment.url}
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-flex max-w-full items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-900 hover:bg-amber-100"
          >
            <FileText size={16} className="shrink-0" />
            <span className="truncate">{a.attachment.name}</span>
          </a>
        )}
            {submission.note && (
              <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
                <span className="font-medium">Student&apos;s note: </span>
                {submission.note}
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <h2 className="font-semibold">Your feedback</h2>

            {error && (
              <div role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700">
                {error}
              </div>
            )}

            <div className="mt-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="r-marks" className="text-sm font-medium">
                  Rate this work
                </label>
                {rating && (
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${rating.tone}`}>{rating.label}</span>
                )}
              </div>
              <div className="mt-2 flex items-center gap-3">
                <input
                  id="r-marks"
                  inputMode="decimal"
                  value={marks}
                  onChange={(e) => {
                    setMarks(e.target.value);
                    setError("");
                  }}
                  className={`${inputClass} w-24 text-center text-lg font-bold`}
                />
                <span className="text-sm text-slate-500">/ {a.maxMarks}</span>
                <button
                  type="button"
                  onClick={() => {
                    setMarks(String(a.maxMarks));
                    setError("");
                  }}
                  className="ml-auto text-xs font-semibold text-brand-700 hover:underline"
                >
                  Full marks
                </button>
              </div>
              <input
                type="range"
                min={0}
                max={a.maxMarks}
                step={0.5}
                value={valid ? num : 0}
                onChange={(e) => {
                  setMarks(e.target.value);
                  setError("");
                }}
                aria-label="Marks slider"
                className="mt-3 w-full accent-brand-600"
              />
            </div>

            <div className="mt-4">
              <label htmlFor="r-note" className="mb-1.5 block text-sm font-medium">
                Notes for the student
              </label>
              <textarea
                id="r-note"
                rows={4}
                maxLength={300}
                value={comment}
                onChange={(e) => {
                  setComment(e.target.value);
                  setError("");
                }}
                placeholder="Write something kind and helpful."
                className={`${inputClass} resize-y`}
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {QUICK_NOTES.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setComment((c) => (c.trim() ? `${c.trim()} ${q}` : q))}
                    className="rounded-full border border-slate-200 px-2.5 py-1 text-xs text-slate-600 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
                  >
                    + {q}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <button
                type="button"
                disabled={saving}
                onClick={save}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
              >
                <CheckCircle2 size={16} />
                {alreadyMarked ? "Update marks" : nextName ? "Save and open next" : "Save marks"}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={sendBack}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-violet-300 px-4 py-2.5 text-sm font-semibold text-violet-700 hover:bg-violet-50"
              >
                <RotateCcw size={16} />
                Send back for another try
              </button>
            </div>
            {nextName && <p className="mt-2 text-xs text-slate-500">Next to mark: {nextName}</p>}
          </section>
        </div>
      </div>
    </div>
  );
}

export default function TeacherAssignmentDetail() {
  const teacher = useTeacherContext();
  const { id } = useParams();
  const [all, setAll] = useState<Assignment[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  async function loadData() {
    setLoading(true);
    setLoadError("");
    try {
      const [assignmentData, studentData] = await Promise.all([
        api<ApiAssignment[]>("/assignments"),
        api<ApiStudent[]>("/students/teacher"),
      ]);
      setAll(assignmentData.map(mapApiAssignment));
      setStudents(studentData.map(mapApiStudent));
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Could not load assignment data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  const [filter, setFilter] = useState<Filter>("ALL");
  const [reviewId, setReviewId] = useState<number | null>(null);

  const assignment = all.find((a) => a.id === Number(id));

  if (loading) {
    return <p className="py-10 text-center text-sm text-slate-500">Loading assignment data...</p>;
  }

  if (loadError) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
        {loadError}
        <button onClick={() => void loadData()} className="ml-3 font-semibold underline">Try again</button>
      </div>
    );
  }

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
    .filter((s) => s.status === "ACTIVE" && s.enrollments.some((e) => e.course === a.course) && (!(a as Assignment & { grade?: number }).grade || String((a as Assignment & { grade?: number }).grade) === String(s.grade)))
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

  const reviewing = reviewId !== null ? rows.find((r) => r.student.id === reviewId && r.submission) : undefined;
  if (reviewing && reviewing.submission) {
    const next = rows.find((r) => r.status === "TOMARK" && r.student.id !== reviewing.student.id);
    return (
      <Review
        key={reviewing.student.id}
        a={a}
        student={reviewing.student}
        submission={reviewing.submission}
        nextName={next?.student.name}
        onClose={() => setReviewId(null)}
        onDone={() => {
          setReviewId(next ? next.student.id : null);
          window.scrollTo({ top: 0 });
        }}
      />
    );
  }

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
          <h1 className="text-xl font-bold">{a.title}</h1>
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
                    {r.student.regNo} &middot; Grade {r.student.grade}
                    {r.submission ? ` \u00B7 Submitted ${fmtDateTime(r.submission.submittedAt)}` : ""}
                  </p>
                </div>
                <StatusPill row={r} max={a.maxMarks} />
                <div className="flex w-36 justify-end">
                  {r.submission && (
                    <button
                      onClick={() => {
                        setReviewId(r.student.id);
                        window.scrollTo({ top: 0 });
                      }}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                        r.status === "TOMARK"
                          ? "bg-brand-600 text-white hover:bg-brand-700"
                          : "border border-slate-200 text-slate-700 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
                      }`}
                    >
                      {r.status === "TOMARK" ? "Review & mark" : "View work"}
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
    </div>
  );
}



