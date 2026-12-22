import { api, TOKEN_KEY } from "./client";
import { upload } from "./coursework.api";
import { setPortalSync, portalStore, type PortalChange } from "../data/portalStore";
import {
  setLessonSync,
  teacherLessonStore,
  type LessonChange,
  type LessonInput,
  type TeacherLesson,
} from "../data/teacherLessonStore";
import type { User } from "../types";

interface ApiLesson {
  id: number;
  course: { name: string };
  grade: number;
  month: string;
  title: string;
  intro: string;
  goals: string[];
  videos: TeacherLesson["videos"];
  notes: TeacherLesson["notes"];
  published: boolean;
  seq: number;
  progress?: { completed: boolean }[];
}

function toLesson(l: ApiLesson): TeacherLesson {
  return {
    id: l.id,
    course: l.course.name,
    grade: l.grade,
    month: l.month,
    number: 0, // numbered on screen
    title: l.title,
    intro: l.intro,
    goals: l.goals,
    videos: l.videos,
    notes: l.notes,
    published: l.published,
    seq: l.seq,
  };
}

let studentId: number | null = null;

// ---------- teacher (and admin / office, who only read) ----------
const lessonJson = (i: LessonInput) =>
  JSON.stringify({
    course: i.course,
    grade: i.grade,
    month: i.month,
    title: i.title,
    intro: i.intro,
    goals: i.goals,
    videos: i.videos,
    notes: i.notes,
  });

// A PDF picked in the lesson editor is kept on screen as a long data link. Upload it, then keep only the short address.
async function lessonBody(i: LessonInput) {
  const notes: LessonInput["notes"] = [];
  for (const n of i.notes) {
    if (n.fileUrl && !n.fileUrl.startsWith("/uploads/")) {
      const blob = await (await fetch(n.fileUrl)).blob();
      const saved = await upload(new File([blob], n.fileName ?? "notes.pdf", { type: blob.type || "application/pdf" }));
      notes.push({ ...n, fileUrl: saved.url, fileName: saved.name, size: saved.size });
    } else {
      notes.push(n);
    }
  }
  return lessonJson({ ...i, notes });
}

const publish = (id: number, published: boolean) =>
  api(`/lessons/${id}/publish`, { method: "PATCH", body: JSON.stringify({ published }) });

async function sendLesson(change: Exclude<LessonChange, { type: "refresh" }>) {
  switch (change.type) {
    case "add": {
      const created = await api<{ id: number }>("/lessons", { method: "POST", body: await lessonBody(change.input) });
      if (change.published) await publish(created.id, true);
      return;
    }
    case "update":
      await api(`/lessons/${change.id}`, { method: "PATCH", body: await lessonBody(change.input) });
      await publish(change.id, change.published);
      return;
    case "publish":
      await publish(change.id, change.published);
      return;
    case "remove":
      await api(`/lessons/${change.id}`, { method: "DELETE" });
      return;
  }
}

let lessonQueue: Promise<unknown> = Promise.resolve();
let lessonPending = 0;

async function refreshLessons() {
  const list = (await api<ApiLesson[]>("/lessons")).map(toLesson);
  if (lessonPending > 0) return; // a newer change will refresh again
  teacherLessonStore.replace(list);
}

// Changes are sent one at a time, then the screen is reloaded from the database.
function onLessonChange(change: LessonChange) {
  lessonPending += 1;
  lessonQueue = lessonQueue
    .then(() => (change.type === "refresh" ? undefined : sendLesson(change)))
    .catch((error: Error) => window.alert(`Not saved: ${error.message}`))
    .then(() => {
      lessonPending -= 1;
      return lessonPending === 0 ? refreshLessons() : undefined;
    })
    .catch((error: Error) => window.alert(error.message));
}

// ---------- student ----------
// The server sends only the published lessons of paid months. Here they fill the same lists the sample used.
async function refreshStudent() {
  const list = await api<ApiLesson[]>("/lessons/student");
  if (progressPending > 0) return;
  teacherLessonStore.replace(list.map(toLesson));
  if (studentId !== null) {
    portalStore.setDone({
      [studentId]: list.filter((l) => l.progress?.some((p) => p.completed)).map((l) => l.id),
    });
  }
}

let progressQueue: Promise<unknown> = Promise.resolve();
let progressPending = 0;

function onProgress(change: PortalChange) {
  progressPending += 1;
  progressQueue = progressQueue
    .then(() =>
      api(`/lessons/${change.lessonId}/progress`, { method: "PUT", body: JSON.stringify({ completed: change.completed }) })
    )
    .catch((error: Error) => window.alert(`Not saved: ${error.message}`))
    .then(() => {
      progressPending -= 1;
      return progressPending === 0 ? refreshStudent() : undefined;
    })
    .catch((error: Error) => window.alert(error.message));
}

// Loads the lessons for whoever is logged in. Without a server token, the sample data is used.
export async function loadLessonData(user: User | null) {
  setLessonSync(null);
  setPortalSync(null);
  teacherLessonStore.reset();
  portalStore.reset();
  studentId = user?.studentId ?? null;
  if (!user || !sessionStorage.getItem(TOKEN_KEY)) return;

  if (user.role === "TEACHER" || user.role === "ADMIN" || user.role === "OFFICE") {
    teacherLessonStore.replace([]);
    setLessonSync(onLessonChange);
    await refreshLessons();
  } else if (user.role === "STUDENT") {
    teacherLessonStore.replace([]);
    portalStore.setDone({});
    setPortalSync(onProgress);
    await refreshStudent();
  }
}
