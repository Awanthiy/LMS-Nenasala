import { api, TOKEN_KEY } from "./client";
import {
  assignmentStore,
  setAssignmentSync,
  type Assignment,
  type AssignmentChange,
  type SubmissionFile,
} from "../data/assignmentStore";
import { quizStore, setQuizSync, type Quiz, type QuizChange } from "../data/quizStore";
import type { User } from "../types";

const API_URL = import.meta.env?.VITE_API_URL ?? "http://localhost:5000/api";

interface UploadedFile {
  name: string;
  kind: "image" | "pdf";
  url: string;
  size: number;
}

// Sends one photo or PDF to the server. The server decides the file type from the file itself.
export async function upload(file: File): Promise<UploadedFile> {
  const form = new FormData();
  form.append("file", file);
  const token = sessionStorage.getItem(TOKEN_KEY);
  let res: Response;
  try {
    res = await fetch(`${API_URL}/uploads`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
  } catch {
    throw new Error("Cannot reach the server. Is the backend running?");
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(body?.message ?? "Could not upload the file.");
  return body.data as UploadedFile;
}

// ---------- assignments ----------
interface ApiSubmission {
  id: number;
  studentId: number;
  files: unknown;
  note?: string | null;
  submittedAt: string;
  status: "SUBMITTED" | "GRADED" | "RETURNED";
  marks?: number | null;
  comment?: string | null;
  markedAt?: string | null;
}

interface ApiAssignment {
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
  attachment?: unknown;
  submissions?: ApiSubmission[];
}

function toFile(raw: unknown): SubmissionFile {
  const f = raw as { name?: string; url?: string; kind?: string; type?: string };
  const url = f.url ?? "";
  const pdf = f.kind === "pdf" || f.type === "application/pdf" || url.toLowerCase().endsWith(".pdf");
  return { name: f.name ?? "file", kind: pdf ? "pdf" : "image", url: url || undefined };
}

// The server keeps attachments as a list. The screens use the first one.
function toAttachment(raw: unknown): Assignment["attachment"] {
  const first = Array.isArray(raw) ? raw[0] : raw;
  const f = first as { name?: string; url?: string; size?: number } | undefined;
  return f?.url ? { name: f.name ?? "attachment.pdf", url: f.url, size: f.size ?? 0 } : undefined;
}

function toAssignment(a: ApiAssignment): Assignment {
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
    attachment: toAttachment(a.attachment),
    submissions: (a.submissions ?? []).map((s) => ({
      id: s.id,
      studentId: s.studentId,
      files: (Array.isArray(s.files) ? s.files : []).map(toFile),
      note: s.note ?? "",
      submittedAt: s.submittedAt,
      status: s.status,
      marks: s.marks ?? undefined,
      comment: s.comment ?? undefined,
      markedAt: s.markedAt ?? undefined,
    })),
  };
}

let role: User["role"] | null = null;

async function refreshAssignments() {
  const path = role === "STUDENT" ? "/assignments/student" : "/assignments";
  const list = (await api<ApiAssignment[]>(path)).map(toAssignment);
  if (assignmentPending > 0) return; // a newer change will refresh again
  assignmentStore.replace(list);
}

// A PDF picked in the lesson editor is kept on screen as a long data link. Upload it, then keep only the short address.
async function uploadAttachment(a: { name: string; url: string; size: number }) {
  if (a.url.startsWith("/uploads/")) return { name: a.name, url: a.url, kind: "pdf" as const, type: "application/pdf", size: a.size };
  const blob = await (await fetch(a.url)).blob();
  const saved = await upload(new File([blob], a.name, { type: blob.type || "application/pdf" }));
  return { name: saved.name, url: saved.url, kind: saved.kind, type: "application/pdf", size: saved.size };
}

async function sendAssignment(change: Exclude<AssignmentChange, { type: "refresh" }>) {
  switch (change.type) {
    case "add": {
      const i = change.input;
      if (!i.grade) throw new Error("Choose a grade for the assignment.");
      const attachment = i.attachment ? await uploadAttachment(i.attachment) : undefined;
      const created = await api<{ id: number }>("/assignments", {
        method: "POST",
        body: JSON.stringify({
          course: i.course,
          grade: i.grade,
          month: i.month,
          title: i.title,
          instructions: i.instructions,
          deadline: i.deadline,
          maxMarks: i.maxMarks,
          attachment: attachment ? [attachment] : undefined,
        }),
      });
      if (change.published) {
        await api(`/assignments/${created.id}/publish`, { method: "PATCH", body: JSON.stringify({ published: true }) });
      }
      return;
    }
    case "remove":
      await api(`/assignments/${change.id}`, { method: "DELETE" });
      return;
    case "submit": {
      // The photos are on this screen as temporary links. Upload them first, then send the submission.
      const files = [];
      for (const f of change.files) {
        if (!f.url) throw new Error(`"${f.name}" could not be read.`);
        const blob = await (await fetch(f.url)).blob();
        const saved = await upload(new File([blob], f.name, { type: blob.type }));
        files.push({
          name: saved.name,
          url: saved.url,
          kind: saved.kind,
          type: saved.kind === "pdf" ? "application/pdf" : "image/*",
          size: saved.size,
        });
      }
      await api(`/assignments/${change.id}/submit`, { method: "POST", body: JSON.stringify({ files, note: change.note }) });
      return;
    }
  }
}

let assignmentQueue: Promise<unknown> = Promise.resolve();
let assignmentPending = 0;

// Changes are sent one at a time, then the screen is reloaded from the database.
function onAssignmentChange(change: AssignmentChange) {
  assignmentPending += 1;
  assignmentQueue = assignmentQueue
    .then(() => (change.type === "refresh" ? undefined : sendAssignment(change)))
    .catch((error: Error) => window.alert(`Not saved: ${error.message}`))
    .then(() => {
      assignmentPending -= 1;
      return assignmentPending === 0 ? refreshAssignments() : undefined;
    })
    .catch((error: Error) => window.alert(error.message));
}

// ---------- quizzes ----------
async function refreshQuizzes() {
  const list = await api<Quiz[]>("/quizzes");
  if (quizPending > 0) return;
  quizStore.replace(
    list.map((q) => ({
      id: q.id,
      course: q.course,
      grade: q.grade,
      month: q.month,
      title: q.title,
      questions: q.questions,
      opensAt: q.opensAt,
      closesAt: q.closesAt,
      minutes: q.minutes,
      attempts: q.attempts.map((a) => ({
        studentId: a.studentId,
        score: a.score,
        total: a.total,
        answers: a.answers,
        at: a.at,
      })),
    }))
  );
}

function sendQuiz(change: Exclude<QuizChange, { type: "refresh" }>) {
  switch (change.type) {
    case "add":
      return api("/quizzes", { method: "POST", body: JSON.stringify(change.input) });
    case "remove":
      return api(`/quizzes/${change.id}`, { method: "DELETE" });
    case "attempt":
      return api(`/quizzes/${change.id}/attempt`, { method: "POST", body: JSON.stringify({ answers: change.answers }) });
  }
}

let quizQueue: Promise<unknown> = Promise.resolve();
let quizPending = 0;

function onQuizChange(change: QuizChange) {
  quizPending += 1;
  quizQueue = quizQueue
    .then(() => (change.type === "refresh" ? undefined : sendQuiz(change)))
    .catch((error: Error) => window.alert(`Not saved: ${error.message}`))
    .then(() => {
      quizPending -= 1;
      return quizPending === 0 ? refreshQuizzes() : undefined;
    })
    .catch((error: Error) => window.alert(error.message));
}

// Loads assignments and quizzes for whoever is logged in. Without a server token, the sample data is used.
export async function loadCourseworkData(user: User | null) {
  setAssignmentSync(null);
  setQuizSync(null);
  assignmentStore.reset();
  quizStore.reset();
  role = user?.role ?? null;
  if (!user || !sessionStorage.getItem(TOKEN_KEY)) return;

  assignmentStore.replace([]);
  setAssignmentSync(onAssignmentChange);
  await refreshAssignments();

  // The office account has no access to quizzes.
  quizStore.replace([]);
  if (user.role !== "OFFICE") {
    setQuizSync(onQuizChange);
    await refreshQuizzes();
  }
}
