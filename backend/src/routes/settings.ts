import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { requireRole } from "../middleware/auth";
import { sendSuccess } from "../utils/apiResponse";
import { getSettings } from "../utils/settings";

const router = Router();
const prefix = z.string().trim().regex(/^[A-Za-z0-9-]{1,20}$/, "Prefix can use letters, numbers and dashes (max 20).");

const schema = z
  .object({
    name: z.string().trim().min(2).max(80),
    phone: z.string().trim().max(30),
    email: z.union([z.literal(""), z.email()]),
    address: z.string().trim().max(200),
    currency: z.string().trim().min(1).max(10),
    defaultFee: z.number().int().min(0).max(1000000),
    studentPrefix: prefix,
    teacherPrefix: prefix,
  })
  .partial();

router.get("/", requireRole(), async (_req, res) => {
  sendSuccess(res, await getSettings());
});

router.put("/", requireRole("ADMIN"), async (req, res) => {
  const body = schema.parse(req.body);
  await getSettings();
  sendSuccess(res, await prisma.setting.update({ where: { id: 1 }, data: body }));
});

export default router;