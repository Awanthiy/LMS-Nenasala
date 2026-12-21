import { Router } from "express";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { requireRole } from "../middleware/auth";
import { AppError } from "../utils/appError";
import { sendSuccess } from "../utils/apiResponse";
import { assertCourseAccess, courseByName, idOf, studentContext, teacherCourseIds } from "../utils/access";
import { fromJson, toJson } from "../utils/json";
import { monthNameDate } from "../utils/months";

const router = Router();
router.use(requireRole("STUDENT", "TEACHER", "ADMIN"));
const teacherOnly = requireRole("TEACHER");

const question = z
  .object({
    text: z.string().trim().min(3).max(300),
    options: z.array(z.string().trim().min(1).max(150)).min(2).max(6),
    correct: z.number().int().min(0),
  })
  .refine((q) => q.correct < q.options.length, "The correct answer must be one of the options.");
const schema = z.object({
  course: z.string().min(1),
  grade: z.number().int().min(6).max(11),
  month: z.string().trim().refine((v) => monthNameDate(v) !== null, "Month must look like March 2027."),
  title: z.string().trim().min(3).max(120),
  questions: z.array(question).min(1).max(50),
});

type Question = { text: string; options: string[]; correct: number };
type Ctx = Awaited<ReturnType<typeof studentContext>>;

const baseInclude = {
  course: { select: { name: true } },
  attempts: { include: { student: { include: { user: { select: { name: true } } } } } },
} satisfies Prisma.QuizInclude;
type Row = Prisma.QuizGetPayload<{ include: typeof baseInclude }>;

// A month opens only when it is paid.
function paid(ctx: Ctx, q: { courseId: number; month: string }) {
  const date = monthNameDate(q.month);
  return date !== null && ctx.isPaid(q.courseId, date);
}

function shape(q: Row, studentView: boolean, locked = false) {
  const questions = fromJson<Question[]>(q.questions, []);
  const attempts = q.attempts.map((a) => ({
    studentId: a.studentId,
    studentName: a.student.user.name,
    score: a.score,
    total: a.total,
    answers: fromJson<number[]>(a.answers, []),
    at: a.at.toISOString(),
  }));
  // A student only sees the right answers after they have tried the quiz.
  const showAnswers = !studentView || attempts.length > 0;
  return {
    id: q.id,
    course: q.course.name,
    grade: q.grade,
    month: q.month,
    title: q.title,
    locked,
    questions: locked ? [] : questions.map((x) => (showAnswers ? x : { text: x.text, options: x.options })),
    attempts,
  };
}

router.get("/", async (_req, res) => {
  const user = res.locals.user;

  if (user.role === "STUDENT") {
    const ctx = await studentContext(user.id);
    const rows = await prisma.quiz.findMany({
      where: { grade: ctx.student.grade, courseId: { in: ctx.courseIds } },
      include: { ...baseInclude, attempts: { ...baseInclude.attempts, where: { studentId: ctx.student.id } } },
      orderBy: { id: "desc" },
    });
    return sendSuccess(res, rows.map((q) => shape(q, true, !paid(ctx, q))));
  }

  const where = user.role === "TEACHER" ? { courseId: { in: await teacherCourseIds(user.id) } } : {};
  const rows = await prisma.quiz.findMany({ where, include: baseInclude, orderBy: { id: "desc" } });
  sendSuccess(res, rows.map((q) => shape(q, false)));
});

router.post("/", teacherOnly, async (req, res) => {
  const body = schema.parse(req.body);
  const course = await courseByName(body.course, res.locals.user);
  const quiz = await prisma.quiz.create({
    data: {
      courseId: course.id,
      grade: body.grade,
      month: body.month,
      title: body.title,
      questions: toJson(body.questions),
      createdById: res.locals.user.id,
    },
    include: baseInclude,
  });
  sendSuccess(res, shape(quiz, false), "Quiz created", 201);
});

router.delete("/:id", teacherOnly, async (req, res) => {
  const quiz = await prisma.quiz.findUnique({ where: { id: idOf(req.params.id) } });
  if (!quiz) throw new AppError("Quiz not found.", 404);
  await assertCourseAccess(quiz.courseId, res.locals.user);
  await prisma.quiz.delete({ where: { id: quiz.id } });
  sendSuccess(res, null);
});

// The server marks the quiz. A new attempt replaces the old one.
router.post("/:id/attempt", requireRole("STUDENT"), async (req, res) => {
  const { answers } = z.object({ answers: z.array(z.number().int().min(0).max(5)) }).parse(req.body);
  const ctx = await studentContext(res.locals.user.id);
  const quiz = await prisma.quiz.findUnique({ where: { id: idOf(req.params.id) } });
  if (!quiz || !ctx.courseIds.includes(quiz.courseId) || quiz.grade !== ctx.student.grade) throw new AppError("Quiz not found.", 404);
  if (!paid(ctx, quiz)) throw new AppError("This month is not paid yet.", 403);

  const questions = fromJson<Question[]>(quiz.questions, []);
  if (answers.length !== questions.length) throw new AppError("Please answer every question.");
  const score = questions.reduce((n, q, i) => n + (answers[i] === q.correct ? 1 : 0), 0);
  const at = new Date();

  await prisma.quizAttempt.upsert({
    where: { quizId_studentId: { quizId: quiz.id, studentId: ctx.student.id } },
    update: { score, total: questions.length, answers: toJson(answers), at },
    create: { quizId: quiz.id, studentId: ctx.student.id, score, total: questions.length, answers: toJson(answers), at },
  });
  sendSuccess(res, { score, total: questions.length, answers, at: at.toISOString(), correct: questions.map((q) => q.correct) });
});

export default router;