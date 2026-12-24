import { api, TOKEN_KEY } from "./client";
import { setMockPassword } from "./auth.api";
import { courseSettled } from "./course.api";
import { upload } from "./coursework.api";
import { getCourses } from "../data/courseStore";
import { GRADES, type Status } from "../data/studentStore";
import {
  setTeacherSync,
  teacherStore,
  type Teacher,
  type TeacherChange,
  type TeacherInput,
} from "../data/teacherStore";
import type { User } from "../types";

interface ApiTeacher {
  id: number;
  phone: string;
  photo?: string | null;
  notes?: string;
  grades?: string;
  user: { name: string; username: string; status: Status; createdAt: string; lastLoginAt?: string | null };
  courses: { id: number; name: string }[];
}

function toTeacher(t: ApiTeacher): Teacher {
  return {
    id: t.id,
    name: t.user.name,
    regNo: t.user.username,
    phone: t.phone,
    status: t.user.status,
    joined: t.user.createdAt.slice(0, 10),
    lastLogin: t.user.lastLoginAt ?? null,
    notes: t.notes ?? "",
    photo: t.photo ?? undefined,
    classes: t.courses.map((c) => c.name),
    grades: t.grades ? t.grades.split(",").map(Number) : [...GRADES],
  };
}

// Course names are turned into database ids. Archived courses cannot be assigned.
function courseIds(names: string[]) {
  return names.map((name) => {
    const course = getCourses().find((c) => c.name === name && !c.archived);
    if (!course) throw new Error(`"${name}" is not in the database yet.`);
    return course.id;
  });
}

// A photo picked in the form is a long data link. Upload it and keep only the short address.
async function savePhoto(photo: string) {
  const blob = await (await fetch(photo)).blob();
  return (await upload(new File([blob], "teacher-photo", { type: blob.type }))).url;
}

export async function fetchTeachers() {
  return (await api<ApiTeacher[]>("/teachers")).map(toTeacher);
}

// Creates the teacher in the database. Without a server login, the sample data is used instead.
export async function createTeacher(input: TeacherInput, classes: string[], password: string): Promise<Teacher> {
  if (!sessionStorage.getItem(TOKEN_KEY)) {
    const sample = teacherStore.add(input, classes);
    setMockPassword("teacher", sample.id, password);
    return sample;
  }

  const saved = await api<ApiTeacher>("/teachers", {
    method: "POST",
    body: JSON.stringify({
      name: input.name.trim(),
      phone: input.phone.replace(/\s+/g, ""),
      password,
      courseIds: courseIds(classes),
      grades: input.grades,
    }),
  });

  let photo = input.photo;
  if (photo?.startsWith("data:")) {
    photo = await savePhoto(photo);
    await api(`/teachers/${saved.id}`, { method: "PATCH", body: JSON.stringify({ photo }) });
  }

  const teacher = { ...toTeacher(saved), photo };
  teacherStore.insert(teacher);
  return teacher;
}

async function send(change: Exclude<TeacherChange, { type: "refresh" }>) {
  if (change.type === "edit") {
    const body = { ...change.body };
    if (typeof body.photo === "string" && body.photo.startsWith("data:")) body.photo = await savePhoto(body.photo);
    else if (typeof body.photo === "string" && !body.photo.startsWith("/uploads/")) body.photo = null;
    return api(`/teachers/${change.id}`, { method: "PATCH", body: JSON.stringify(body) });
  }
  // A course that was just added must reach the database first.
  await courseSettled();
  return api(`/teachers/${change.id}/courses`, {
    method: "PUT",
    body: JSON.stringify({ courseIds: courseIds(change.classes.filter((name) => getCourses().some((c) => c.name === name && !c.archived))) }),
  });
}

let queue: Promise<unknown> = Promise.resolve();
let pending = 0;

async function refresh() {
  const list = await fetchTeachers();
  if (pending > 0) return; // a newer change will refresh again
  teacherStore.replace(list);
}

// Changes are sent one at a time, then the screen is reloaded from the database.
function onChange(change: TeacherChange) {
  pending += 1;
  queue = queue
    .then(() => (change.type === "refresh" ? undefined : send(change)))
    .catch((error: Error) => window.alert(`Not saved: ${error.message}`))
    .then(() => {
      pending -= 1;
      return pending === 0 ? refresh() : undefined;
    })
    .catch((error: Error) => window.alert(error.message));
}

// Loads the teachers for the admin and office accounts. Everyone else keeps the sample data.
export async function loadTeacherData(user: User | null) {
  setTeacherSync(null);
  teacherStore.reset();
  if (!user || !sessionStorage.getItem(TOKEN_KEY)) return;

  if (user.role === "ADMIN" || user.role === "OFFICE") {
    teacherStore.replace([]);
    setTeacherSync(onChange);
    await refresh();
  }
}
