export type Role = "ADMIN" | "TEACHER" | "STUDENT";

export interface User {
  id: number;
  name: string;
  username: string;
  role: Role;
  studentId?: number;
  teacherId?: number;
}
