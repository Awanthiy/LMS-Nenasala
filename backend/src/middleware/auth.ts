import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import type { Role } from "@prisma/client";
import { env } from "../config/env";
import { prisma } from "../config/prisma";
import { AppError } from "../utils/appError";

// Allows the request only for a logged-in, active user with one of these roles.
export function requireRole(...roles: Role[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const token = req.headers.authorization?.replace(/^Bearer /, "");
    if (!token) throw new AppError("Please log in.", 401);

    let id: number;
    try {
      id = Number((jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] }) as jwt.JwtPayload).sub);
    } catch {
      throw new AppError("Your session has expired. Please log in again.", 401);
    }

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user || user.status !== "ACTIVE") throw new AppError("Please log in.", 401);
    if (roles.length && !roles.includes(user.role)) throw new AppError("You are not allowed to do this.", 403);

    res.locals.user = { id: user.id, name: user.name, username: user.username, role: user.role };
    next();
  };
}
