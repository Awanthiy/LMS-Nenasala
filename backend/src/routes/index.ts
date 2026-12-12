import { Router } from "express";
import { sendSuccess } from "../utils/apiResponse";

const router = Router();

router.get("/health", (_req, res) => {
  sendSuccess(res, { status: "ok", time: new Date().toISOString() }, "API is running");
});

export default router;
