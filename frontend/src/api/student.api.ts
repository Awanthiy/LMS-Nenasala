import { upload } from "./coursework.api";
import { api } from "./client";
import { loadCourseData } from "./course.api";
import { loadTeacherData } from "./teacher.api";
import { loadUserData } from "./user.api";
import { loadSettingsData } from "./settings.api";
import { loadLessonData } from "./lesson.api";
import { loadCourseworkData } from "./coursework.api";
import { loadMessageData } from "./message.api";
import { loadProfileData } from "./profile.api";
import {
  CURRENT_MONTH,
  NEXT_MONTH,
  replacePaymentLog,
  setStudentSync,
  studentStore,
  type PaymentLogEntry,
  type PayMethod,
  type PayStatus,
  type Student,
  type StudentChange,
  type StudentInput,
} from "../data/studentStore";
import type { User } from "../types";
import { TOKEN_KEY } from "./client";

interface ApiStudent {
  id: number;
  phone: string;
  grade: number;
  batch: string;
  guardianName: string;
  guardianPhone: string;
  notes: string;
  user: { name: string; username: string; status: "ACTIVE" | "INACTIVE"; createdAt: string };
  enrollments: {
    course: { name: string };
    payments: { month: string; amount: number; status: PayStatus; method: PayMethod | null; reference: string | null; paidAt: string | null }[];
  }[];
}

const monthName = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

// "March 2027" -> "2027-03"
function monthKey(name: string) {
  const d = new Date(`1 ${name}`);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function toStudent(s: ApiStudent): Student {
  return {
    photo: (s as { photo?: string }).photo ?? undefined,
    id: s.id,
    name: s.user.name,
    regNo: s.user.username,
    status: s.user.status,
    joined: s.user.createdAt.slice(0, 10),
    lastLogin: null,
    phone: s.phone,
    grade: s.grade,
    batch: s.batch,
    guardianName: s.guardianName,
    guardianPhone: s.guardianPhone,
    notes: s.notes,
    enrollments: s.enrollments.map((e) => ({
      course: e.course.name,
      payments: e.payments.map((p) => ({
        month: monthName(p.month),
        amount: p.amount,
        status: p.status,
        method: p.method ?? undefined,
        reference: p.reference ?? undefined,
        date: p.paidAt?.slice(0, 10),
      })),
    })),
  };
}

export async function fetchStudents() {
  return (await api<ApiStudent[]>("/students")).map(toStudent);
}

export async function createStudent(input: StudentInput, classes: string[], password: string) {
  const courses = await api<{ id: number; name: string }[]>("/courses");
  const courseIds = classes.map((name) => {
    const course = courses.find((c) => c.name === name);
    if (!course) throw new Error(`"${name}" is not in the database yet.`);
    return course.id;
  });
  const saved = await api<ApiStudent>("/students", {
    method: "POST",
    body: JSON.stringify({
      name: input.name,
      phone: input.phone.replace(/\s+/g, ""),
      grade: input.grade ?? 8,
      guardianName: input.guardianName,
      guardianPhone: input.guardianPhone.replace(/\s+/g, ""),
      regNo: input.regNo?.trim() || undefined,
      password,
      courseIds,
      month: monthKey(CURRENT_MONTH),
    }),
  });
  let photo = input.photo;
  if (photo?.startsWith("data:")) {
    photo = await savePhoto(photo);
    await api(`/students/${saved.id}`, { method: "PATCH", body: JSON.stringify({ photo }) });
  }
  return { ...toStudent(saved), photo };
}

interface ApiLog {
  id: number;
  at: string;
  action: "PAID" | "VOIDED";
  amount: number;
  method: PayMethod | null;
  reference: string | null;
  reason: string | null;
  by: string;
  payment: {
    month: string;
    enrollment: { studentId: number; course: { name: string }; student: { user: { name: string; username: string } } };
  };
}

async function fetchPaymentLog(): Promise<PaymentLogEntry[]> {
  return (await api<ApiLog[]>("/students/log")).map((l) => ({
    id: l.id,
    at: l.at,
    action: l.action,
    amount: l.amount,
    method: l.method ?? undefined,
    reference: l.reference ?? undefined,
    reason: l.reason ?? undefined,
    by: l.by,
    month: monthName(l.payment.month),
    course: l.payment.enrollment.course.name,
    studentId: l.payment.enrollment.studentId,
    studentName: l.payment.enrollment.student.user.name,
    regNo: l.payment.enrollment.student.user.username,
  }));
}

// A photo picked in the form is a long data link. Upload it and keep only the short address.
async function savePhoto(photo: string) {
  const blob = await (await fetch(photo)).blob();
  return (await upload(new File([blob], "student-photo", { type: blob.type }))).url;
}

async function send(change: Exclude<StudentChange, { type: "refresh" }>) {
  const path = `/students/${change.id}`;
  const call = (url: string, method: string, body: unknown) => api(url, { method, body: JSON.stringify(body) });

  switch (change.type) {
    case "edit":
    {
      const body: Record<string, unknown> = { ...change.body };
      if (typeof body.photo === "string" && body.photo.startsWith("data:")) body.photo = await savePhoto(body.photo);
      return call(path, "PATCH", body);
    }
    case "enroll":
      return call(`${path}/courses`, "POST", { course: change.course, month: monthKey(CURRENT_MONTH), next: monthKey(NEXT_MONTH) });
    case "unenroll":
      return call(`${path}/courses`, "DELETE", { course: change.course });
    case "pay": {
      const { amount, date, method, reference } = change.details;
      return call(`${path}/pay`, "POST", { course: change.course, month: monthKey(change.month), amount, date, method, reference: reference || undefined });
    }
    case "void":
      return call(`${path}/void`, "POST", { course: change.course, month: monthKey(change.month), reason: change.reason });
  }
}

let queue: Promise<unknown> = Promise.resolve();
let pending = 0;

async function refresh() {
  const [list, log] = await Promise.all([fetchStudents(), fetchPaymentLog()]);
  if (pending > 0) return; // a newer change will refresh again
  studentStore.replace(list);
  replacePaymentLog(log);
}

// Changes are sent one at a time, then the screen is reloaded from the database.
function onChange(change: StudentChange) {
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

// Loads the data for whoever is logged in. Without a server token, the sample data is used.
export async function loadStudentData(user: User | null) {
  await loadCourseData(user);
  await loadTeacherData(user);
  await loadUserData(user);
  await loadSettingsData(user);
  await loadLessonData(user);
  await loadCourseworkData(user);
  await loadMessageData(user);
  await loadProfileData(user);
  setStudentSync(null);
  studentStore.reset();
  replacePaymentLog([]);
  if (!user || !sessionStorage.getItem(TOKEN_KEY)) return;

  if (user.role === "STUDENT") {
    studentStore.replace([toStudent(await api<ApiStudent>("/me/student"))]);
  } else if (user.role === "ADMIN" || user.role === "OFFICE") {
    studentStore.replace([]);
    setStudentSync(onChange);
    await refresh();
  }
}
