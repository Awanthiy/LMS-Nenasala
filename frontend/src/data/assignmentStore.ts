import { useSyncExternalStore } from "react";
import { MONTHS, todayISO } from "./studentStore";

export type SubmissionStatus = "SUBMITTED" | "GRADED" | "RETURNED";

export interface SubmissionFile {
  name: string;
  kind: "image" | "pdf";
  url?: string;
}

export interface Submission {
  id?: number;
  studentId: number;
  files: SubmissionFile[];
  note: string;
  submittedAt: string;
  status: SubmissionStatus;
  marks?: number;
  comment?: string;
  markedAt?: string;
}

export interface Assignment {
  attachment?: { name: string; url: string; size: number };
  grade?: number;
  id: number;
  course: string;
  month: string;
  title: string;
  instructions: string;
  deadline: string;
  maxMarks: number;
  createdAt: string;
  createdBy: string;
  submissions: Submission[];
}

export interface AssignmentInput {
  attachment?: { name: string; url: string; size: number };
  grade?: number;
  course: string;
  month: string;
  title: string;
  instructions: string;
  deadline: string;
  maxMarks: number;
}

function dayOffset(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function ago(hours: number) {
  return new Date(Date.now() - hours * 3600 * 1000).toISOString();
}

// While a real account is logged in, these changes are also sent to the server.
export type AssignmentChange =
  | { type: "refresh" }
  | { type: "add"; input: AssignmentInput; published: boolean }
  | { type: "remove"; id: number }
  | { type: "submit"; id: number; files: SubmissionFile[]; note: string };

let sync: ((change: AssignmentChange) => void) | null = null;

export function setAssignmentSync(fn: typeof sync) {
  sync = fn;
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

const photo = (name: string): SubmissionFile => ({ name, kind: "image" });
const pdf = (name: string): SubmissionFile => ({ name, kind: "pdf" });

// Sample data only. Real assignments will come from the API later.
const initial: Assignment[] = [
  {
    id: 1,
    course: "Science",
    month: MONTHS[2],
    title: "Draw and label a plant cell",
    instructions:
      "Draw a plant cell on paper and label the cell wall, nucleus, cytoplasm and chloroplast. Take a clear photo and upload it.",
    deadline: dayOffset(3),
    maxMarks: 10,
    createdAt: ago(60),
    createdBy: "Nuwan Perera",
    submissions: [
      { studentId: 2, files: [photo("plant-cell-1.jpg"), photo("plant-cell-2.jpg")], note: "", submittedAt: ago(5), status: "SUBMITTED" },
      {
        studentId: 7,
        files: [photo("cell-drawing.jpg")],
        note: "I used colour pencils.",
        submittedAt: ago(30),
        status: "GRADED",
        marks: 8,
        comment: "Well done! Next time draw the diagram a little bigger.",
        markedAt: ago(20),
      },
    ],
  },
  {
    id: 2,
    course: "Science",
    month: MONTHS[1],
    title: "Photosynthesis questions",
    instructions: "Answer the five questions on the tute in your notebook. Upload clear photos of your answers.",
    deadline: dayOffset(-2),
    maxMarks: 20,
    createdAt: ago(200),
    createdBy: "Nuwan Perera",
    submissions: [
      {
        studentId: 2,
        files: [pdf("photosynthesis-answers.pdf")],
        note: "",
        submittedAt: ago(120),
        status: "GRADED",
        marks: 17,
        comment: "Very good answers. Check question 4 again.",
        markedAt: ago(100),
      },
      { studentId: 7, files: [photo("answers-page-1.jpg"), photo("answers-page-2.jpg")], note: "", submittedAt: ago(90), status: "SUBMITTED" },
    ],
  },
  {
    id: 3,
    course: "Mathematics",
    month: MONTHS[2],
    title: "Ratio practice sheet",
    instructions: "Complete the practice sheet. Show every step of your working, not only the answers.",
    deadline: dayOffset(5),
    maxMarks: 10,
    createdAt: ago(40),
    createdBy: "Nuwan Perera",
    submissions: [
      { studentId: 7, files: [photo("ratio-sheet.jpg")], note: "", submittedAt: ago(8), status: "SUBMITTED" },
      {
        studentId: 8,
        files: [photo("ratio-answers.jpg")],
        note: "",
        submittedAt: ago(25),
        status: "RETURNED",
        comment: "Please show your steps for questions 3 and 4, then upload again.",
        markedAt: ago(10),
      },
    ],
  },
  {
    id: 4,
    course: "Tamil",
    month: MONTHS[2],
    title: "Reading practice",
    instructions: "Read the short story aloud at home, then write five sentences about it in your notebook.",
    deadline: dayOffset(4),
    maxMarks: 10,
    createdAt: ago(35),
    createdBy: "Kamala Rajan",
    submissions: [{ studentId: 6, files: [photo("reading-notes.jpg")], note: "", submittedAt: ago(12), status: "SUBMITTED" }],
  },
  {
    id: 5,
    course: "English",
    month: MONTHS[2],
    title: "Write about your day",
    instructions: "Write ten sentences about what you did yesterday. Use the past tense.",
    deadline: dayOffset(2),
    maxMarks: 10,
    createdAt: ago(30),
    createdBy: "Shalini Fernando",
    submissions: [
      {
        studentId: 3,
        files: [photo("my-day.jpg")],
        note: "",
        submittedAt: ago(18),
        status: "GRADED",
        marks: 9,
        comment: "Great work! Watch the spelling of 'yesterday'.",
        markedAt: ago(6),
      },
    ],
  },
];

let state: Assignment[] = clone(initial);
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return state;
}

function commit(next: Assignment[]) {
  state = next;
  listeners.forEach((l) => l());
}

function patch(id: number, fn: (a: Assignment) => Assignment) {
  commit(state.map((a) => (a.id === id ? fn(a) : a)));
}

function patchSubmission(id: number, studentId: number, fn: (s: Submission) => Submission) {
  patch(id, (a) => ({
    ...a,
    submissions: a.submissions.map((s) => (s.studentId === studentId ? fn(s) : s)),
  }));
}

export function isOverdue(a: Assignment) {
  return a.deadline < todayISO();
}

export function toMarkCount(list: Assignment[], courses: string[]) {
  return list
    .filter((a) => courses.includes(a.course))
    .reduce((sum, a) => sum + a.submissions.filter((s) => s.status === "SUBMITTED").length, 0);
}

export function formatMarks(n: number) {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

export const assignmentStore = {
  reset() {
    if (sync) sync({ type: "refresh" });
    else commit(clone(initial));
  },

  replace(list: Assignment[]) {
    commit(list);
  },

  add(input: AssignmentInput, teacherName: string, published = true): Assignment {
    const a: Assignment = {
      id: Date.now(),
      course: input.course,
      grade: input.grade,
      attachment: input.attachment,
      month: input.month,
      title: input.title,
      instructions: input.instructions,
      deadline: input.deadline,
      maxMarks: input.maxMarks,
      createdAt: new Date().toISOString(),
      createdBy: teacherName,
      submissions: [],
    };
    commit([...state, a]);
    sync?.({ type: "add", input, published });
    return a;
  },

  update(id: number, input: AssignmentInput) {
    patch(id, (a) => ({
      ...a,
      grade: input.grade,
      attachment: input.attachment ?? a.attachment,
      month: input.month,
      title: input.title,
      instructions: input.instructions,
      deadline: input.deadline,
      maxMarks: input.maxMarks,
    }));
  },

  remove(id: number) {
    commit(state.filter((a) => a.id !== id));
    sync?.({ type: "remove", id });
  },

  submit(id: number, studentId: number, files: SubmissionFile[], note: string) {
    sync?.({ type: "submit", id, files, note });
    patch(id, (a) => {
      const entry: Submission = {
        studentId,
        files,
        note,
        submittedAt: new Date().toISOString(),
        status: "SUBMITTED",
      };
      const exists = a.submissions.some((s) => s.studentId === studentId);
      return {
        ...a,
        submissions: exists
          ? a.submissions.map((s) => (s.studentId === studentId ? entry : s))
          : [...a.submissions, entry],
      };
    });
  },

  mark(id: number, studentId: number, marks: number, comment: string) {
    patchSubmission(id, studentId, (s) => ({
      ...s,
      status: "GRADED",
      marks,
      comment: comment || undefined,
      markedAt: new Date().toISOString(),
    }));
  },

  sendBack(id: number, studentId: number, comment: string) {
    patchSubmission(id, studentId, (s) => ({
      ...s,
      status: "RETURNED",
      marks: undefined,
      comment,
      markedAt: new Date().toISOString(),
    }));
  },
};

export function useAssignments() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

