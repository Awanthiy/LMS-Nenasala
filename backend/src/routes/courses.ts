import { Router } from "express";
import { prisma } from "../config/prisma";
import { requireRole } from "../middleware/auth";
import { sendSuccess } from "../utils/apiResponse";

const router = Router();

router.get("/", requireRole(), async (_req, res) => {
  sendSuccess(res, await prisma.course.findMany({ where: { archived: false }, orderBy: { id: "asc" } }));
});

export default router;
