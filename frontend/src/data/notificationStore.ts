import { useSyncExternalStore } from "react";

export type Audience = "ALL" | "STUDENTS" | "TEACHERS" | "COURSE" | "UNPAID";

export interface SentMessage {
  id: number;
  title: string;
  message: string;
  audience: Audience;
  course?: string;
  recipients: number;
  sentAt: string;
}

export interface MessageInput {
  title: string;
  message: string;
  audience: Audience;
  course?: string;
  recipients: number;
}

function hoursAgo(h: number) {
  return new Date(Date.now() - h * 3600 * 1000).toISOString();
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

// Sample data only. Real messages will come from the API later.
const initial: SentMessage[] = [
  {
    id: 1,
    title: "Monthly fee reminder",
    message: "Your monthly fee has not been recorded yet. Please pay at the Nenasala office to keep your classes open.",
    audience: "UNPAID",
    recipients: 4,
    sentAt: hoursAgo(5),
  },
  {
    id: 2,
    title: "Class cancelled on Saturday",
    message: "Saturday classes are cancelled because of the public holiday. Normal classes resume next week.",
    audience: "ALL",
    recipients: 12,
    sentAt: hoursAgo(26),
  },
  {
    id: 3,
    title: "New lesson uploaded",
    message: "The Photosynthesis lesson is now available. Please watch it before the next class.",
    audience: "COURSE",
    course: "Science",
    recipients: 5,
    sentAt: hoursAgo(50),
  },
  {
    id: 4,
    title: "Staff meeting",
    message: "All teachers please meet in the office on Monday at 3 PM.",
    audience: "TEACHERS",
    recipients: 3,
    sentAt: hoursAgo(120),
  },
];

let state: SentMessage[] = clone(initial);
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

function commit(next: SentMessage[]) {
  state = next;
  listeners.forEach((l) => l());
}

export const notificationStore = {
  reset() {
    commit(clone(initial));
  },

  send(input: MessageInput): SentMessage {
    const msg: SentMessage = {
      id: Date.now(),
      title: input.title,
      message: input.message,
      audience: input.audience,
      course: input.course,
      recipients: input.recipients,
      sentAt: new Date().toISOString(),
    };
    commit([msg, ...state]);
    return msg;
  },

  remove(id: number) {
    commit(state.filter((m) => m.id !== id));
  },
};

export function useNotifications() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
