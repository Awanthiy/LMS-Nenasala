import { useEffect, useState, type ChangeEvent } from "react";
import { CheckCircle2, ClipboardList, FileImage, FileText, Lock, RotateCcw, Upload, X } from "lucide-react";
import { fmtDate, fmtDateTime, type Student } from "../data/studentStore";
import {
  assignmentStore,
  formatMarks,
  isOverdue,
  useAssignments,
  type Assignment,
  type SubmissionFile,
} from "../data/assignmentStore";

const MAX_MB = 10;
const MAX_FILES = 5;

function isPdf(f: File) {
  return f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf");
}

function FileList({ files }: { files: SubmissionFile[] }) {
  return (
    <ul className="mt-2 space-y-1.5">
      {files.map((f) => (
        <li key={f.name} className="flex items-center gap-2 rounded-lg bg-white/70 px-3 py-2 text-sm">
          {f.kind === "image" ? (
            <FileImage size={16} className="shrink-0 text-sky-600" />
          ) : (
            <FileText size={16} className="shrink-0 text-amber-600" />
          )}
          {f.url ? (
            <a href={f.url} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate font-medium underline">
              {f.name}
            </a>
          ) : (
            <span className="min-w-0 flex-1 truncate">{f.name}</span>
          )}
        </li>
      ))}
    </ul>
  );
}

function UploadForm({ a, student, onDone }: { a: Assignment; student: Student; onDone: () => void }) {
  const [files, setFiles] = useState<File[]>([]);
  const [urls, setUrls] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    const next = files.map((f) => URL.createObjectURL(f));
    setUrls(next);
    return () => next.forEach((u) => URL.revokeObjectURL(u));
  }, [files]);

  function pick(e: ChangeEvent<HTMLInputElement>) {
    const chosen = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (chosen.length === 0) return;
    for (const f of chosen) {
      if (!f.type.startsWith("image/") && !isPdf(f)) return setError("Please choose photos or PDF files only.");
      if (f.size > MAX_MB * 1024 * 1024) return setError(`"${f.name}" is bigger than ${MAX_MB} MB.`);
    }
    const merged = [...files, ...chosen];
    if (merged.length > MAX_FILES) return setError(`You can upload up to ${MAX_FILES} files.`);
    setError("");
    setFiles(merged);
  }

  // Step 1: check the work, then ask the student to confirm.
  function askToConfirm() {
    if (files.length === 0) return setError("Choose at least one photo or PDF first.");
    setError("");
    setConfirming(true);
  }

  // Step 2: really submit. A student can only submit once (unless the teacher sends it back).
  function submit() {
    const existing = a.submissions.find((s) => s.studentId === student.id);
    if (existing && existing.status !== "RETURNED") {
      setConfirming(false);
      return setError("You have already submitted this work.");
    }
    const stored: SubmissionFile[] = files.map((f) => ({
      name: f.name,
      kind: isPdf(f) ? "pdf" : "image",
      url: URL.createObjectURL(f),
    }));
    assignmentStore.submit(a.id, student.id, stored, note.trim());
    onDone();
  }

  return (
    <div className="mt-3">
      {error && (
        <p role="alert" className="mb-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {files.length > 0 && (
        <ul className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {files.map((f, i) => (
            <li key={f.name + i} className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
              {isPdf(f) ? (
                <div className="flex h-24 flex-col items-center justify-center gap-1 text-amber-700">
                  <FileText size={26} />
                  <span className="px-2 text-center text-[11px]">PDF</span>
                </div>
              ) : (
                <img src={urls[i]} alt={f.name} className="h-24 w-full object-cover" />
              )}
              <p className="truncate px-2 py-1 text-[11px] text-slate-600">{f.name}</p>
              {!confirming && (
                <button
                  type="button"
                  onClick={() => setFiles((rows) => rows.filter((_, idx) => idx !== i))}
                  aria-label={`Remove ${f.name}`}
                  className="absolute right-1 top-1 rounded-full bg-white/90 p-1 text-slate-600 shadow hover:text-red-700"
                >
                  <X size={14} />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {!confirming && files.length < MAX_FILES && (
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 px-3 py-4 text-sm font-medium text-slate-600 transition hover:border-brand-400 hover:bg-brand-50">
          <Upload size={17} />
          Choose photos or a PDF
          <input type="file" multiple accept="image/*,application/pdf,.pdf" className="sr-only" onChange={pick} />
        </label>
      )}

      {!confirming && (
        <textarea
          rows={2}
          maxLength={200}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Add a note for your teacher (optional)"
          className="mt-3 w-full resize-y rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-400 focus:ring-4 focus:ring-brand-100"
        />
      )}

      {confirming ? (
        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-950">
          <p className="text-sm font-semibold">Are you sure you want to submit?</p>
          <p className="mt-1 text-sm">
            You can only submit this assignment <span className="font-semibold">once</span>. You will not be able to
            change it after this.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={submit}
              className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700"
            >
              Yes, submit
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="rounded-xl border border-amber-300 bg-white px-4 py-2.5 text-sm font-semibold text-amber-900 hover:bg-amber-100"
            >
              Go back
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={askToConfirm}
            className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700"
          >
            Submit my work
          </button>
          <button type="button" onClick={onDone} className="text-sm font-medium text-slate-500 hover:underline">
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}

function Item({ a, student }: { a: Assignment; student: Student }) {
  const [editing, setEditing] = useState(false);
  const sub = a.submissions.find((s) => s.studentId === student.id);
  const late = isOverdue(a);

  return (
    <li className="rounded-2xl border border-slate-200 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="font-semibold">{a.title}</h3>
        <span className={`text-xs ${late && !sub ? "font-medium text-red-700" : "text-slate-500"}`}>
          {late && !sub ? "Deadline passed: " : "Deadline: "}
          {fmtDate(a.deadline)} &middot; {a.maxMarks} marks
        </span>
      </div>
      <p className="mt-1 text-sm text-slate-600">{a.instructions}</p>
      {a.attachment && (
        <a
          href={a.attachment.url}
          target="_blank"
          rel="noreferrer"
          className="mt-2 inline-flex max-w-full items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-900 hover:bg-amber-100"
        >
          <FileText size={16} className="shrink-0" />
          <span className="truncate">{a.attachment.name}</span>
          <span className="shrink-0 text-xs font-medium">Open PDF</span>
        </a>
      )}

      {/* Not submitted yet */}
      {!sub && !editing && (
        <button
          onClick={() => setEditing(true)}
          className="mt-3 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
        >
          <Upload size={16} />
          Upload my work
        </button>
      )}
      {!sub && editing && <UploadForm a={a} student={student} onDone={() => setEditing(false)} />}

      {/* Submitted, waiting for the teacher. No replace option: one submission only. */}
      {sub?.status === "SUBMITTED" && (
        <div className="mt-3 rounded-xl bg-sky-50 p-3 text-sky-900">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <CheckCircle2 size={17} className="shrink-0" />
            Submitted {fmtDateTime(sub.submittedAt)}. Your teacher will mark it soon.
          </p>
          <FileList files={sub.files} />
          <p className="mt-2 flex items-center gap-1.5 text-xs text-sky-800">
            <Lock size={12} className="shrink-0" />
            This work is sent. It cannot be changed.
          </p>
        </div>
      )}

      {/* Marked */}
      {sub?.status === "GRADED" && (
        <div className="mt-3 rounded-xl bg-green-50 p-3 text-green-900">
          <div className="flex items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <CheckCircle2 size={17} className="shrink-0" />
              Done and marked
            </p>
            <span className="rounded-full bg-white px-3 py-1 text-sm font-bold">
              {formatMarks(sub.marks ?? 0)} / {a.maxMarks}
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-white">
            <div
              className="h-full rounded-full bg-green-600"
              style={{ width: `${Math.round(((sub.marks ?? 0) / a.maxMarks) * 100)}%` }}
            />
          </div>
          {sub.comment && (
            <p className="mt-2 text-sm">
              <span className="font-semibold">Teacher&apos;s note: </span>
              {sub.comment}
            </p>
          )}
          <FileList files={sub.files} />
        </div>
      )}

      {/* Teacher sent it back: the student may upload again */}
      {sub?.status === "RETURNED" && !editing && (
        <div className="mt-3 rounded-xl bg-violet-50 p-3 text-violet-900">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <RotateCcw size={16} className="shrink-0" />
            Your teacher sent this back. Please try again.
          </p>
          {sub.comment && (
            <p className="mt-1 text-sm">
              <span className="font-semibold">Teacher&apos;s note: </span>
              {sub.comment}
            </p>
          )}
          <button
            onClick={() => setEditing(true)}
            className="mt-3 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700"
          >
            <Upload size={15} />
            Upload again
          </button>
        </div>
      )}
      {sub?.status === "RETURNED" && editing && <UploadForm a={a} student={student} onDone={() => setEditing(false)} />}
    </li>
  );
}

export function AssignmentCard({ student, course, month }: { student: Student; course: string; month: string }) {
  const all = useAssignments();
  const list = all.filter((a) => {
    const g = (a as Assignment & { grade?: number }).grade;
    return a.course === course && a.month === month && (!g || String(g) === String(student.grade));
  });
  if (list.length === 0) return null;

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="flex items-center gap-2 font-bold">
        <ClipboardList size={18} className="text-brand-600" />
        Assignments
      </h2>
      <p className="text-sm text-slate-500">Do the work on paper, then upload a clear photo or PDF.</p>
      <ul className="mt-3 space-y-3">
        {list.map((a) => (
          <Item key={a.id} a={a} student={student} />
        ))}
      </ul>
    </section>
  );
}