import type { NextFunction, Response } from "express";
import { ApiError } from "../utils/apiError.js";
import type { AuthenticatedRequest } from "./authenticate.js";
import { Role } from "../../generated/prisma/enums.js";

export const authorizeRoles = (...allowedRoles: Role[]) => {
  return (
    req: AuthenticatedRequest,
    _res: Response,
    next: NextFunction,
  ): void => {
    if (!req.user) {
      return next(new ApiError(401, "Authentication required"));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(new ApiError(403, "Forbidden: insufficient permissions"));
    }

    next();
  };
};
