import type { NextFunction, Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { AppError } from "../utils/appError";
import { env } from "../config/env";

export function notFound(_req: Request, res: Response) {
  res.status(404).json({ success: false, message: "Route not found." });
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ success: false, message: err.message });
  }

  const type = (err as { type?: string } | null)?.type;
  if (type === "entity.parse.failed") {
    return res.status(400).json({ success: false, message: "The request body is not valid JSON." });
  }
  if (type === "entity.too.large") {
    return res.status(413).json({ success: false, message: "The request is too large." });
  }

  if ((err as { name?: string } | null)?.name === "MulterError") {
    const tooBig = (err as { code?: string }).code === "LIMIT_FILE_SIZE";
    return res.status(400).json({ success: false, message: tooBig ? "The file is too large (max 10 MB)." : "The upload failed." });
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      return res.status(409).json({ success: false, message: "That value is already in use. Please try again." });
    }
    if (err.code === "P2025") {
      return res.status(404).json({ success: false, message: "Record not found." });
    }
    if (err.code === "P2003") {
      return res.status(400).json({ success: false, message: "A related record was not found." });
    }
  }

  if (err instanceof ZodError) {
    return res.status(400).json({
      success: false,
      message: err.issues[0]?.message ?? "Invalid data.",
    });
  }

  if (env.NODE_ENV !== "production") console.error(err);
  else console.error("Server error:", err instanceof Error ? err.message : "unknown");

  return res.status(500).json({
    success: false,
    message: "Something went wrong. Please try again.",
  });
}