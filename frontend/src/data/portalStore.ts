import { useSyncExternalStore } from "react";
import { MONTHS, thisMonthSummary, type PayStatus, type Student } from "./studentStore";
import type { SentMessage } from "./notificationStore";

export interface LessonVideo {
  title: string;
  videoId: string;
  minutes: number;
}

export interface LessonNote {
  title: string;
  pages: number;
  fileName?: string;
  fileUrl?: string;
  size?: number;
}

export interface Lesson {
  id: number;
  course: string;
  month: string;
  number: number;
  title: string;
  intro: string;
  goals: string[];
  videos: LessonVideo[];
  notes: LessonNote[];
}

// One sample video for every lesson. Teachers will paste real YouTube links later.
const SAMPLE_VIDEO = "aqz-KE-bpKQ";

const courseOrder = ["Science", "Mathematics", "Tamil", "English"];

// Two lessons per month (January to April) for each class.
const topics: Record<string, string[][]> = {
  Science: [
    ["Living things", "Cells and tissues"],
    ["Photosynthesis", "Plants and water"],
    ["Forces and motion", "Forms of energy"],
    ["Light and sound", "Magnets"],
  ],
  Mathematics: [
    ["Whole numbers", "Fractions"],
    ["Decimals", "Percentages"],
    ["Ratios", "Simple equations"],
    ["Angles", "Area and perimeter"],
  ],
  Tamil: [
    ["Tamil alphabet", "Simple words"],
    ["Reading short stories", "Spelling practice"],
    ["Sentences", "Letter writing"],
    ["Poems", "Grammar basics"],
  ],
  English: [
    ["Greetings", "Simple sentences"],
    ["Nouns and verbs", "Reading aloud"],
    ["Tenses", "Writing paragraphs"],
    ["Vocabulary", "Conversation practice"],
  ],
};

function build(): Lesson[] {
  const list: Lesson[] = [];
  let id = 1;
  courseOrder.forEach((course) => {
    let number = 1;
    topics[course].forEach((pair, monthIndex) => {
      pair.forEach((title) => {
        list.push({
          id,
          course,
          month: MONTHS[monthIndex],
          number,
          title,
          intro: `Let's explore "${title}"! Watch the video, read the tute, and try the extra videos to learn even more.`,
          goals: [
            `Understand the main idea of "${title}"`,
            "Watch the video and read the tute",
            "Tell a friend one thing you learned",
          ],
          videos: [
            { title: `${title}: main lesson`, videoId: SAMPLE_VIDEO, minutes: 12 },
            { title: `${title}: quick recap`, videoId: SAMPLE_VIDEO, minutes: 4 },
            { title: `${title}: try it yourself`, videoId: SAMPLE_VIDEO, minutes: 6 },
          ],
          notes: [
            { title: `${title} - tute`, pages: 4 },
            { title: `${title} - practice questions`, pages: 2 },
          ],
        });
        id += 1;
        number += 1;
      });
    });
  });
  return list;
}

export const lessons: Lesson[] = build();

export function getLesson(id: number) {
  return lessons.find((l) => l.id === id);
}

export function lessonsOf(course: string, month: string) {
  return lessons.filter((l) => l.course === course && l.month === month);
}

export function monthStatus(student: Student, course: string, month: string): PayStatus | undefined {
  return student.enrollments
    .find((e) => e.course === course)
    ?.payments.find((p) => p.month === month)?.status;
}

// The one rule that decides access: a month opens only when it is paid.
export function isOpen(student: Student, course: string, month: string) {
  return monthStatus(student, course, month) === "PAID";
}

export function openLessons(student: Student, course: string) {
  return lessons.filter((l) => l.course === course && isOpen(student, course, l.month));
}

export function visibleMessages(student: Student, messages: SentMessage[]) {
  const hasUnpaid = thisMonthSummary(student).unpaid > 0;
  return messages.filter((m) => {
    // Teacher messages only reach students in that teacher's classes, and only the chosen ones.
    if (m.sender === "TEACHER") {
      if (m.courses && !student.enrollments.some((e) => m.courses?.includes(e.course))) return false;
      if (m.audience === "GRADE") return m.grades?.includes(String(student.grade)) ?? false;
      if (m.audience === "STUDENTS" && m.studentIds) return m.studentIds.includes(String(student.id));
    }
    if (m.audience === "ALL" || m.audience === "STUDENTS") return true;
    if (m.audience === "COURSE") return student.enrollments.some((e) => e.course === m.course);
    if (m.audience === "UNPAID") return hasUnpaid;
    return false;
  });
}

// ---------- progress and read state (sample, kept in memory) ----------
interface PortalState {
  done: Record<number, number[]>;
  read: Record<number, number[]>;
}

const initial: PortalState = {
  done: { 1: [1, 2, 3, 9], 2: [1, 2, 5, 6] },
  read: {},
};

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

// While a real student is logged in, finished lessons are also saved on the server.
export type PortalChange = { type: "done"; lessonId: number; completed: boolean };

let sync: ((change: PortalChange) => void) | null = null;

// Called with the full list of opened message ids, so the server can keep them.
let readSync: ((ids: number[]) => void) | null = null;

export function setReadSync(fn: typeof readSync) {
  readSync = fn;
}

export function setPortalSync(fn: typeof sync) {
  sync = fn;
}

let state: PortalState = clone(initial);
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

function commit(next: PortalState) {
  state = next;
  listeners.forEach((l) => l());
}

export const portalStore = {
  reset() {
    commit(clone(initial));
  },

  // Replaces the read-messages list (kept on this device).
  setRead(read: Record<number, number[]>) {
    commit({ ...state, read });
  },

  // Replaces the finished-lessons list with the one from the server.
  setDone(done: Record<number, number[]>) {
    commit({ ...state, done });
  },

  toggleDone(studentId: number, lessonId: number) {
    const current = state.done[studentId] ?? [];
    const completed = !current.includes(lessonId);
    const next = completed ? [...current, lessonId] : current.filter((x) => x !== lessonId);
    commit({ ...state, done: { ...state.done, [studentId]: next } });
    sync?.({ type: "done", lessonId, completed });
  },

  markRead(studentId: number, ids: number[]) {
    const current = state.read[studentId] ?? [];
    const merged = Array.from(new Set([...current, ...ids]));
    if (merged.length === current.length) return;
    commit({ ...state, read: { ...state.read, [studentId]: merged } });
    try {
      localStorage.setItem(`lms-read-${studentId}`, JSON.stringify(merged));
      readSync?.(merged);
    } catch {
      // ignore
    }
  },
};

export function usePortal() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
