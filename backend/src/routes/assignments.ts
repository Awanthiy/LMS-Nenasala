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

const monthDate = (value: string): Date | null => {
  const match = /^(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{4})$/.exec(value);
  if (!match) return null;
  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  return new Date(Date.UTC(Number(match[2]), months.indexOf(match[1]), 1));
};

const fileSchema = z.object({
  name: z.string().trim().min(1).max(255),
  url: z.string().trim().min(1).max(2000),
  type: z.string().max(100).optional(),
  kind: z.enum(["image", "pdf"]).optional(),
  size: z.number().nonnegative().optional(),
});

const createSchema = z.object({
  course: z.string().trim().min(1).max(100),
  grade: z.number().int().min(6).max(13),
  month: z.string().trim().min(3).max(30),
  title: z.string().trim().min(2).max(200),
  instructions: z.string().trim().min(1).max(10000),
  deadline: z.iso.date(),
  maxMarks: z.number().int().min(1).max(10000),
  attachment: z.array(fileSchema).max(10).optional(),
});

async function getTeacher(userId: number) {
  const teacher = await prisma.teacher.findUnique({
    where: { userId },
    include: { courses: true },
  });
  if (!teacher) throw new AppError("Teacher profile not found.", 404);
  return teacher;
}

async function checkTeacherCourse(teacherId: number, courseName: string) {
  const course = await prisma.course.findFirst({
    where: { name: courseName, archived: false, teachers: { some: { id: teacherId } } },
  });
  if (!course) throw new AppError("You are not assigned to this course.", 403);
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

async function canStudentAccess(studentId: number, assignmentId: number) {
  const student = await prisma.student.findUnique({
    where: { id: studentId },
    include: {
      enrollments: {
        where: { active: true },
        include: { course: true, payments: true },
      },
    },
  });
  if (!student) throw new AppError("Student profile not found.", 404);

  const assignment = await prisma.assignment.findUnique({
    where: { id: assignmentId },
    include: { course: true },
  });

  if (!assignment || assignment.grade !== student.grade || assignment.course.archived) {
    throw new AppError("Assignment not available.", 404);
  }

  const enrollment = student.enrollments.find((item) => item.courseId === assignment.courseId);
  const date = monthDate(assignment.month);
  const paid = enrollment?.payments.some(
    (payment) => payment.status === "PAID" && date !== null && payment.month.getTime() === date.getTime(),
  );

  if (!paid) throw new AppError("Payment is required to access this assignment.", 403);
  return { student, assignment };
}

// Admin and office can see all assignments; teachers see only their own.
router.get("/", requireRole("ADMIN", "OFFICE", "TEACHER"), async (_req, res) => {
  const role = res.locals.user.role;

  const assignments = await prisma.assignment.findMany({
    where: role === "TEACHER" ? { teacher: { userId: res.locals.user.id } } : {},
    include: {
      course: true,
      teacher: { include: { user: { select: { name: true, username: true } } } },
      submissions: true,
      _count: { select: { submissions: true } },
    },
    orderBy: [{ deadline: "asc" }, { id: "desc" }],
  });

  sendSuccess(res, assignments);
});

// Create an assignment for a course assigned to the logged-in teacher.
router.post("/", requireRole("TEACHER"), checkGrade, async (req, res) => {
  const body = createSchema.parse(req.body);
  const teacher = await getTeacher(res.locals.user.id);
  const course = await checkTeacherCourse(teacher.id, body.course);
  if (!monthDate(body.month)) throw new AppError("Month must be in the format January 2027.");

  const assignment = await prisma.assignment.create({
    data: {
      teacherId: teacher.id,
      courseId: course.id,
      grade: body.grade,
      month: body.month,
      title: body.title,
      instructions: body.instructions,
      deadline: new Date(`${body.deadline}T00:00:00.000Z`),
      maxMarks: body.maxMarks,
      attachment: body.attachment as Prisma.InputJsonValue | undefined,
      createdBy: res.locals.user.name,
    },
    include: { course: true },
  });

  sendSuccess(res, assignment, "Assignment created successfully.", 201);
});

// Publish or unpublish an assignment.
router.patch("/:id/publish", requireRole("TEACHER"), async (req, res) => {
  const id = idOf(req.params.id);
  const body = z.object({ published: z.boolean() }).parse(req.body);
  const teacher = await getTeacher(res.locals.user.id);
  const assignment = await prisma.assignment.findUnique({ where: { id } });
  if (!assignment) throw new AppError("Assignment not found.", 404);
  if (assignment.teacherId !== teacher.id) {
    throw new AppError("You are not allowed to publish this assignment.", 403);
  }
  const updated = await prisma.assignment.update({
    where: { id },
    data: { published: body.published },
    include: { course: true },
  });
  sendSuccess(res, updated, body.published ? "Assignment published successfully." : "Assignment unpublished successfully.");
});

// Students see only assignments for their active, paid classes and their own submissions.
router.get("/student", requireRole("STUDENT"), async (_req, res) => {
  const student = await getStudent(res.locals.user.id);
  const courseIds = student.enrollments
    .filter((enrollment) => !enrollment.course.archived)
    .map((enrollment) => enrollment.courseId);

  const assignments = await prisma.assignment.findMany({
    where: { published: true, grade: student.grade, courseId: { in: courseIds } },
    include: {
      course: true,
      teacher: { include: { user: { select: { name: true } } } },
      submissions: { where: { studentId: student.id } },
    },
    orderBy: [{ deadline: "asc" }, { id: "desc" }],
  });

  const accessible = assignments.filter((assignment) => {
    const enrollment = student.enrollments.find((item) => item.courseId === assignment.courseId);
    const date = monthDate(assignment.month);
    return Boolean(enrollment?.payments.some(
      (payment) => payment.status === "PAID" && date !== null && payment.month.getTime() === date.getTime(),
    ));
  });

  sendSuccess(res, accessible);
});

// Submit or update the logged-in student's submission before the deadline.
router.post("/:id/submit", requireRole("STUDENT"), async (req, res) => {
  const assignmentId = idOf(req.params.id);
  const body = z.object({
    files: z.array(fileSchema).min(1).max(10),
    note: z.string().max(5000).default(""),
  }).parse(req.body);

  const student = await getStudent(res.locals.user.id);
  const { assignment } = await canStudentAccess(student.id, assignmentId);

  const today = new Date();
  const todayUTC = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  if (todayUTC > assignment.deadline.getTime()) {
    throw new AppError("The submission deadline has passed.", 403);
  }

  const submission = await prisma.assignmentSubmission.upsert({
    where: { assignmentId_studentId: { assignmentId, studentId: student.id } },
    create: {
      assignmentId,
      studentId: student.id,
      files: body.files as Prisma.InputJsonValue,
      note: body.note,
    },
    update: {
      files: body.files as Prisma.InputJsonValue,
      note: body.note,
      submittedAt: new Date(),
      status: "SUBMITTED",
      marks: null,
      comment: null,
      markedAt: null,
    },
  });

  sendSuccess(res, submission, "Assignment submitted successfully.");
});

// Teachers can see submissions for their own assignments. Admin and office can also review.
router.get("/:id/submissions", requireRole("ADMIN", "OFFICE", "TEACHER"), async (req, res) => {
  const assignmentId = idOf(req.params.id);
  const role = res.locals.user.role;

  const assignment = await prisma.assignment.findUnique({ where: { id: assignmentId } });
  if (!assignment) throw new AppError("Assignment not found.", 404);

  if (role === "TEACHER") {
    const teacher = await getTeacher(res.locals.user.id);
    if (assignment.teacherId !== teacher.id) throw new AppError("You are not allowed to view these submissions.", 403);
  }

  const submissions = await prisma.assignmentSubmission.findMany({
    where: { assignmentId },
    include: {
      student: { include: { user: { select: { name: true, username: true } } } },
    },
    orderBy: { submittedAt: "desc" },
  });

  sendSuccess(res, submissions);
});

// Mark a submission and provide feedback.
router.patch("/:id/submissions/:submissionId", requireRole("ADMIN", "OFFICE", "TEACHER"), async (req, res) => {
  const assignmentId = idOf(req.params.id);
  const submissionId = idOf(req.params.submissionId);
  const body = z.object({
    marks: z.number().min(0),
    comment: z.string().max(5000).default(""),
    status: z.enum(["GRADED", "RETURNED"]).default("GRADED"),
  }).parse(req.body);

  const assignment = await prisma.assignment.findUnique({ where: { id: assignmentId } });
  if (!assignment) throw new AppError("Assignment not found.", 404);

  if (res.locals.user.role === "TEACHER") {
    const teacher = await getTeacher(res.locals.user.id);
    if (assignment.teacherId !== teacher.id) throw new AppError("You are not allowed to mark this assignment.", 403);
  }

  if (body.marks > assignment.maxMarks) {
    throw new AppError(`Marks cannot exceed ${assignment.maxMarks}.`);
  }

  const submission = await prisma.assignmentSubmission.findFirst({
    where: { id: submissionId, assignmentId },
  });
  if (!submission) throw new AppError("Submission not found.", 404);

  const updated = await prisma.assignmentSubmission.update({
    where: { id: submissionId },
    data: {
      marks: body.marks,
      comment: body.comment,
      status: body.status,
      markedAt: new Date(),
    },
  });

  sendSuccess(res, updated, "Submission marked successfully.");
});

// Only the teacher who created the assignment can edit or delete it.
router.patch("/:id", requireRole("TEACHER"), checkGrade, async (req, res) => {
  const id = idOf(req.params.id);
  const teacher = await getTeacher(res.locals.user.id);
  const current = await prisma.assignment.findUnique({ where: { id } });

  if (!current) throw new AppError("Assignment not found.", 404);
  if (current.teacherId !== teacher.id) throw new AppError("You are not allowed to edit this assignment.", 403);

  const body = createSchema.partial().parse(req.body);
  let courseId: number | undefined;

  if (body.course) {
    const course = await checkTeacherCourse(teacher.id, body.course);
    courseId = course.id;
  }
  if (body.month !== undefined && !monthDate(body.month)) {
    throw new AppError("Month must be in the format January 2027.");
  }

  const updated = await prisma.assignment.update({
    where: { id },
    data: {
      ...(courseId !== undefined ? { courseId } : {}),
      ...(body.grade !== undefined ? { grade: body.grade } : {}),
      ...(body.month !== undefined ? { month: body.month } : {}),
      ...(body.title !== undefined ? { title: body.title } : {}),
      ...(body.instructions !== undefined ? { instructions: body.instructions } : {}),
      ...(body.deadline !== undefined ? { deadline: new Date(`${body.deadline}T00:00:00.000Z`) } : {}),
      ...(body.maxMarks !== undefined ? { maxMarks: body.maxMarks } : {}),
      ...(body.attachment !== undefined ? { attachment: body.attachment as Prisma.InputJsonValue } : {}),
    },
    include: { course: true },
  });

  sendSuccess(res, updated, "Assignment updated successfully.");
});

router.delete("/:id", requireRole("TEACHER"), async (req, res) => {
  const id = idOf(req.params.id);
  const teacher = await getTeacher(res.locals.user.id);
  const assignment = await prisma.assignment.findUnique({ where: { id } });

  if (!assignment) throw new AppError("Assignment not found.", 404);
  if (assignment.teacherId !== teacher.id) throw new AppError("You are not allowed to delete this assignment.", 403);

  await prisma.assignment.delete({ where: { id } });
  sendSuccess(res, null, "Assignment deleted successfully.");
});

export default router;
