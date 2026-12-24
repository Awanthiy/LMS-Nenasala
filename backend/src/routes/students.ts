import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { requireRole } from "../middleware/auth";
import { AppError } from "../utils/appError";
import { nextNumber } from "../utils/numbering";
import { logStudentActivity } from "../utils/activity";
import { getSettings } from "../utils/settings";
import { sendSuccess } from "../utils/apiResponse";

const router = Router();

// Teacher can only view students enrolled in the teacher's assigned courses.
router.get("/teacher", requireRole("TEACHER"), async (_req, res) => {
  const teacher = await prisma.teacher.findUnique({
    where: { userId: res.locals.user.id },
    select: { courses: { select: { id: true } } },
  });

  if (!teacher) throw new AppError("Teacher profile not found.", 404);

  const courseIds = teacher.courses.map((course) => course.id);

  if (courseIds.length === 0) {
    sendSuccess(res, []);
    return;
  }

  const students = await prisma.student.findMany({
    where: {
      user: { status: "ACTIVE" },
      enrollments: {
        some: { active: true, courseId: { in: courseIds } },
      },
    },
    select: {
      id: true,
      phone: true,
      grade: true,
      batch: true,
      guardianName: true,
      guardianPhone: true,
      user: {
        select: {
          name: true,
          username: true,
          status: true,
          createdAt: true,
        },
      },
      enrollments: {
        where: { active: true, courseId: { in: courseIds } },
        select: {
          id: true,
          course: { select: { id: true, name: true } },
          payments: {
            orderBy: { month: "asc" },
            select: { month: true, status: true, amount: true },
          },
        },
      },
    },
    orderBy: { id: "asc" },
  });

  sendSuccess(res, students);
});
router.use(requireRole("ADMIN", "OFFICE"));

const PREFIX = "NNS-2027-";
const phone = z.string().regex(/^0\d{9}$/, "Enter a phone number like 0771234567.");
const schema = z.object({
  name: z.string().trim().min(3),
  password: z.string().min(6).max(64),
  phone,
  grade: z.number().int().min(6).max(13),
  guardianName: z.string().trim().min(3),
  guardianPhone: phone,
  courseIds: z.array(z.number().int()).min(1),
  regNo: z.string().trim().min(4).max(30).optional(),
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional(),
});

// Never send passwordHash to the browser.
export const include = {
  user: { select: { name: true, username: true, status: true, createdAt: true } },
  enrollments: { where: { active: true }, include: { course: true, payments: { orderBy: { month: "asc" as const } } } },
};

// Notes are private to the admin, so office staff always get them blanked.
const forRole = <T extends { notes: string }>(role: string, student: T): T =>
  role === "ADMIN" ? student : { ...student, notes: "" };

router.get("/", async (_req, res) => {
  const students = await prisma.student.findMany({ include, orderBy: { id: "asc" } });
  sendSuccess(res, students.map((s) => forRole(res.locals.user.role, s)));
});

router.post("/", async (req, res) => {
  const { name, password, courseIds, regNo, month: firstMonth, ...details } = schema.parse(req.body);
  const ids = [...new Set(courseIds)];
  const courses = await prisma.course.findMany({ where: { id: { in: ids }, archived: false } });
  if (courses.length !== ids.length) throw new AppError("Unknown course selected.");

  const username = regNo || (await nextNumber((await getSettings()).studentPrefix, 4));

  const now = new Date();
  const month = firstMonth
    ? new Date(`${firstMonth}-01T00:00:00Z`)
    : new Date(Date.UTC(now.getFullYear(), now.getMonth(), 1));
  if (await prisma.user.findUnique({ where: { username } })) {
    throw new AppError("That registration number is already used.", 409);
  }

  const student = await prisma.student.create({
    data: {
      ...details,
      batch: "2027-A",
      user: { create: { name, username, role: "STUDENT", passwordHash: await bcrypt.hash(password, 12) } },
      enrollments: {
        create: courses.map((c) => ({
          courseId: c.id,
          payments: {
            create: [
              { month, amount: c.fee },
              { month: new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 1)), amount: c.fee, status: "UPCOMING" as const },
            ],
          },
        })),
      },
    },
    include,
  });
  await logStudentActivity(res.locals.user, "STUDENT", student.id, "Registered a new student");
  sendSuccess(res, student, "Student created", 201);
});

const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
const day = (m: string) => new Date(`${m}-01T00:00:00Z`);
const idOf = (value: unknown) => z.coerce.number().int().positive().parse(value);

async function findEnrollment(studentId: number, course: string) {
  const found = await prisma.enrollment.findFirst({ where: { studentId, active: true, course: { name: course } } });
  if (!found) throw new AppError("This student is not in that class.", 404);
  return found;
}

router.patch("/:id", async (req, res) => {
  const { name, status, password, ...details } = schema
    .pick({ name: true, password: true, phone: true, grade: true, guardianName: true, guardianPhone: true })
    .extend({ status: z.enum(["ACTIVE", "INACTIVE"]), notes: z.string().max(2000), photo: z.string().max(255).regex(/^\/uploads\/[A-Za-z0-9._-]+$/).nullable() })
    .partial()
    .parse(req.body);
  if (details.notes !== undefined && res.locals.user.role !== "ADMIN") {
    throw new AppError("Only the admin can change notes.", 403);
  }
  const passwordHash = password ? await bcrypt.hash(password, 12) : undefined;
  await prisma.student.update({
    where: { id: idOf(req.params.id) },
    data: { ...details, user: { update: { name, status, passwordHash } } },
  });
  if (password) await logStudentActivity(res.locals.user, "PASSWORD", idOf(req.params.id), "Reset a student password");
  sendSuccess(res, null);
});

router.post("/:id/courses", async (req, res) => {
  const body = z.object({ course: z.string(), month, next: month }).parse(req.body);
  const studentId = idOf(req.params.id);
  const course = await prisma.course.findUnique({ where: { name: body.course } });
  if (!course || course.archived) throw new AppError("Unknown course selected.");
  const enrollment = await prisma.enrollment.upsert({
    where: { studentId_courseId: { studentId, courseId: course.id } },
    update: { active: true },
    create: { studentId, courseId: course.id },
  });
  for (const [m, status] of [[body.month, "UNPAID"], [body.next, "UPCOMING"]] as const) {
    await prisma.payment.upsert({
      where: { enrollmentId_month: { enrollmentId: enrollment.id, month: day(m) } },
      update: {},
      create: { enrollmentId: enrollment.id, month: day(m), amount: course.fee, status },
    });
  }
  sendSuccess(res, null);
});

// The class is only switched off, so the payment history is kept.
router.delete("/:id/courses", async (req, res) => {
  const { course } = z.object({ course: z.string() }).parse(req.body);
  const enrollment = await findEnrollment(idOf(req.params.id), course);
  await prisma.enrollment.update({ where: { id: enrollment.id }, data: { active: false } });
  sendSuccess(res, null);
});

router.post("/:id/pay", async (req, res) => {
  const body = z
    .object({
      course: z.string(),
      month,
      amount: z.number().int().positive(),
      date: z.iso.date(),
      method: z.enum(["CASH", "BANK_TRANSFER", "OTHER"]),
      reference: z.string().max(100).optional(),
    })
    .parse(req.body);
  const enrollment = await findEnrollment(idOf(req.params.id), body.course);
  const where = { enrollmentId_month: { enrollmentId: enrollment.id, month: day(body.month) } };
  const details = { amount: body.amount, method: body.method, reference: body.reference ?? null };

  await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.upsert({ where, update: {}, create: { ...where.enrollmentId_month, amount: body.amount } });
    // Changes the row only if it is not paid yet, so a double click cannot record it twice.
    const changed = await tx.payment.updateMany({
      where: { id: payment.id, status: { not: "PAID" } },
      data: { ...details, status: "PAID", paidAt: new Date(body.date) },
    });
    if (!changed.count) throw new AppError("This month is already paid.", 409);
    await tx.paymentLog.create({ data: { ...details, action: "PAID", paymentId: payment.id, by: res.locals.user.name } });
  });
  await logStudentActivity(res.locals.user, "PAYMENT", enrollment.studentId, `Marked ${body.course} ${body.month} as paid`);
  sendSuccess(res, null);
});

router.post("/:id/void", requireRole("ADMIN"), async (req, res) => {
  const body = z.object({ course: z.string(), month, reason: z.string().max(300).default("") }).parse(req.body);
  const enrollment = await findEnrollment(idOf(req.params.id), body.course);

  await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({
      where: { enrollmentId_month: { enrollmentId: enrollment.id, month: day(body.month) } },
    });
    if (!payment) throw new AppError("Payment not found.", 404);
    const changed = await tx.payment.updateMany({
      where: { id: payment.id, status: "PAID" },
      data: { status: "UNPAID", method: null, reference: null, paidAt: null },
    });
    if (!changed.count) throw new AppError("This month is not paid.", 409);
    await tx.paymentLog.create({
      data: {
        action: "VOIDED",
        paymentId: payment.id,
        amount: payment.amount,
        method: payment.method,
        reference: payment.reference,
        reason: body.reason || "No reason given",
        by: res.locals.user.name,
      },
    });
  });
  sendSuccess(res, null);
});

router.get("/log", requireRole("ADMIN", "OFFICE"), async (_req, res) => {
  sendSuccess(
    res,
    await prisma.paymentLog.findMany({
      orderBy: { id: "desc" },
      include: { payment: { include: { enrollment: { include: { course: true, student: { include: { user: { select: { name: true, username: true } } } } } } } } },
    }),
  );
});

export default router;


