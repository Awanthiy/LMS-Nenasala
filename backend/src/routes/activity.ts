import { Router } from "express";
import { prisma } from "../config/prisma";
import { requireRole } from "../middleware/auth";
import { sendSuccess } from "../utils/apiResponse";
import { idOf } from "../utils/access";

const router = Router();
router.use(requireRole("ADMIN"));

router.get("/", async (_req, res) => {
  const rows = await prisma.activity.findMany({ orderBy: { id: "desc" }, take: 100 });
  sendSuccess(
    res,
    rows.map((a) => ({
      id: a.id,
      kind: a.kind,
      text: a.text,
      by: a.byName,
      byRole: a.byRole,
      at: a.at.toISOString(),
      read: a.read,
      link: a.link ?? undefined,
    })),
  );
});

router.post("/read-all", async (_req, res) => {
  await prisma.activity.updateMany({ where: { read: false }, data: { read: true } });
  sendSuccess(res, null);
});

router.post("/:id/read", async (req, res) => {
  await prisma.activity.updateMany({ where: { id: idOf(req.params.id) }, data: { read: true } });
  sendSuccess(res, null);
});

export default router;