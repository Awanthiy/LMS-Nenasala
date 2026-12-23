import { useSyncExternalStore } from "react";

export type ActivityKind = "PAYMENT" | "STUDENT" | "PASSWORD";
export type ActorRole = "ADMIN" | "OFFICE";

export interface ActivityItem {
  id: number;
  kind: ActivityKind;
  text: string;
  by: string;
  byRole: ActorRole;
  at: string;
  read: boolean;
  link?: string;
}

// Sample only. Activity is kept in localStorage until the backend is ready.
// With the backend, the server creates these rows itself when office staff register a student, record a payment or reset a password.
const KEY = "lms-activity";

function load(): ActivityItem[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as ActivityItem[];
  } catch {
    // ignore, start empty
  }
  return [];
}

let items: ActivityItem[] = load();
let seq = items.reduce((max, x) => Math.max(max, x.id), 0);
const listeners = new Set<() => void>();

// While a real account is logged in, the server writes the activity itself.
export type ActivityChange = { type: "read"; id: number } | { type: "readAll" };

let sync: ((change: ActivityChange) => void) | null = null;

export function setActivitySync(fn: typeof sync) {
  sync = fn;
}

let actorName = "Unknown";
let actorRole: ActorRole = "OFFICE";

function emit() {
  listeners.forEach((l) => l());
}

function commit(next: ActivityItem[]) {
  items = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  emit();
}

if (typeof window !== "undefined") {
  // Keeps other open tabs in sync.
  window.addEventListener("storage", (e) => {
    if (e.key === KEY) {
      items = load();
      emit();
    }
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return items;
}

// The layouts call this with the logged-in user.
export function setActor(name: string, role: ActorRole) {
  actorName = name;
  actorRole = role;
}

export const activityStore = {
  // Office actions arrive as unread so the admin sees them. The admin's own actions are saved as already read.
  add(kind: ActivityKind, text: string, link?: string) {
    if (sync) return; // the server already saved this action
    seq += 1;
    const item: ActivityItem = {
      id: seq,
      kind,
      text,
      by: actorName,
      byRole: actorRole,
      at: new Date().toISOString(),
      read: actorRole === "ADMIN",
      link,
    };
    commit([item, ...items].slice(0, 100));
  },

  // Activity from the server is shown only. It is not copied into localStorage.
  replace(list: ActivityItem[]) {
    items = list;
    emit();
  },

  markRead(id: number) {
    sync?.({ type: "read", id });
    commit(items.map((x) => (x.id === id ? { ...x, read: true } : x)));
  },

  markAllRead() {
    sync?.({ type: "readAll" });
    commit(items.map((x) => (x.read ? x : { ...x, read: true })));
  },
};

export function useActivity() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
