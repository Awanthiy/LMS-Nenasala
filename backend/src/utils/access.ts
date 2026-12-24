import { z } from "zod";
import type { RequestHandler } from "express";
import { prisma } from "../config/prisma";
import { AppError } from "./appError";

export const monthKey = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Month must look like 2027-03.");
export const monthDate = (m: string) => new Date(`${m}-01T00:00:00Z`);
export const monthOf = (d: Date) => d.toISOString().slice(0, 7);
export const idOf = (value: unknown) => z.coerce.number().int().positive().parse(value);

export function currentMonth() {
  const n = new Date();
  return new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), 1));
}

type Actor = { id: number; role: string };

// A teacher may only work on classes they are assigned to. Admin may work on all.
export async function assertCourseAccess(courseId: number, actor: Actor) {
  if (actor.role !== "TEACHER") return;
  const ok = await prisma.teacher.count({ where: { userId: actor.id, courses: { some: { id: courseId } } } });
  if (!ok) throw new AppError("You are not a teacher of this class.", 403);
}

export async function courseByName(name: string, actor: Actor) {
  const course = await prisma.course.findUnique({ where: { name } });
  if (!course || course.archived) throw new AppError("Unknown course selected.");
  await assertCourseAccess(course.id, actor);
  return course;
}

export async function teacherCourseIds(userId: number) {
  const teacher = await prisma.teacher.findUnique({ where: { userId }, select: { courses: { select: { id: true } } } });
  return teacher?.courses.map((c) => c.id) ?? [];
}

// What a logged-in student is enrolled in, and which months are paid.
export async function studentContext(userId: number) {
  const student = await prisma.student.findUniqueOrThrow({
    where: { userId },
    include: { enrollments: { where: { active: true }, include: { payments: { where: { status: "PAID" }, select: { month: true } } } } },
  });
  const paid = new Set<string>();
  for (const e of student.enrollments) for (const p of e.payments) paid.add(`${e.courseId}|${monthOf(p.month)}`);
  return {
    student,
    courseIds: student.enrollments.map((e) => e.courseId),
    isPaid: (courseId: number, month: Date) => paid.has(`${courseId}|${monthOf(month)}`),
  };
}
export const checkGrade: RequestHandler = async (req, res, next) => {
  const grade = req.body?.grade;
  if (grade !== undefined) {
    const teacher = await prisma.teacher.findUnique({ where: { userId: res.locals.user.id }, select: { grades: true } });
    if (teacher?.grades && !teacher.grades.split(",").includes(String(grade))) {
      throw new AppError("You do not teach this grade.", 403);
    }
  }
  next();
};
