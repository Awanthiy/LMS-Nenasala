import { Router } from "express";
import auth from "./auth";
import me from "./me";
import courses from "./courses";
import lessons from "./lessons";
import assignments from "./assignments";
import students from "./students";
import teachers from "./teachers";
import users from "./users";
import { sendSuccess } from "../utils/apiResponse";

const router = Router();

router.get("/health", (_req, res) => {
  sendSuccess(res, { status: "ok", time: new Date().toISOString() }, "API is running");
});

router.use("/auth", auth);
router.use("/me", me);
router.use("/courses", courses);
router.use("/lessons", lessons);
router.use("/assignments", assignments);
router.use("/students", students);
router.use("/teachers", teachers);
router.use("/users", users);

export default router;


