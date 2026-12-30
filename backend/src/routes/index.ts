import website from "./website";
import { Router } from "express";
import auth from "./auth";
import me from "./me";
import courses from "./courses";
import students from "./students";
import teachers from "./teachers";
import users from "./users";
import lessons from "./lessons";
import assignments from "./assignments";
import settings from "./settings";
import quizzes from "./quizzes";
import messages from "./messages";
import activity from "./activity";
import uploads from "./uploads";
import { sendSuccess } from "../utils/apiResponse";

const router = Router();

router.get("/health", (_req, res) => {
  sendSuccess(res, { status: "ok", time: new Date().toISOString() }, "API is running");
});

router.use("/auth", auth);
router.use("/me", me);
router.use("/courses", courses);
router.use("/students", students);
router.use("/teachers", teachers);
router.use("/users", users);
router.use("/lessons", lessons);
router.use("/assignments", assignments);
router.use("/settings", settings);
router.use("/quizzes", quizzes);
router.use("/messages", messages);
router.use("/activity", activity);
router.use("/uploads", uploads);

router.use("/website", website);

export default router;