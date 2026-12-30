import { raw as rawBody } from "express";
import { uploadUrl } from "../utils/files";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { requireRole } from "../middleware/auth";
import { sendSuccess } from "../utils/apiResponse";
import { AppError } from "../utils/appError";

const router = Router();
const admin = requireRole("ADMIN");
const text = (max: number) => z.string().trim().min(1).max(max);

const registration = z.object({
  name: text(100),
  phone: z.string().trim().regex(/^[0-9+ ]{9,15}$/),
  course: text(100),
  message: z.string().trim().max(1000).default(""),
});

const vacancy = z.object({
  title: text(150),
  company: text(150),
  place: text(100),
  closing: z.iso.date().transform((d) => new Date(d)),
});

// Public: used by the website
router.post("/registrations", async (req, res) => {
  const body = registration.parse(req.body);
  const recent = await prisma.webRegistration.count({ where: { createdAt: { gt: new Date(Date.now() - 10 * 60 * 1000) } } });
  if (recent >= 50) throw new AppError("Too many requests. Please try again later.", 429);
  await prisma.webRegistration.create({ data: body });
  sendSuccess(res, null);
});

router.get("/vacancies", async (_req, res) => {
  const today = new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
  sendSuccess(res, await prisma.vacancy.findMany({ where: { closing: { gte: new Date(today) } }, orderBy: { closing: "asc" } }));
});

// Admin only
router.get("/registrations", admin, async (_req, res) => {
  sendSuccess(res, await prisma.webRegistration.findMany({ orderBy: { id: "desc" }, take: 200 }));
});

router.get("/vacancies/all", admin, async (_req, res) => {
  sendSuccess(res, await prisma.vacancy.findMany({ orderBy: { id: "desc" } }));
});

router.post("/vacancies", admin, async (req, res) => {
  sendSuccess(res, await prisma.vacancy.create({ data: vacancy.parse(req.body) }));
});

router.put("/vacancies/:id", admin, async (req, res) => {
  sendSuccess(res, await prisma.vacancy.update({ where: { id: Number(req.params.id) }, data: vacancy.parse(req.body) }));
});

router.delete("/vacancies/:id", admin, async (req, res) => {
  await prisma.vacancy.delete({ where: { id: Number(req.params.id) } });
  sendSuccess(res, null);
});

const event = z.object({
  title: text(150),
  category: text(50),
  date: z.union([z.literal(""), z.iso.date()]).transform((d) => (d ? new Date(d) : null)),
  time: z.string().trim().max(50),
  venue: z.string().trim().max(150),
  text: text(5000),
  photo: z.union([z.literal(""), uploadUrl]),
});

router.get("/events", async (_req, res) => {
  sendSuccess(res, await prisma.webEvent.findMany({ orderBy: [{ date: "desc" }, { id: "desc" }], take: 100 }));
});

router.post("/events", admin, async (req, res) => {
  sendSuccess(res, await prisma.webEvent.create({ data: event.parse(req.body) }));
});

router.put("/events/:id", admin, async (req, res) => {
  sendSuccess(res, await prisma.webEvent.update({ where: { id: Number(req.params.id) }, data: event.parse(req.body) }));
});

router.delete("/events/:id", admin, async (req, res) => {
  await prisma.webEvent.delete({ where: { id: Number(req.params.id) } });
  sendSuccess(res, null);
});

const contact = z.object({
  name: text(100),
  email: z.email().max(150),
  phone: z.string().trim().max(20).default(""),
  subject: text(150),
  message: text(2000),
});

router.post("/messages", async (req, res) => {
  const body = contact.parse(req.body);
  const recent = await prisma.webMessage.count({ where: { createdAt: { gt: new Date(Date.now() - 10 * 60 * 1000) } } });
  if (recent >= 50) throw new AppError("Too many requests. Please try again later.", 429);
  await prisma.webMessage.create({ data: body });
  sendSuccess(res, null);
});

router.get("/messages", admin, async (_req, res) => {
  sendSuccess(res, await prisma.webMessage.findMany({ orderBy: { id: "desc" }, take: 200 }));
});

router.delete("/messages/:id", admin, async (req, res) => {
  await prisma.webMessage.delete({ where: { id: Number(req.params.id) } });
  sendSuccess(res, null);
});

const application = z.object({
  job: text(150),
  name: text(100),
  phone: text(20),
  email: z.union([z.literal(""), z.email().max(150)]).default(""),
  address: text(255),
  education: text(2000),
  experience: z.string().trim().max(2000).default(""),
});

router.post("/applications", rawBody({ type: "multipart/form-data", limit: "3mb" }), async (req, res) => {
  const form = await new Response(req.body, { headers: { "Content-Type": req.headers["content-type"] ?? "" } }).formData();
  const body = application.parse(Object.fromEntries([...form].filter(([, v]) => typeof v === "string")));
  const recent = await prisma.webApplication.count({ where: { createdAt: { gt: new Date(Date.now() - 10 * 60 * 1000) } } });
  if (recent >= 50) throw new AppError("Too many requests. Please try again later.", 429);

  const file = form.get("cv");
  let cvData: Uint8Array<ArrayBuffer> | null = null;
  if (file && typeof file !== "string" && file.size > 0) {
    cvData = new Uint8Array(await file.arrayBuffer());
    if (file.size > 2 * 1024 * 1024 || Buffer.from(cvData.subarray(0, 5)).toString() !== "%PDF-") {
      throw new AppError("CV must be a PDF under 2 MB.", 400);
    }
  }
  await prisma.webApplication.create({ data: { ...body, cvData, cvSize: cvData?.length ?? 0 } });
  sendSuccess(res, null);
});

router.get("/applications", admin, async (_req, res) => {
  const items = await prisma.webApplication.findMany({
    orderBy: { id: "desc" },
    take: 200,
    select: { id: true, job: true, name: true, phone: true, email: true, address: true, education: true, experience: true, createdAt: true, cvSize: true },
  });
  sendSuccess(res, items);
});

router.get("/applications/:id/cv", admin, async (req, res) => {
  const item = await prisma.webApplication.findUnique({ where: { id: Number(req.params.id) }, select: { cvData: true } });
  if (!item?.cvData) throw new AppError("CV not found.", 404);
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", "attachment");
  res.send(Buffer.from(item.cvData));
});

router.delete("/applications/:id", admin, async (req, res) => {
  await prisma.webApplication.delete({ where: { id: Number(req.params.id) } });
  sendSuccess(res, null);
});

export default router;