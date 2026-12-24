import { Router } from "express";
import { checkGrade } from "../utils/access";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { requireRole } from "../middleware/auth";
import { AppError } from "../utils/appError";
import { sendSuccess } from "../utils/apiResponse";

const router = Router();

const idOf = (value: unknown) => z.coerce.number().int().positive().parse(value);

const videoSchema = z.object({
  title: z.string().trim().min(1).max(200),
  videoId: z.string().trim().min(1).max(300),
  minutes: z.number().int().min(0).max(1000),
});

const noteSchema = z.object({
  title: z.string().trim().min(1).max(200),
  pages: z.number().int().min(0).max(10000),
  fileName: z.string().max(255).optional(),
  fileUrl: z.string().max(900000).optional(),
  size: z.number().int().nonnegative().optional(),
});

const lessonSchema = z.object({
  course: z.string().trim().min(1).max(100),
  grade: z.number().int().min(6).max(13),
  month: z.string().trim().min(3).max(30),
  title: z.string().trim().min(2).max(200),
  intro: z.string().max(10000).default(""),
  goals: z.array(z.string().max(500)).max(20).default([]),
  videos: z.array(videoSchema).max(20).default([]),
  notes: z.array(noteSchema).max(20).default([]),
});

const monthDate = (value: string): Date | null => {
  const match = /^(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{4})$/.exec(value);
  if (!match) return null;
  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  return new Date(Date.UTC(Number(match[2]), months.indexOf(match[1]), 1));
};

async function getTeacher(userId: number) {
  const teacher = await prisma.teacher.findUnique({
    where: { userId },
    include: { courses: true },
  });
  if (!teacher) throw new AppError("Teacher profile not found.", 404);
  return teacher;
}

async function checkTeacherCourse(teacherId: number, courseName: string) {
  const teacher = await prisma.teacher.findUnique({
    where: { id: teacherId },
    include: { courses: true },
  });
  if (!teacher) throw new AppError("Teacher not found.", 404);

  const course = teacher.courses.find((item) => item.name === courseName);
  if (!course || course.archived) {
    throw new AppError("You are not assigned to this course.", 403);
  }
  return course;
}

async function getStudent(userId: number) {
  const student = await prisma.student.findUnique({
    where: { userId },
    include: {
      enrollments: {
        where: { active: true },
        include: { course: true, payments: true },
      },
    },
  });
  if (!student) throw new AppError("Student profile not found.", 404);
  return student;
}

async function canStudentAccessLesson(studentId: number, lessonId: number) {
  const student = await prisma.student.findUnique({
    where: { id: studentId },
    include: {
      enrollments: {
        where: { active: true },
        include: { payments: true },
      },
    },
  });
  if (!student) throw new AppError("Student not found.", 404);

  const lesson = await prisma.lesson.findUnique({ where: { id: lessonId } });
  if (!lesson || !lesson.published || lesson.grade !== student.grade) {
    throw new AppError("Lesson not available.", 404);
  }

  const enrollment = student.enrollments.find((item) => item.courseId === lesson.courseId);
  const date = monthDate(lesson.month);
  const paid = enrollment?.payments.some(
    (payment) =>
      payment.status === "PAID" &&
      date !== null &&
      payment.month.getTime() === date.getTime(),
  );

  if (!paid) throw new AppError("Payment is required to access this lesson.", 403);
  return lesson;
}

// Teachers see their own lessons. Admin and office can view all lessons.
router.get("/", requireRole("ADMIN", "OFFICE", "TEACHER"), async (_req, res) => {
  const role = res.locals.user.role;
  const where = role === "TEACHER"
    ? { teacher: { userId: res.locals.user.id } }
    : {};

  const lessons = await prisma.lesson.findMany({
    where,
    include: { course: true, teacher: { include: { user: { select: { name: true } } } } },
    orderBy: [{ seq: "asc" }, { id: "asc" }],
  });

  sendSuccess(res, lessons);
});

// A teacher can create lessons only for courses assigned to them.
router.post("/", requireRole("TEACHER"), checkGrade, async (req, res) => {
  const body = lessonSchema.parse(req.body);
  const teacher = await getTeacher(res.locals.user.id);
  const course = await checkTeacherCourse(teacher.id, body.course);

  const last = await prisma.lesson.findFirst({
    where: { teacherId: teacher.id, courseId: course.id, grade: body.grade, month: body.month },
    orderBy: { seq: "desc" },
  });

  const lesson = await prisma.lesson.create({
    data: {
      courseId: course.id,
      teacherId: teacher.id,
      grade: body.grade,
      month: body.month,
      title: body.title,
      intro: body.intro,
      goals: body.goals as Prisma.InputJsonValue,
      videos: body.videos as Prisma.InputJsonValue,
      notes: body.notes as Prisma.InputJsonValue,
      seq: (last?.seq ?? 0) + 1,
    },
    include: { course: true },
  });

  sendSuccess(res, lesson, "Lesson created successfully.", 201);
});

// A teacher can edit only their own lessons.
router.patch("/:id", requireRole("TEACHER"), checkGrade, async (req, res) => {
  const id = idOf(req.params.id);
  const body = lessonSchema.partial().refine(
    (value) => Object.keys(value).length > 0,
    "Provide fields to update.",
  ).parse(req.body);

  const teacher = await getTeacher(res.locals.user.id);
  const existing = await prisma.lesson.findUnique({ where: { id } });

  if (!existing || existing.teacherId !== teacher.id) {
    throw new AppError("Lesson not found.", 404);
  }

  let courseId = existing.courseId;
  if (body.course !== undefined) {
    const course = await checkTeacherCourse(teacher.id, body.course);
    courseId = course.id;
  }

  const lesson = await prisma.lesson.update({
    where: { id },
    data: {
      courseId,
      grade: body.grade,
      month: body.month,
      title: body.title,
      intro: body.intro,
      ...(body.goals !== undefined ? { goals: body.goals as Prisma.InputJsonValue } : {}),
      ...(body.videos !== undefined ? { videos: body.videos as Prisma.InputJsonValue } : {}),
      ...(body.notes !== undefined ? { notes: body.notes as Prisma.InputJsonValue } : {}),
    },
    include: { course: true },
  });

  sendSuccess(res, lesson, "Lesson updated successfully.");
});

// Publish or unpublish a teacher's own lesson.
router.patch("/:id/publish", requireRole("TEACHER"), async (req, res) => {
  const id = idOf(req.params.id);
  const { published } = z.object({ published: z.boolean() }).parse(req.body);
  const teacher = await getTeacher(res.locals.user.id);

  const lesson = await prisma.lesson.findUnique({ where: { id } });
  if (!lesson || lesson.teacherId !== teacher.id) {
    throw new AppError("Lesson not found.", 404);
  }

  const updated = await prisma.lesson.update({
    where: { id },
    data: { published },
  });

  sendSuccess(res, updated, published ? "Lesson published." : "Lesson unpublished.");
});

// Delete a teacher's own lesson and its associated progress records.
router.delete("/:id", requireRole("TEACHER"), async (req, res) => {
  const id = idOf(req.params.id);
  const teacher = await getTeacher(res.locals.user.id);

  const lesson = await prisma.lesson.findUnique({ where: { id } });
  if (!lesson || lesson.teacherId !== teacher.id) {
    throw new AppError("Lesson not found.", 404);
  }

  await prisma.lesson.delete({ where: { id } });
  sendSuccess(res, null, "Lesson deleted successfully.");
});

// Students receive only published lessons for their active, paid classes.
router.get("/student", requireRole("STUDENT"), async (_req, res) => {
  const student = await getStudent(res.locals.user.id);
  const courseIds = student.enrollments
    .filter((enrollment) => !enrollment.course.archived)
    .map((enrollment) => enrollment.courseId);

  const lessons = await prisma.lesson.findMany({
    where: {
      published: true,
      grade: student.grade,
      courseId: { in: courseIds },
    },
    include: {
      course: true,
      progress: { where: { studentId: student.id } },
    },
    orderBy: [{ seq: "asc" }, { id: "asc" }],
  });

  const accessible = lessons.filter((lesson) => {
    const enrollment = student.enrollments.find((item) => item.courseId === lesson.courseId);
    const date = monthDate(lesson.month);
    return Boolean(enrollment?.payments.some(
      (payment) =>
        payment.status === "PAID" &&
        date !== null &&
        payment.month.getTime() === date.getTime(),
    ));
  });

  sendSuccess(res, accessible);
});

// Students can update only their own progress on lessons they can access.
router.put("/:id/progress", requireRole("STUDENT"), async (req, res) => {
  const id = idOf(req.params.id);
  const body = z.object({
    completed: z.boolean().optional(),
    read: z.boolean().optional(),
  }).refine((value) => Object.keys(value).length > 0).parse(req.body);

  const student = await getStudent(res.locals.user.id);
  await canStudentAccessLesson(student.id, id);

  const existing = await prisma.lessonProgress.findUnique({
    where: { studentId_lessonId: { studentId: student.id, lessonId: id } },
  });

  const data = {
    ...(body.completed !== undefined
      ? { completed: body.completed, completedAt: body.completed ? new Date() : null }
      : {}),
    ...(body.read !== undefined
      ? { readAt: body.read ? new Date() : null }
      : {}),
  };

  const progress = await prisma.lessonProgress.upsert({
    where: { studentId_lessonId: { studentId: student.id, lessonId: id } },
    create: {
      studentId: student.id,
      lessonId: id,
      completed: body.completed ?? false,
      completedAt: body.completed ? new Date() : null,
      readAt: body.read ? new Date() : null,
    },
    update: data,
  });

  sendSuccess(res, progress, "Lesson progress saved.");
});

export default router;
