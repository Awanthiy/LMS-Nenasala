import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { requireRole } from "../middleware/auth";
import { AppError } from "../utils/appError";
import { sendSuccess } from "../utils/apiResponse";

const router = Router();

const courseSchema = z.object({
  name: z.string().trim().min(2).max(100),
  fee: z.number().int().min(0).max(10000000),
  description: z.string().trim().max(2000).default(""),
});

const idSchema = z.coerce.number().int().positive();

router.get("/", requireRole(), async (req, res) => {
  const includeArchived = req.query.includeArchived === "true";

  if (includeArchived && res.locals.user.role !== "ADMIN") {
    throw new AppError("Only the admin can view archived courses.", 403);
  }

  const courses = await prisma.course.findMany({
    where: includeArchived ? {} : { archived: false },
    include: {
      _count: {
        select: { enrollments: true, teachers: true },
      },
    },
    orderBy: { id: "asc" },
  });

  sendSuccess(res, courses);
});

router.post("/", requireRole("ADMIN"), async (req, res) => {
  const body = courseSchema.parse(req.body);

  const existing = await prisma.course.findUnique({
    where: { name: body.name },
  });

  if (existing) {
    throw new AppError("A course with this name already exists.", 409);
  }

  const course = await prisma.course.create({
    data: body,
  });

  sendSuccess(res, course, "Course created successfully.", 201);
});

router.patch("/:id", requireRole("ADMIN"), async (req, res) => {
  const id = idSchema.parse(req.params.id);
  const body = courseSchema.partial().refine(
    (value) => Object.keys(value).length > 0,
    "Provide at least one field to update.",
  ).parse(req.body);

  const existing = await prisma.course.findUnique({
    where: { id },
  });

  if (!existing) {
    throw new AppError("Course not found.", 404);
  }

  if (body.name && body.name !== existing.name) {
    const duplicate = await prisma.course.findUnique({
      where: { name: body.name },
    });

    if (duplicate) {
      throw new AppError("A course with this name already exists.", 409);
    }
  }

  const course = await prisma.course.update({
    where: { id },
    data: body,
  });

  sendSuccess(res, course, "Course updated successfully.");
});

router.delete("/:id", requireRole("ADMIN"), async (req, res) => {
  const id = idSchema.parse(req.params.id);

  const course = await prisma.course.findUnique({
    where: { id },
  });

  if (!course) {
    throw new AppError("Course not found.", 404);
  }

  if (course.archived) {
    throw new AppError("This course is already archived.", 409);
  }

  const updated = await prisma.course.update({
    where: { id },
    data: { archived: true },
  });

  sendSuccess(res, updated, "Course archived successfully.");
});

router.post("/:id/restore", requireRole("ADMIN"), async (req, res) => {
  const id = idSchema.parse(req.params.id);
  const course = await prisma.course.findUnique({ where: { id } });
  if (!course) throw new AppError("Course not found.", 404);
  const updated = await prisma.course.update({ where: { id }, data: { archived: false } });
  sendSuccess(res, updated, "Course restored successfully.");
});

export default router;
