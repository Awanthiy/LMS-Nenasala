import { useSyncExternalStore } from "react";
import { courses as liveCourses, courseNames as liveNames } from "./studentStore";

export interface CourseRecord {
  id: number;
  name: string;
  fee: number;
  description: string;
  archived: boolean;
}

export interface CourseInput {
  fee: number;
  description: string;
}

export type CourseChange =
  | { type: "refresh" }
  | { type: "add"; name: string; input: CourseInput }
  | { type: "update"; id: number; input: CourseInput }
  | { type: "archive"; id: number; archived: boolean };

let sync: ((change: CourseChange) => void) | null = null;

// The API file sets this once the user is signed in, so every change is also saved in the database.
export function setCourseSync(fn: typeof sync) {
  sync = fn;
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

// Sample data only. Real courses will come from the API later.
const initial: CourseRecord[] = [
  { id: 1, name: "Science", fee: 3000, description: "General science for grades 6 to 11", archived: false },
  { id: 2, name: "Mathematics", fee: 3000, description: "Algebra, geometry and problem solving", archived: false },
  { id: 3, name: "Tamil", fee: 2000, description: "Tamil language, reading and writing", archived: false },
  { id: 4, name: "English", fee: 2500, description: "Spoken and written English", archived: false },
];

let state: CourseRecord[] = clone(initial);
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

// Keep the lists used by the student and teacher pages in sync (active courses only).
function syncLive() {
  const active = state.filter((c) => !c.archived);
  liveCourses.length = 0;
  active.forEach((c) => liveCourses.push({ name: c.name, fee: c.fee }));
  liveNames.length = 0;
  active.forEach((c) => liveNames.push(c.name));
}

function commit(next: CourseRecord[]) {
  state = next;
  syncLive();
  listeners.forEach((l) => l());
}

export const courseStore = {
  reset() {
    if (sync) sync({ type: "refresh" });
    else commit(clone(initial));
  },

  replace(list: CourseRecord[]) {
    commit(list);
  },

  exists(name: string) {
    const n = name.trim().toLowerCase();
    return state.some((c) => c.name.toLowerCase() === n);
  },

  add(name: string, input: CourseInput) {
    commit([
      ...state,
      { id: Date.now(), name, fee: input.fee, description: input.description, archived: false },
    ]);
    sync?.({ type: "add", name, input });
  },

  update(id: number, input: CourseInput) {
    commit(state.map((c) => (c.id === id ? { ...c, fee: input.fee, description: input.description } : c)));
    sync?.({ type: "update", id, input });
  },

  setArchived(id: number, archived: boolean) {
    commit(state.map((c) => (c.id === id ? { ...c, archived } : c)));
    sync?.({ type: "archive", id, archived });
  },
};

export function getCourses() {
  return state;
}

export function useCourses() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
