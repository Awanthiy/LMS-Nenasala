import type { Role, User } from "../types";
import { getStudents } from "../data/studentStore";

type MockUser = User & { password: string };

const mockUsers: MockUser[] = [
  { id: 1, name: "Admin User", username: "admin", password: "admin123", role: "ADMIN" },
  { id: 2, name: "Teacher One", username: "teacher", password: "teacher123", role: "TEACHER" },
  { id: 3, name: "Kavindu Perera", username: "student", password: "student123", role: "STUDENT", studentId: 1 },
];

const DEMO_PASSWORD = "student123";
const studentPasswords: Record<number, string> = {};

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function loginRequest(username: string, password: string): Promise<User> {
  await delay(600);
  const name = username.trim();

  const found = mockUsers.find((u) => u.username === name && u.password === password);
  if (found) {
    return {
      id: found.id,
      name: found.name,
      username: found.username,
      role: found.role,
      studentId: found.studentId,
    };
  }

  const student = getStudents().find((s) => s.regNo.toLowerCase() === name.toLowerCase());
  if (student && password === (studentPasswords[student.id] ?? DEMO_PASSWORD)) {
    if (student.status !== "ACTIVE") {
      throw new Error("Your account is inactive. Please contact the Nenasala office.");
    }
    return {
      id: 1000 + student.id,
      name: student.name,
      username: student.regNo,
      role: "STUDENT",
      studentId: student.id,
    };
  }

  throw new Error("Invalid username or password.");
}

export async function changePasswordRequest(userId: number, current: string, next: string): Promise<void> {
  await delay(400);

  const found = mockUsers.find((u) => u.id === userId);
  if (found) {
    if (found.password !== current) throw new Error("The current password is wrong.");
    found.password = next;
    return;
  }

  const studentId = userId - 1000;
  if (studentId > 0 && getStudents().some((s) => s.id === studentId)) {
    if ((studentPasswords[studentId] ?? DEMO_PASSWORD) !== current) {
      throw new Error("The current password is wrong.");
    }
    studentPasswords[studentId] = next;
    return;
  }

  throw new Error("Account not found.");
}

export const roleHome: Record<Role, string> = {
  ADMIN: "/admin",
  TEACHER: "/teacher",
  STUDENT: "/student",
};
