import { prisma } from "../config/prisma";
import { currentMonth } from "./access";

const addMonths = (d: Date, n: number) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1));

// Keeps every active class ready for the current month (unpaid until the office records the payment)
// and for the next month (upcoming). It is safe to run as often as needed.
export async function rolloverMonths() {
  const now = currentMonth();
  const next = addMonths(now, 1);

  // A month that has arrived is no longer "upcoming".
  await prisma.payment.updateMany({
    where: { status: "UPCOMING", month: { lte: now } },
    data: { status: "UNPAID" },
  });

  const enrollments = await prisma.enrollment.findMany({
    where: { active: true, course: { archived: false }, student: { user: { status: "ACTIVE" } } },
    select: {
      id: true,
      course: { select: { fee: true } },
      payments: { where: { month: { in: [now, next] } }, select: { month: true } },
    },
  });

  const rows: { enrollmentId: number; month: Date; amount: number; status: "UNPAID" | "UPCOMING" }[] = [];
  for (const e of enrollments) {
    const have = new Set(e.payments.map((p) => p.month.getTime()));
    if (!have.has(now.getTime())) rows.push({ enrollmentId: e.id, month: now, amount: e.course.fee, status: "UNPAID" });
    if (!have.has(next.getTime())) rows.push({ enrollmentId: e.id, month: next, amount: e.course.fee, status: "UPCOMING" });
  }

  if (rows.length > 0) await prisma.payment.createMany({ data: rows, skipDuplicates: true });
}
