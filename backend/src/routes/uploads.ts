import { Router } from "express";
import multer from "multer";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { requireRole } from "../middleware/auth";
import { AppError } from "../utils/appError";
import { sendSuccess } from "../utils/apiResponse";
import { UPLOAD_DIR } from "../utils/files";

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024, files: 1 } });

// The file type is decided from the file's first bytes, not from its name.
function detect(b: Buffer): { ext: string; kind: "image" | "pdf" } | null {
  if (b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", kind: "image" };
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return { ext: "png", kind: "image" };
  if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") return { ext: "webp", kind: "image" };
  if (b.toString("ascii", 0, 4) === "%PDF") return { ext: "pdf", kind: "pdf" };
  return null;
}

// Send as multipart form data with one field called "file".
router.post("/", requireRole(), upload.single("file"), async (req, res) => {
  const file = req.file;
  if (!file) throw new AppError("Choose a file to upload.");
  const type = detect(file.buffer);
  if (!type) throw new AppError("Only photos (JPG, PNG, WebP) and PDF files are allowed.");

  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const id = crypto.randomBytes(16).toString("hex");
  await fs.writeFile(path.join(UPLOAD_DIR, `${id}.${type.ext}`), file.buffer);

  const name = Buffer.from(file.originalname, "latin1").toString("utf8").replace(/[\\/\r\n]/g, "_").slice(0, 200);
  sendSuccess(res, { name, kind: type.kind, url: `/uploads/${id}.${type.ext}`, size: file.size }, "Uploaded", 201);
});

export default router;