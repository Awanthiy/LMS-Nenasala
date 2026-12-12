import type { User, Role } from "../types";

type MockUser = User & { password: string };

const mockUsers: MockUser[] = [
  { id: 1, name: "Admin User", username: "admin", password: "admin123", role: "ADMIN" },
  { id: 2, name: "Teacher One", username: "teacher", password: "teacher123", role: "TEACHER" },
  { id: 3, name: "Awanthi", username: "student", password: "student123", role: "STUDENT" },
];

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function loginRequest(username: string, password: string): Promise<User> {
  await delay(600);
  const found = mockUsers.find(
    (u) => u.username === username.trim() && u.password === password
  );
  if (!found) throw new Error("Invalid username or password.");
  const { password: _pw, ...user } = found;
  return user;
}

export const roleHome: Record<Role, string> = {
  ADMIN: "/admin",
  TEACHER: "/teacher",
  STUDENT: "/student",
};
