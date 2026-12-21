import { useSyncExternalStore } from "react";

export type StaffRole = "OFFICE" | "ADMIN";
export type StaffStatus = "ACTIVE" | "INACTIVE";

export interface StaffUser {
  id: number;
  name: string;
  username: string;
  role: StaffRole;
  status: StaffStatus;
  createdAt: string;
}

// While an admin is logged in, every change below is also sent to the server.
export type StaffChange = { type: "refresh" } | { type: "status"; id: number; status: StaffStatus };

let sync: ((change: StaffChange) => void) | null = null;

export function setStaffSync(fn: typeof sync) {
  sync = fn;
}

// Sample data only. Accounts are kept in localStorage when there is no server login.
// Passwords are NEVER stored here. The backend must store them hashed.
const KEY = "lms-staff-users";

const seed: StaffUser[] = [
  { id: 1, name: "Main Admin", username: "admin", role: "ADMIN", status: "ACTIVE", createdAt: "2026-01-05T08:00:00.000Z" },
  { id: 2, name: "Office User 1", username: "office1", role: "OFFICE", status: "ACTIVE", createdAt: "2026-01-06T08:00:00.000Z" },
];

function load(): StaffUser[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as StaffUser[];
  } catch {
    // ignore, fall back to sample data
  }
  return seed;
}

let users: StaffUser[] = load();
const listeners = new Set<() => void>();

function commit(next: StaffUser[]) {
  users = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return users;
}

export function getStaffUsers() {
  return users;
}

export function useStaffUsers() {
  return useSyncExternalStore(subscribe, getSnapshot);
}

export const userStore = {
  // Accounts from the server are shown only. They are not copied into localStorage.
  replace(list: StaffUser[]) {
    users = list;
    listeners.forEach((l) => l());
  },

  insert(user: StaffUser) {
    userStore.replace([...users, user]);
  },

  usernameTaken(username: string) {
    const u = username.trim().toLowerCase();
    return users.some((x) => x.username.toLowerCase() === u);
  },

  add(data: { name: string; username: string; role: StaffRole }): StaffUser {
    const id = users.reduce((max, x) => Math.max(max, x.id), 0) + 1;
    const user: StaffUser = {
      id,
      name: data.name.trim(),
      username: data.username.trim(),
      role: data.role,
      status: "ACTIVE",
      createdAt: new Date().toISOString(),
    };
    commit([...users, user]);
    return user;
  },

  // Returns an error message, or null when it worked. The last active admin can't be deactivated.
  setStatus(id: number, status: StaffStatus): string | null {
    const target = users.find((x) => x.id === id);
    if (!target) return "User not found.";
    if (status === "INACTIVE" && target.role === "ADMIN") {
      const otherActiveAdmins = users.filter((x) => x.role === "ADMIN" && x.status === "ACTIVE" && x.id !== id);
      if (otherActiveAdmins.length === 0) return "You can't deactivate the last active admin.";
    }
    const next = users.map((x) => (x.id === id ? { ...x, status } : x));
    if (sync) userStore.replace(next);
    else commit(next);
    sync?.({ type: "status", id, status });
    return null;
  },

  reset() {
    if (sync) sync({ type: "refresh" });
    else commit(seed);
  },
};

export function generatePassword(length = 10) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const bytes = new Uint32Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}
