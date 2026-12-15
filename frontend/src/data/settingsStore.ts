import { useSyncExternalStore } from "react";

export interface Settings {
  name: string;
  phone: string;
  email: string;
  address: string;
  studentPrefix: string;
  teacherPrefix: string;
}

const defaults: Settings = {
  name: "Nenasala",
  phone: "",
  email: "",
  address: "",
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
