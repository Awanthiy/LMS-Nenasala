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

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      return res.status(409).json({ success: false, message: "That value is already in use. Please try again." });
    }
    if (err.code === "P2025") {
      return res.status(404).json({ success: false, message: "Record not found." });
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

