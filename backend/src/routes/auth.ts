import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { env } from "../config/env";
import { prisma } from "../config/prisma";
import { requireRole } from "../middleware/auth";
import { AppError } from "../utils/appError";
import { sendSuccess } from "../utils/apiResponse";

const router = Router();
const loginSchema = z.object({ username: z.string().trim().min(1), password: z.string().min(1).max(64) });

// Simple brute-force protection: 10 wrong tries per username and IP in 15 minutes.
const failures = new Map<string, { count: number; until: number }>();

router.post("/login", async (req, res) => {
  const { username, password } = loginSchema.parse(req.body);
  const key = `${req.ip}|${username.toLowerCase()}`;
  const old = failures.get(key);
  const entry = old && old.until > Date.now() ? old : { count: 0, until: Date.now() + 15 * 60 * 1000 };
  if (entry.count >= 10) throw new AppError("Too many attempts. Try again later.", 429);

  const user = await prisma.user.findUnique({ where: { username }, include: { student: true, teacher: true } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    failures.set(key, { ...entry, count: entry.count + 1 });
    throw new AppError("Invalid username or password.", 401);
  }
  if (user.status !== "ACTIVE") throw new AppError("Your account is inactive.", 403);
  failures.delete(key);
  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

  const token = jwt.sign({ sub: String(user.id) }, env.JWT_SECRET, { algorithm: "HS256", expiresIn: "8h" });
  sendSuccess(res, { token, user: { id: user.id, name: user.name, username: user.username, role: user.role, studentId: user.student?.id, teacherId: user.teacher?.id } });
});

router.post("/password", requireRole(), async (req, res) => {
  const body = z.object({ current: z.string().max(64), next: z.string().min(6).max(64) }).parse(req.body);
  const user = await prisma.user.findUniqueOrThrow({ where: { id: res.locals.user.id } });
  if (!(await bcrypt.compare(body.current, user.passwordHash))) throw new AppError("The current password is wrong.");
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(body.next, 12) } });
  // Tell the admin that an office password changed. The password itself is never saved in readable form.
  if (user.role === "OFFICE") {
    await prisma.activity
      .create({ data: { kind: "PASSWORD", text: `Password changed by office account ${user.username}`, byUserId: user.id, byName: user.name, byRole: user.role, link: "/admin/users" } })
      .catch((error) => console.error("Could not save activity:", error));
  }
  sendSuccess(res, null);
});

router.get("/me", requireRole(), (_req, res) => {
  sendSuccess(res, res.locals.user);
});

export default router;

