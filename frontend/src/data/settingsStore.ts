import { useSyncExternalStore } from "react";

export interface Settings {
  name: string;
  phone: string;
  email: string;
  address: string;
  currency: string;
  defaultFee: number;
  studentPrefix: string;
  teacherPrefix: string;
}

const defaults: Settings = {
  name: "Nenasala",
  phone: "",
  email: "",
  address: "",
  currency: "LKR",
  defaultFee: 2500,
  studentPrefix: "NNS-2027-",
  teacherPrefix: "TCH-",
};

let state: Settings = { ...defaults };
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function commit(next: Settings) {
  state = next;
  listeners.forEach((l) => l());
}

export function getSettings() {
  return state;
}

export const settingsStore = {
  // Keeps only the fields this screen knows about (the server also sends an id).
  replace(s: Settings) {
    commit({
      name: s.name,
      phone: s.phone,
      email: s.email,
      address: s.address,
      currency: s.currency,
      defaultFee: s.defaultFee,
      studentPrefix: s.studentPrefix,
      teacherPrefix: s.teacherPrefix,
    });
  },
  update(changes: Partial<Settings>) {
    commit({ ...state, ...changes });
  },
  reset() {
    commit({ ...defaults });
  },
};

export function useSettings() {
  return useSyncExternalStore(subscribe, getSettings, getSettings);
}
