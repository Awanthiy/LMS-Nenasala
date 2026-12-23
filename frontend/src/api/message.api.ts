import { api, TOKEN_KEY } from "./client";
import {
  notificationStore,
  setMessageSync,
  type MessageChange,
  type SentMessage,
} from "../data/notificationStore";
import { activityStore, setActivitySync, type ActivityChange, type ActivityItem } from "../data/activityStore";
import { portalStore, setReadSync } from "../data/portalStore";
import type { User } from "../types";

// ---------- messages ----------
let pending = 0;
let queue: Promise<unknown> = Promise.resolve();

async function refreshMessages() {
  const list = await api<SentMessage[]>("/messages");
  if (pending > 0) return; // a newer change will refresh again
  notificationStore.replace(list);
}

function sendMessage(change: Exclude<MessageChange, { type: "refresh" }>) {
  if (change.type === "remove") return api(`/messages/${change.id}`, { method: "DELETE" });
  const i = change.input;
  return api("/messages", {
    method: "POST",
    body: JSON.stringify({
      title: i.title,
      message: i.message,
      audience: i.audience,
      course: i.course,
      courses: i.courses,
      grades: i.grades,
      studentIds: i.studentIds,
    }),
  });
}

// Changes are sent one at a time, then the screen is reloaded from the database.
function onMessageChange(change: MessageChange) {
  pending += 1;
  queue = queue
    .then(() => (change.type === "refresh" ? undefined : sendMessage(change)))
    .catch((error: Error) => window.alert(`Not saved: ${error.message}`))
    .then(() => {
      pending -= 1;
      return pending === 0 ? refreshMessages() : undefined;
    })
    .catch((error: Error) => window.alert(error.message));
}

// Which messages a student has opened is saved on the server.
let readQueue: Promise<unknown> = Promise.resolve();

function onRead(ids: number[]) {
  readQueue = readQueue.then(() => api("/messages/read", { method: "POST", body: JSON.stringify({ ids }) })).catch(() => undefined);
}

// ---------- activity (admin bell) ----------
let timer: number | undefined;

async function refreshActivity() {
  activityStore.replace(await api<ActivityItem[]>("/activity"));
}

function onActivityChange(change: ActivityChange) {
  const call = change.type === "read" ? api(`/activity/${change.id}/read`, { method: "POST" }) : api("/activity/read-all", { method: "POST" });
  call.catch(() => undefined);
}

// Loads messages and activity for whoever is logged in. Without a server token, the sample data is used.
export async function loadMessageData(user: User | null) {
  window.clearInterval(timer);
  setMessageSync(null);
  setActivitySync(null);
  setReadSync(null);
  notificationStore.reset();
  if (!user || !sessionStorage.getItem(TOKEN_KEY)) return;

  notificationStore.replace([]);
  setMessageSync(onMessageChange);
  await refreshMessages();

  if (user.role === "STUDENT" && user.studentId) {
    const ids = await api<number[]>("/messages/read");
    portalStore.setRead({ [user.studentId]: ids });
    setReadSync(onRead);
  }

  if (user.role === "ADMIN") {
    activityStore.replace([]);
    setActivitySync(onActivityChange);
    await refreshActivity();
    // New office actions show up on the bell without a refresh.
    timer = window.setInterval(() => void refreshActivity().catch(() => undefined), 30000);
  } else if (user.role === "OFFICE") {
    setActivitySync(() => undefined); // the server saves office actions itself
  }
}
