import { useSyncExternalStore } from "react";
import { MONTHS, thisMonthSummary, type PayStatus, type Student } from "./studentStore";
import type { SentMessage } from "./notificationStore";

export interface Lesson {
  id: number;
  course: string;
  month: string;
  title: string;
  description: string;
  videoId: string;
  notes: string[];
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
    topics[course].forEach((pair, monthIndex) => {
      pair.forEach((title) => {
        list.push({
          id,
          course,
          month: MONTHS[monthIndex],
          title,
          description: `In this lesson we learn about ${title.toLowerCase()}. Watch the video, then read the notes before the next class.`,
          videoId: SAMPLE_VIDEO,
          notes: [`${title} - notes.pdf`],
        });
        id += 1;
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

  toggleDone(studentId: number, lessonId: number) {
    const current = state.done[studentId] ?? [];
    const next = current.includes(lessonId) ? current.filter((x) => x !== lessonId) : [...current, lessonId];
    commit({ ...state, done: { ...state.done, [studentId]: next } });
  },

  markRead(studentId: number, ids: number[]) {
    const current = state.read[studentId] ?? [];
    const merged = Array.from(new Set([...current, ...ids]));
    if (merged.length === current.length) return;
    commit({ ...state, read: { ...state.read, [studentId]: merged } });
  },
};

export function usePortal() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
