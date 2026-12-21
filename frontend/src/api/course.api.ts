import { api, TOKEN_KEY } from "./client";
import { courseStore, setCourseSync, type CourseChange, type CourseRecord } from "../data/courseStore";
import type { User } from "../types";

let role: User["role"] | null = null;

async function fetchCourses(): Promise<CourseRecord[]> {
  // Only the admin may see archived courses.
  const path = role === "ADMIN" ? "/courses?includeArchived=true" : "/courses";
  const list = await api<CourseRecord[]>(path);
  return list.map(({ id, name, fee, description, archived }) => ({ id, name, fee, description, archived }));
}

function send(change: Exclude<CourseChange, { type: "refresh" }>) {
  switch (change.type) {
    case "add":
      return api("/courses", {
        method: "POST",
        body: JSON.stringify({ name: change.name, fee: change.input.fee, description: change.input.description }),
      });
    case "update":
      return api(`/courses/${change.id}`, {
        method: "PATCH",
        body: JSON.stringify({ fee: change.input.fee, description: change.input.description }),
      });
    case "archive":
      return change.archived
        ? api(`/courses/${change.id}`, { method: "DELETE" })
        : api(`/courses/${change.id}/restore`, { method: "POST" });
  }
}

let queue: Promise<unknown> = Promise.resolve();
let pending = 0;

async function refresh() {
  const list = await fetchCourses();
  if (pending > 0) return; // a newer change will refresh again
  courseStore.replace(list);
}

// Changes are sent one at a time, then the screen is reloaded from the database.
function onChange(change: CourseChange) {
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

// Lets other files wait until every course change has reached the database.
export function courseSettled() {
  return queue;
}

// Loads the courses for whoever is logged in. Without a server token, the sample data is used.
export async function loadCourseData(user: User | null) {
  setCourseSync(null);
  courseStore.reset();
  role = user?.role ?? null;
  if (!user || !sessionStorage.getItem(TOKEN_KEY)) return;

  courseStore.replace([]);
  setCourseSync(onChange);
  await refresh();
}
