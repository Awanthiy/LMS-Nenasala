import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { requireRole } from "../middleware/auth";
import { AppError } from "../utils/appError";
import { sendSuccess } from "../utils/apiResponse";

// Office and admin logins. Only the admin can see or change them.
const router = Router();
router.use(requireRole("ADMIN"));

const STAFF = ["ADMIN", "OFFICE"] as const;
const select = { id: true, name: true, username: true, role: true, status: true, createdAt: true };
const idOf = (value: unknown) => z.coerce.number().int().positive().parse(value);

// Student and teacher logins start with NNS- and TCH-, so staff can't use those names.
const username = z
  .string()
  .trim()
  .regex(/^[a-zA-Z0-9._-]{4,30}$/, "Username must be 4 to 30 letters, numbers, dot, dash or underscore.")
  .refine((v) => !/^(nns|tch)-/i.test(v), "That username is reserved for students and teachers.");

async function findStaff(id: number) {
  const user = await prisma.user.findFirst({ where: { id, role: { in: [...STAFF] } } });
  if (!user) throw new AppError("Account not found.", 404);
  return user;
}

router.get("/", async (_req, res) => {
  sendSuccess(res, await prisma.user.findMany({ where: { role: { in: [...STAFF] } }, select, orderBy: { id: "asc" } }));
});

// One account with its profile, for the admin's view page. The password is never sent.
router.get("/:id", async (req, res) => {
  const id = idOf(req.params.id);
  await findStaff(id);
  const user = await prisma.user.findUniqueOrThrow({ where: { id }, select: { ...select, lastLoginAt: true, profile: true } });
  sendSuccess(res, user);
});

router.post("/", async (req, res) => {
  const body = z
    .object({ name: z.string().trim().min(3), username, role: z.enum(STAFF), password: z.string().min(8).max(64) })
    .parse(req.body);
  if (await prisma.user.findUnique({ where: { username: body.username } })) {
    throw new AppError("That username is already taken.", 409);
  }
  const user = await prisma.user.create({
    data: { name: body.name, username: body.username, role: body.role, passwordHash: await bcrypt.hash(body.password, 12) },
    select,
  });
  sendSuccess(res, user, "Account created", 201);
});

router.patch("/:id/status", async (req, res) => {
  const { status } = z.object({ status: z.enum(["ACTIVE", "INACTIVE"]) }).parse(req.body);
  const target = await findStaff(idOf(req.params.id));

  if (status === "INACTIVE") {
    if (target.id === res.locals.user.id) throw new AppError("You can't deactivate your own account.", 409);
    if (target.role === "ADMIN") {
      const others = await prisma.user.count({ where: { role: "ADMIN", status: "ACTIVE", id: { not: target.id } } });
      if (!others) throw new AppError("You can't deactivate the last active admin.", 409);
    }
  }
  await prisma.user.update({ where: { id: target.id }, data: { status } });
  sendSuccess(res, null);
});

router.post("/:id/password", async (req, res) => {
  const { password } = z.object({ password: z.string().min(8).max(64) }).parse(req.body);
  const target = await findStaff(idOf(req.params.id));
  await prisma.user.update({ where: { id: target.id }, data: { passwordHash: await bcrypt.hash(password, 12) } });
  sendSuccess(res, null);
});

export default router;
