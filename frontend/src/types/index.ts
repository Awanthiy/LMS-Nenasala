export type Role = "ADMIN" | "TEACHER" | "STUDENT" | "OFFICE";

export interface User {
  id: number;
  name: string;
  username: string;
  role: Role;
  studentId?: number;
  teacherId?: number;
}
