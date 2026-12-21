import { Router } from "express";
import { prisma } from "../config/prisma";
import { requireRole } from "../middleware/auth";
import { sendSuccess } from "../utils/apiResponse";
import { include } from "./students";
import { include as teacherInclude } from "./teachers";

const router = Router();

// A student can only read their own record. Office notes are not sent.
router.get("/student", requireRole("STUDENT"), async (_req, res) => {
  const student = await prisma.student.findUniqueOrThrow({ where: { userId: res.locals.user.id }, include });
  sendSuccess(res, { ...student, notes: "" });
});

// A teacher can only read their own record and the courses they are assigned to.
router.get("/teacher", requireRole("TEACHER"), async (_req, res) => {
  sendSuccess(res, await prisma.teacher.findUniqueOrThrow({ where: { userId: res.locals.user.id }, include: teacherInclude }));
});

export default router;

