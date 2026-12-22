import { useSyncExternalStore } from "react";
import { MONTHS } from "./studentStore";
import { lessons as sharedLessons, type Lesson, type LessonNote, type LessonVideo } from "./portalStore";

export interface TeacherLesson extends Lesson {
  grade: number;
  published: boolean;
  seq: number;
}

export interface LessonInput {
  grade: number;
  course: string;
  month: string;
  title: string;
  intro: string;
  goals: string[];
  videos: LessonVideo[];
  notes: LessonNote[];
}

// While a real account is logged in, every change below is also sent to the server.
export type LessonChange =
  | { type: "refresh" }
  | { type: "add"; input: LessonInput; published: boolean }
  | { type: "update"; id: number; input: LessonInput; published: boolean }
  | { type: "publish"; id: number; published: boolean }
  | { type: "remove"; id: number };

let sync: ((change: LessonChange) => void) | null = null;

export function setLessonSync(fn: typeof sync) {
  sync = fn;
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

// Sample data: every lesson students already see is published, plus one draft.
const initial: TeacherLesson[] = [
  ...sharedLessons.map((l, i) => ({ ...clone(l), published: true, seq: i + 1, grade: 8 })),
  {
    id: 1001,
    course: "Science",
    month: MONTHS[2],
    number: 0,
    title: "Energy at home",
    intro: "Let's find out where we use energy at home. Watch the video and make a list.",
    goals: ["Name three kinds of energy", "Find energy at home"],
    videos: [],
    notes: [],
    published: false,
    seq: 1001,
    grade: 8,
  },
];

let state: TeacherLesson[] = clone(initial);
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

// Students read the shared lesson list, so keep it equal to the published lessons.
function syncShared() {
  const rank = new Map<string, number>();
  state.forEach((l) => {
    const current = rank.get(l.course);
    if (current === undefined || l.seq < current) rank.set(l.course, l.seq);
  });

  const published = state
    .filter((l) => l.published)
    .slice()
    .sort(
      (a, b) =>
        (rank.get(a.course) ?? 0) - (rank.get(b.course) ?? 0) ||
        MONTHS.indexOf(a.month) - MONTHS.indexOf(b.month) ||
        a.seq - b.seq
    );

  const counters = new Map<string, number>();
  const next: Lesson[] = published.map((l) => {
    const key = `${l.course}|${l.month}`;
    const number = (counters.get(key) ?? 0) + 1;
    counters.set(key, number);
    return {
      id: l.id,
      course: l.course,
      month: l.month,
      number,
      title: l.title,
      intro: l.intro,
      goals: l.goals,
      videos: l.videos,
      notes: l.notes,
    };
  });

  sharedLessons.length = 0;
  sharedLessons.push(...next);
}

function commit(next: TeacherLesson[]) {
  state = next;
  syncShared();
  listeners.forEach((l) => l());
}

export const teacherLessonStore = {
  reset() {
    if (sync) sync({ type: "refresh" });
    else commit(clone(initial));
  },

  replace(list: TeacherLesson[]) {
    commit(list);
  },

  add(input: LessonInput, published: boolean): TeacherLesson {
    const lesson: TeacherLesson = {
      id: Date.now(),
      seq: Date.now(),
      number: 0,
      published,
      ...input,
    };
    commit([...state, lesson]);
    sync?.({ type: "add", input, published });
    return lesson;
  },

  update(id: number, input: LessonInput, published: boolean) {
    commit(state.map((l) => (l.id === id ? { ...l, ...input, published } : l)));
    sync?.({ type: "update", id, input, published });
  },

  setPublished(id: number, published: boolean) {
    commit(state.map((l) => (l.id === id ? { ...l, published } : l)));
    sync?.({ type: "publish", id, published });
  },

  remove(id: number) {
    commit(state.filter((l) => l.id !== id));
    sync?.({ type: "remove", id });
  },
};

export function useTeacherLessons() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
