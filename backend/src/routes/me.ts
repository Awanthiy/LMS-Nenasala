import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { requireRole } from "../middleware/auth";
import { sendSuccess } from "../utils/apiResponse";
import { currentMonth } from "../utils/access";
import { include } from "./students";
import { include as teacherInclude } from "./teachers";

const router = Router();

// A student can only read their own record. Office notes are not sent.
router.get("/student", requireRole("STUDENT"), async (_req, res) => {
  const student = await prisma.student.findUniqueOrThrow({ where: { userId: res.locals.user.id }, include });
  sendSuccess(res, { ...student, notes: "" });
});

// A teacher can only read their own record and the courses they are assigned to.
router.get("/teacher", requireRole("TEACHER"), async (_req, res) => {
  const teacher = await prisma.teacher.findUniqueOrThrow({ where: { userId: res.locals.user.id }, include: teacherInclude });
  sendSuccess(res, { ...teacher, notes: "" }); // the admin's private notes are not sent to the teacher
});

// Students in the teacher's classes, with this month's payment status per class.
router.get("/teacher/students", requireRole("TEACHER"), async (_req, res) => {
  const teacher = await prisma.teacher.findUniqueOrThrow({ where: { userId: res.locals.user.id }, include: { courses: { select: { id: true } } } });
  const ids = teacher.courses.map((c) => c.id);
  const month = currentMonth();
  const students = await prisma.student.findMany({
    where: { enrollments: { some: { active: true, courseId: { in: ids } } } },
    include: {
      user: { select: { name: true, username: true, status: true } },
      enrollments: {
        where: { active: true, courseId: { in: ids } },
        include: { course: { select: { name: true } }, payments: { where: { month }, select: { status: true } } },
      },
    },
    orderBy: { id: "asc" },
  });
  sendSuccess(
    res,
    students.map((s) => ({
      id: s.id,
      name: s.user.name,
      regNo: s.user.username,
      status: s.user.status,
      grade: s.grade,
      phone: s.phone,
      guardianName: s.guardianName,
      guardianPhone: s.guardianPhone,
      courses: s.enrollments.map((e) => ({ course: e.course.name, thisMonth: e.payments[0]?.status ?? null })),
    })),
  );
});

// Office and admin staff keep their own profile (name, contact details and photo).
const profileBody = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.union([z.literal(""), z.email().max(120)]),
  phone: z.string().trim().max(20),
  nic: z.string().trim().max(20),
  address: z.string().trim().max(200),
  photo: z.string().max(255).regex(/^(\/uploads\/[A-Za-z0-9._-]+)?$/),
});

router.get("/profile", requireRole("ADMIN", "OFFICE"), async (_req, res) => {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: res.locals.user.id }, include: { profile: true } });
  const p = user.profile;
  sendSuccess(res, { name: user.name, email: p?.email ?? "", phone: p?.phone ?? "", nic: p?.nic ?? "", address: p?.address ?? "", photo: p?.photo ?? "" });
});

router.put("/profile", requireRole("ADMIN", "OFFICE"), async (req, res) => {
  const { name, ...details } = profileBody.parse(req.body);
  await prisma.user.update({
    where: { id: res.locals.user.id },
    data: { name, profile: { upsert: { create: details, update: details } } },
  });
  sendSuccess(res, { name, ...details });
});

export default router;

