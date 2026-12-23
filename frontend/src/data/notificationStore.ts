import { useSyncExternalStore } from "react";

export type Audience = "ALL" | "STUDENTS" | "TEACHERS" | "COURSE" | "UNPAID" | "GRADE";
export type Sender = "OFFICE" | "TEACHER";

export interface SentMessage {
  id: number;
  title: string;
  message: string;
  audience: Audience;
  course?: string;
  courses?: string[];
  grades?: string[];
  studentIds?: string[];
  recipients: number;
  sentAt: string;
  sender: Sender;
  senderName: string;
}

export interface MessageInput {
  title: string;
  message: string;
  audience: Audience;
  course?: string;
  courses?: string[];
  grades?: string[];
  studentIds?: string[];
  recipients: number;
  sender?: Sender;
  senderName?: string;
}

export function senderLabel(m: SentMessage) {
  if (m.sender === "TEACHER") {
    return m.course ? `${m.senderName}, ${m.course} teacher` : `${m.senderName}, teacher`;
  }
  return m.senderName;
}

function hoursAgo(h: number) {
  return new Date(Date.now() - h * 3600 * 1000).toISOString();
}

// While a real account is logged in, these changes are also sent to the server.
export type MessageChange = { type: "refresh" } | { type: "send"; input: MessageInput } | { type: "remove"; id: number };

let sync: ((change: MessageChange) => void) | null = null;

export function setMessageSync(fn: typeof sync) {
  sync = fn;
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

// Sample data only. Real messages will come from the API later.
const initial: SentMessage[] = [
  {
    id: 5,
    title: "Photosynthesis quiz on Friday",
    message: "Please watch the Photosynthesis lesson and read the tute before Friday. Bring a pencil and a ruler.",
    audience: "COURSE",
    course: "Science",
    recipients: 5,
    sentAt: hoursAgo(3),
    sender: "TEACHER",
    senderName: "Nuwan Perera",
  },
  {
    id: 1,
    title: "Monthly fee reminder",
    message: "Your monthly fee has not been recorded yet. Please pay at the Nenasala office to keep your classes open.",
    audience: "UNPAID",
    recipients: 4,
    sentAt: hoursAgo(5),
    sender: "OFFICE",
    senderName: "Nenasala office",
  },
  {
    id: 2,
    title: "Class cancelled on Saturday",
    message: "Saturday classes are cancelled because of the public holiday. Normal classes resume next week.",
    audience: "ALL",
    recipients: 12,
    sentAt: hoursAgo(26),
    sender: "OFFICE",
    senderName: "Nenasala office",
  },
  {
    id: 6,
    title: "Bring your reading book",
    message: "Everyone please bring the Tamil reading book to the next class. We will read a short story together.",
    audience: "COURSE",
    course: "Tamil",
    recipients: 4,
    sentAt: hoursAgo(30),
    sender: "TEACHER",
    senderName: "Kamala Rajan",
  },
  {
    id: 3,
    title: "New lesson uploaded",
    message: "The Photosynthesis lesson is now available. Please watch it before the next class.",
    audience: "COURSE",
    course: "Science",
    recipients: 5,
    sentAt: hoursAgo(50),
    sender: "TEACHER",
    senderName: "Nuwan Perera",
  },
  {
    id: 4,
    title: "Staff meeting",
    message: "All teachers please meet in the office on Monday at 3 PM.",
    audience: "TEACHERS",
    recipients: 3,
    sentAt: hoursAgo(120),
    sender: "OFFICE",
    senderName: "Nenasala office",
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
    if (sync) sync({ type: "refresh" });
    else commit(clone(initial));
  },

  replace(list: SentMessage[]) {
    commit(list);
  },

  send(input: MessageInput): SentMessage {
    const msg: SentMessage = {
      id: Date.now(),
      title: input.title,
      message: input.message,
      audience: input.audience,
      course: input.course,
      courses: input.courses,
      grades: input.grades,
      studentIds: input.studentIds,
      recipients: input.recipients,
      sentAt: new Date().toISOString(),
      sender: input.sender ?? "OFFICE",
      senderName: input.senderName ?? "Nenasala office",
    };
    commit([msg, ...state]);
    sync?.({ type: "send", input });
    return msg;
  },

  remove(id: number) {
    commit(state.filter((m) => m.id !== id));
    sync?.({ type: "remove", id });
  },
};

export function useNotifications() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
