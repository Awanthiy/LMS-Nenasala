import { Router } from "express";
import { prisma } from "../config/prisma";
import { requireRole } from "../middleware/auth";
import { sendSuccess } from "../utils/apiResponse";
import { include } from "./students";

const router = Router();

// A student can only read their own record. Office notes are not sent.
router.get("/student", requireRole("STUDENT"), async (_req, res) => {
  const student = await prisma.student.findUniqueOrThrow({ where: { userId: res.locals.user.id }, include });
  sendSuccess(res, { ...student, notes: "" });
});

export default router;
