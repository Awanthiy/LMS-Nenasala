import { Router } from "express";
import auth from "./auth";
import me from "./me";
import courses from "./courses";
import students from "./students";
import { sendSuccess } from "../utils/apiResponse";

const router = Router();

router.get("/health", (_req, res) => {
  sendSuccess(res, { status: "ok", time: new Date().toISOString() }, "API is running");
});

router.use("/auth", auth);
router.use("/me", me);
router.use("/courses", courses);
router.use("/students", students);

export default router;
