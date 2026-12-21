import path from "node:path";
import { z } from "zod";

export const UPLOAD_DIR = path.join(process.cwd(), "uploads");

// Only files saved by our own upload route can be attached to lessons, assignments and submissions.
export const uploadUrl = z.string().regex(/^\/uploads\/[a-f0-9]{32}\.(jpg|png|webp|pdf)$/, "Invalid file.");