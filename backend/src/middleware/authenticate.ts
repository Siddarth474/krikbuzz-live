import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { ApiError } from "../utils/apiError.js";
import { Role } from "../../generated/prisma/enums.js";

export interface AuthPayload {
  userId: string;
  role: Role;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthPayload;
}

export const authenticate = (
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
): void => {
  const authHeader = req.headers.authorization;
  const bearerToken = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7)
    : undefined;
  const token = req.cookies?.accessToken || bearerToken;

  if (!token) {
    return next(new ApiError(401, "Authentication token missing"));
  }

  const secret = process.env.JWT_ACCESS_SECRET;
  if (!secret) {
    return next(new ApiError(500, "JWT access secret is not configured"));
  }

  try {
    const decoded = jwt.verify(token, secret) as AuthPayload;
    req.user = decoded;
    next();
  } catch {
    next(new ApiError(401, "Invalid or expired token"));
  }
};
