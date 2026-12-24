import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { requireRole } from "../middleware/auth";
import { AppError } from "../utils/appError";
import { nextNumber } from "../utils/numbering";
import { getSettings } from "../utils/settings";
import { sendSuccess } from "../utils/apiResponse";

const router = Router();
const admin = requireRole("ADMIN");

const PREFIX = "TCH-";
const phone = z.string().regex(/^0\d{9}$/, "Enter a phone number like 0771234567.");
const name = z.string().trim().min(3);
const password = z.string().min(8).max(64);
const photoUrl = z.string().max(255).regex(/^\/uploads\/[A-Za-z0-9._-]+$/);
const status = z.enum(["ACTIVE", "INACTIVE"]);
const grades = z.array(z.number().int().min(6).max(13)).min(1);
const idOf = (value: unknown) => z.coerce.number().int().positive().parse(value);

// Never send passwordHash to the browser.
export const include = {
  user: { select: { name: true, username: true, status: true, createdAt: true, lastLoginAt: true } },
  courses: { select: { id: true, name: true }, orderBy: { id: "asc" as const } },
};

async function checkCourses(ids: number[]) {
  const found = await prisma.course.count({ where: { id: { in: ids }, archived: false } });
  if (found !== ids.length) throw new AppError("Unknown course selected.");
}

// Office can look at teachers. Only the admin can change them.
router.get("/", requireRole("ADMIN", "OFFICE"), async (_req, res) => {
  sendSuccess(res, await prisma.teacher.findMany({ include, orderBy: { id: "asc" } }));
});

router.post("/", admin, async (req, res) => {
  const body = z
    .object({ name, phone, password, grades: grades.optional(), courseIds: z.array(z.number().int()).default([]) })
    .parse(req.body);
  const ids = [...new Set(body.courseIds)];
  await checkCourses(ids);

  const username = await nextNumber((await getSettings()).teacherPrefix, 4);


  const teacher = await prisma.teacher.create({
    data: {
      phone: body.phone,
      grades: body.grades?.join(",") ?? "",
      courses: { connect: ids.map((id) => ({ id })) },
      user: { create: { name: body.name, username, role: "TEACHER", passwordHash: await bcrypt.hash(body.password, 12) } },
    },
    include,
  });
  sendSuccess(res, teacher, "Teacher created", 201);
});

router.patch("/:id", admin, async (req, res) => {
  const body = z.object({ name, phone, grades, status, notes: z.string().max(2000), photo: photoUrl.nullable() }).partial().parse(req.body);
  await prisma.teacher.update({
    where: { id: idOf(req.params.id) },
    data: { grades: body.grades?.join(","), phone: body.phone, notes: body.notes, photo: body.photo, user: { update: { name: body.name, status: body.status } } },
  });
  sendSuccess(res, null);
});

// Replaces the list of courses this teacher is assigned to.
router.put("/:id/courses", admin, async (req, res) => {
  const { courseIds } = z.object({ courseIds: z.array(z.number().int()) }).parse(req.body);
  const ids = [...new Set(courseIds)];
  await checkCourses(ids);
  await prisma.teacher.update({
    where: { id: idOf(req.params.id) },
    data: { courses: { set: ids.map((id) => ({ id })) } },
  });
  sendSuccess(res, null);
});

router.post("/:id/password", admin, async (req, res) => {
  const body = z.object({ password }).parse(req.body);
  const teacher = await prisma.teacher.findUnique({ where: { id: idOf(req.params.id) } });
  if (!teacher) throw new AppError("Teacher not found.", 404);
  await prisma.user.update({ where: { id: teacher.userId }, data: { passwordHash: await bcrypt.hash(body.password, 12) } });
  sendSuccess(res, null);
});

export default router;
