import type { Role, User } from "../types";
import { api, ApiError, TOKEN_KEY } from "./client";
import { getStudents } from "../data/studentStore";
import { getTeachers } from "../data/teacherStore";
import { getStaffUsers } from "../data/userStore";

type MockUser = User & { password: string };

const mockUsers: MockUser[] = [
  {
    id: 1,
    name: "Admin User",
    username: "admin",
    password: "admin123",
    role: "ADMIN",
  },
  {
    id: 2,
    name: "Nuwan Perera",
    username: "teacher",
    password: "teacher123",
    role: "TEACHER",
    teacherId: 1,
  },
  {
    id: 3,
    name: "Kavindu Perera",
    username: "student",
    password: "student123",
    role: "STUDENT",
    studentId: 1,
  },
  {
    id: 4,
    name: "Office Staff",
    username: "office",
    password: "office123",
    role: "OFFICE",
  },
];

const DEMO_PASSWORD = "student123";
const DEMO_TEACHER_PASSWORD = "teacher123";

const teacherPasswords: Record<number, string> = {};
const studentPasswords: Record<number, string> = {};

const staffPasswords: Record<number, string> = {};

// Sample only: the backend will save hashed passwords instead.
export function setMockPassword(kind: "student" | "teacher" | "staff", id: number, password: string) {
  const map = { student: studentPasswords, teacher: teacherPasswords, staff: staffPasswords }[kind];
  map[id] = password;
  if ((kind === "teacher" || kind === "staff") && sessionStorage.getItem(TOKEN_KEY)) {
    api(`/${kind === "teacher" ? "teachers" : "users"}/${id}/password`, { method: "POST", body: JSON.stringify({ password }) }).catch((error: Error) =>
      window.alert(`Password not saved: ${error.message}`)
    );
  }
}

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Admin, office and student accounts sign in through the backend.
// Teachers still use sample data until their pages are connected.
export async function loginRequest(username: string, password: string): Promise<User> {
  sessionStorage.removeItem(TOKEN_KEY);
  let failure: unknown;

  try {
    const { token, user } = await api<{ token: string; user: User }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username: username.trim(), password }),
    });
    sessionStorage.setItem(TOKEN_KEY, token);
    return user;
  } catch (error) {
    // Only "wrong login" or "server is off" may continue to the sample accounts.
    if (!(error instanceof ApiError) || (error.status !== 401 && error.status !== 0)) throw error;
    failure = error;
  }

  // Only the two demo names may use the sample accounts.
  if (!/^(teacher|student|tch-\d+)$/i.test(username.trim())) throw failure ?? new Error("Invalid username or password.");

  const demo = await demoLogin(username, password).catch((error) => {
    throw failure instanceof ApiError && failure.status === 0 ? failure : error;
  });
  return demo;
}

async function demoLogin(
  username: string,
  password: string
): Promise<User> {
  await delay(600);

  const name = username.trim();

  // Admin / Office / demo accounts
  const found = mockUsers.find(
    (u) => u.username === name && u.password === password
  );

  const staff = getStaffUsers().find((u) => u.username.toLowerCase() === name.toLowerCase());

  if (staff && staffPasswords[staff.id] !== undefined) {
    if (password !== staffPasswords[staff.id]) throw new Error("Invalid username or password.");
    if (staff.status !== "ACTIVE") throw new Error("Your account is inactive. Please contact the admin.");
    return { id: 3000 + staff.id, name: staff.name, username: staff.username, role: staff.role };
  }

  if (found) {
    if (staff && staff.status !== "ACTIVE") throw new Error("Your account is inactive. Please contact the admin.");
    return {
      id: found.id,
      name: found.name,
      username: found.username,
      role: found.role,
      studentId: found.studentId,
      teacherId: found.teacherId,
    };
  }

  // Student login
  const student = getStudents().find(
    (s) => s.regNo.toLowerCase() === name.toLowerCase()
  );

  if (
    student &&
    password === (studentPasswords[student.id] ?? DEMO_PASSWORD)
  ) {
    if (student.status !== "ACTIVE") {
      throw new Error(
        "Your account is inactive. Please contact the Nenasala office."
      );
    }

    return {
      id: 1000 + student.id,
      name: student.name,
      username: student.regNo,
      role: "STUDENT",
      studentId: student.id,
    };
  }

  // Teacher login
  const teacher = getTeachers().find(
    (t) => t.regNo.toLowerCase() === name.toLowerCase()
  );

  if (
    teacher &&
    password === (teacherPasswords[teacher.id] ?? DEMO_TEACHER_PASSWORD)
  ) {
    if (teacher.status !== "ACTIVE") {
      throw new Error(
        "Your account is inactive. Please contact the Nenasala office."
      );
    }

    return {
      id: 2000 + teacher.id,
      name: teacher.name,
      username: teacher.regNo,
      role: "TEACHER",
      teacherId: teacher.id,
    };
  }

  throw new Error("Invalid username or password.");
}

export async function changePasswordRequest(
  userId: number,
  current: string,
  next: string
): Promise<void> {
  if (sessionStorage.getItem(TOKEN_KEY)) {
    await api("/auth/password", { method: "POST", body: JSON.stringify({ current, next }) });
    return;
  }

  await delay(400);

  const found = mockUsers.find((u) => u.id === userId);

  if (found) {
    if (found.password !== current) {
      throw new Error("The current password is wrong.");
    }

    found.password = next;
    return;
  }

  const staffId = userId - 3000;

  if (staffId > 0 && staffPasswords[staffId] !== undefined) {
    if (staffPasswords[staffId] !== current) throw new Error("The current password is wrong.");
    staffPasswords[staffId] = next;
    return;
  }

  const studentId = userId - 1000;

  if (
    studentId > 0 &&
    getStudents().some((s) => s.id === studentId)
  ) {
    if (
      (studentPasswords[studentId] ?? DEMO_PASSWORD) !== current
    ) {
      throw new Error("The current password is wrong.");
    }

    studentPasswords[studentId] = next;
    return;
  }

  const teacherId = userId - 2000;

  if (
    teacherId > 0 &&
    getTeachers().some((t) => t.id === teacherId)
  ) {
    if (
      (teacherPasswords[teacherId] ?? DEMO_TEACHER_PASSWORD) !== current
    ) {
      throw new Error("The current password is wrong.");
    }

    teacherPasswords[teacherId] = next;
    return;
  }

  throw new Error("Account not found.");
}

export const roleHome: Record<Role, string> = {
  ADMIN: "/admin",
  TEACHER: "/teacher",
  STUDENT: "/student",
  OFFICE: "/office",
};

