import { Router } from "express";
import type { Audience, Message, Sender } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { requireRole } from "../middleware/auth";
import { AppError } from "../utils/appError";
import { sendSuccess } from "../utils/apiResponse";
import { currentMonth, idOf } from "../utils/access";
import { fromJson, toJson } from "../utils/json";
import { getSettings } from "../utils/settings";

const router = Router();

const AUDIENCES = ["ALL", "STUDENTS", "TEACHERS", "COURSE", "UNPAID", "GRADE"] as const;
const schema = z.object({
  title: z.string().trim().min(2).max(120),
  message: z.string().trim().min(2).max(2000),
  audience: z.enum(AUDIENCES),
  course: z.string().optional(),
  courses: z.array(z.string()).optional(),
  grades: z.array(z.coerce.string()).optional(),
  studentIds: z.array(z.coerce.string()).optional(),
});

type Target = { audience: Audience; sender: Sender; course: string | null; courses: string[]; grades: string[]; studentIds: string[] };
type Pupil = { id: number; grade: number; courseNames: string[]; hasUnpaid: boolean };

// Same rules the student pages use to decide who sees a message.
function reaches(m: Target, s: Pupil) {
  if (m.sender === "TEACHER") {
    if (m.courses.length && !s.courseNames.some((c) => m.courses.includes(c))) return false;
    if (m.audience === "GRADE") return m.grades.includes(String(s.grade));
    if (m.audience === "STUDENTS" && m.studentIds.length) return m.studentIds.includes(String(s.id));
  }
  if (m.audience === "ALL" || m.audience === "STUDENTS") return true;
  if (m.audience === "COURSE") return !!m.course && s.courseNames.includes(m.course);
  if (m.audience === "UNPAID") return s.hasUnpaid;
  return false;
}

async function pupils(userId?: number): Promise<Pupil[]> {
  const month = currentMonth();
  const rows = await prisma.student.findMany({
    where: { user: { status: "ACTIVE" }, ...(userId ? { userId } : {}) },
    include: {
      enrollments: {
        where: { active: true },
        include: { course: { select: { name: true } }, payments: { where: { month, status: "UNPAID" }, select: { id: true } } },
      },
    },
  });
  return rows.map((s) => ({
    id: s.id,
    grade: s.grade,
    courseNames: s.enrollments.map((e) => e.course.name),
    hasUnpaid: s.enrollments.some((e) => e.payments.length > 0),
  }));
}

const targetOf = (m: Message): Target => ({
  audience: m.audience,
  sender: m.sender,
  course: m.course,
  courses: fromJson<string[]>(m.courses, []),
  grades: fromJson<string[]>(m.grades, []),
  studentIds: fromJson<string[]>(m.studentIds, []),
});

function shape(m: Message) {
  const t = targetOf(m);
  return {
    id: m.id,
    title: m.title,
    message: m.body,
    audience: m.audience,
    course: m.course ?? undefined,
    courses: t.courses.length ? t.courses : undefined,
    grades: t.grades.length ? t.grades : undefined,
    studentIds: t.studentIds.length ? t.studentIds : undefined,
    recipients: m.recipients,
    sentAt: m.sentAt.toISOString(),
    sender: m.sender,
    senderName: m.senderName,
  };
}

router.get("/", requireRole(), async (_req, res) => {
  const user = res.locals.user;
  const rows = await prisma.message.findMany({ orderBy: { id: "desc" }, take: 500 });

  if (user.role === "ADMIN" || user.role === "OFFICE") return sendSuccess(res, rows.map(shape));

  if (user.role === "TEACHER") {
    const teacher = await prisma.teacher.findUniqueOrThrow({ where: { userId: user.id }, include: { courses: { select: { name: true } } } });
    const mine = new Set(teacher.courses.map((c) => c.name));
    const visible = rows.filter(
      (m) =>
        (m.sender === "TEACHER" && m.senderUserId === user.id) ||
        (m.sender === "OFFICE" && (m.audience === "ALL" || m.audience === "TEACHERS" || (m.audience === "COURSE" && !!m.course && mine.has(m.course)))),
    );
    return sendSuccess(res, visible.map(shape));
  }

  const [me] = await pupils(user.id);
  sendSuccess(res, me ? rows.filter((m) => reaches(targetOf(m), me)).map(shape) : []);
});

// Admin writes to anyone. A teacher writes only to students of their own classes.
router.post("/", requireRole("ADMIN", "TEACHER"), async (req, res) => {
  const user = res.locals.user;
  const body = schema.parse(req.body);

  let sender: Sender = "OFFICE";
  let senderName = `${(await getSettings()).name} office`;
  const course = body.course ?? null;
  let courses = body.courses ?? [];

  if (user.role === "TEACHER") {
    if (body.audience !== "ALL" && body.audience !== "COURSE" && body.audience !== "GRADE" && body.audience !== "STUDENTS") {
      throw new AppError("Teachers can only message their own students.", 403);
    }
    const teacher = await prisma.teacher.findUniqueOrThrow({ where: { userId: user.id }, include: { courses: { select: { name: true } } } });
    const mine = teacher.courses.map((c) => c.name);
    courses = courses.length ? courses : course ? [course] : mine;
    if (courses.some((c) => !mine.includes(c))) throw new AppError("You can only message your own classes.", 403);
    if (body.audience === "COURSE" && (!course || !mine.includes(course))) throw new AppError("Choose one of your classes.");
    if (body.audience === "STUDENTS" && !body.studentIds?.length) throw new AppError("Choose at least one student.");
    sender = "TEACHER";
    senderName = user.name;
  }
  if (body.audience === "COURSE" && !course) throw new AppError("Choose a class.");
  if (body.audience === "GRADE" && !body.grades?.length) throw new AppError("Choose a grade.");

  const target: Target = { audience: body.audience, sender, course, courses, grades: body.grades ?? [], studentIds: body.studentIds ?? [] };
  const students = (await pupils()).filter((s) => reaches(target, s)).length;
  const teachers =
    sender === "OFFICE" && (body.audience === "ALL" || body.audience === "TEACHERS")
      ? await prisma.teacher.count({ where: { user: { status: "ACTIVE" } } })
      : 0;
  const recipients = students + teachers;
  if (!recipients) throw new AppError("No one would receive this message.");

  const saved = await prisma.message.create({
    data: {
      title: body.title,
      body: body.message,
      audience: body.audience,
      course,
      courses: courses.length ? toJson(courses) : null,
      grades: target.grades.length ? toJson(target.grades) : null,
      studentIds: target.studentIds.length ? toJson(target.studentIds) : null,
      recipients,
      sender,
      senderName,
      senderUserId: user.id,
    },
  });
  sendSuccess(res, shape(saved), "Message sent", 201);
});

router.delete("/:id", requireRole("ADMIN", "TEACHER"), async (req, res) => {
  const message = await prisma.message.findUnique({ where: { id: idOf(req.params.id) } });
  if (!message) throw new AppError("Message not found.", 404);
  if (res.locals.user.role === "TEACHER" && message.senderUserId !== res.locals.user.id) {
    throw new AppError("You can only delete your own messages.", 403);
  }
  await prisma.message.delete({ where: { id: message.id } });
  sendSuccess(res, null);
});

// Which messages this student has opened.
router.get("/read", requireRole("STUDENT"), async (_req, res) => {
  const student = await prisma.student.findUniqueOrThrow({ where: { userId: res.locals.user.id } });
  const rows = await prisma.messageRead.findMany({ where: { studentId: student.id }, select: { messageId: true } });
  sendSuccess(res, rows.map((r) => r.messageId));
});

router.post("/read", requireRole("STUDENT"), async (req, res) => {
  const { ids } = z.object({ ids: z.array(z.number().int().positive()).max(2000) }).parse(req.body);
  const student = await prisma.student.findUniqueOrThrow({ where: { userId: res.locals.user.id } });
  const messages = await prisma.message.findMany({ where: { id: { in: ids } }, select: { id: true } });
  await prisma.messageRead.createMany({ data: messages.map((m) => ({ messageId: m.id, studentId: student.id })), skipDuplicates: true });
  sendSuccess(res, null);
});

export default router;