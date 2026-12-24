import { useSyncExternalStore } from "react";
import { courseNames, todayISO, type Status } from "./studentStore";

export interface Teacher {
  grades?: number[];
  photo?: string;
  id: number;
  name: string;
  regNo: string;
  phone: string;
  status: Status;
  joined: string;
  lastLogin: string | null;
  notes: string;
  classes: string[];
}

export interface TeacherInput {
  grades?: number[];
  photo?: string;
  name: string;
  phone: string;
}

// While a real account is logged in, every change below is also sent to the server.
export type TeacherChange =
  | { type: "refresh" }
  | { type: "edit"; id: number; body: { name?: string; phone?: string; status?: Status; notes?: string; photo?: string | null; grades?: number[] } }
  | { type: "courses"; id: number; classes: string[] };

let sync: ((change: TeacherChange) => void) | null = null;

export function setTeacherSync(fn: typeof sync) {
  sync = fn;
}

const REG_PREFIX = "TCH-";

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function make(
  id: number,
  name: string,
  phone: string,
  joined: string,
  classes: string[],
  status: Status = "ACTIVE",
  lastLogin: string | null = null
): Teacher {
  return {
    id,
    name,
    regNo: REG_PREFIX + String(id).padStart(4, "0"),
    phone,
    status,
    joined,
    lastLogin,
    notes: "",
    classes,
  };
}

// Sample data only. Real teachers will come from the API later.
const initial: Teacher[] = [
  make(1, "Nuwan Perera", "0771230001", "2026-12-01", ["Science"], "ACTIVE", "2027-03-12T08:10:00"),
  make(2, "Kamala Rajan", "0712340002", "2026-12-01", ["Tamil"], "ACTIVE", "2027-03-11T14:25:00"),
  make(3, "Shalini Fernando", "0759870003", "2026-12-05", ["English"], "ACTIVE", "2027-03-10T10:45:00"),
  make(4, "Rohan Silva", "0701120004", "2026-12-05", ["Mathematics"], "ACTIVE"),
];

let state: Teacher[] = clone(initial);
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

function commit(next: Teacher[]) {
  state = next;
  listeners.forEach((l) => l());
}

function patch(id: number, fn: (t: Teacher) => Teacher) {
  commit(state.map((t) => (t.id === id ? fn(t) : t)));
}

function nextRegNo() {
  const max = state.reduce((m, t) => Math.max(m, parseInt(t.regNo.slice(-4), 10) || 0), 0);
  return REG_PREFIX + String(max + 1).padStart(4, "0");
}

export function uncoveredClasses(list: Teacher[]) {
  return courseNames.filter((c) => !list.some((t) => t.status === "ACTIVE" && t.classes.includes(c)));
}

export const teacherStore = {
  nextRegNo,

  reset() {
    if (sync) sync({ type: "refresh" });
    else commit(clone(initial));
  },

  replace(list: Teacher[]) {
    commit(list);
  },

  insert(teacher: Teacher) {
    commit([...state, teacher]);
  },

  add(input: TeacherInput, classes: string[]): Teacher {
    const teacher: Teacher = {
      id: Date.now(),
      name: input.name,
      photo: input.photo,
      regNo: nextRegNo(),
      phone: input.phone,
      status: "ACTIVE",
      joined: todayISO(),
      lastLogin: null,
      notes: "",
      classes,
    };
    commit([...state, teacher]);
    return teacher;
  },

  update(id: number, input: TeacherInput) {
    patch(id, (t) => ({ ...t, name: input.name, phone: input.phone, photo: "photo" in input ? input.photo : t.photo }));
    sync?.({
      type: "edit",
      id,
      body: { name: input.name, phone: input.phone, ...("photo" in input ? { photo: input.photo ?? null } : {}) },
    });
  },

  setStatus(id: number, status: Status) {
    patch(id, (t) => ({ ...t, status }));
    sync?.({ type: "edit", id, body: { status } });
  },

  setGrades(id: number, grades: number[]) {
    patch(id, (t) => ({ ...t, grades }));
    sync?.({ type: "edit", id, body: { grades } });
  },

  // Notes are private to the admin and are saved in the database.
  setNotes(id: number, notes: string) {
    patch(id, (t) => ({ ...t, notes }));
    sync?.({ type: "edit", id, body: { notes } });
  },

  assign(id: number, course: string) {
    const t = state.find((x) => x.id === id);
    if (!t || t.classes.includes(course)) return;
    const classes = [...t.classes, course];
    patch(id, (x) => ({ ...x, classes }));
    sync?.({ type: "courses", id, classes });
  },

  unassign(id: number, course: string) {
    const t = state.find((x) => x.id === id);
    if (!t) return;
    const classes = t.classes.filter((c) => c !== course);
    patch(id, (x) => ({ ...x, classes }));
    sync?.({ type: "courses", id, classes });
  },
};

export function useTeachers() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export function getTeachers() {
  return state;
}
