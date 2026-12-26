import type { NextFunction, Request, Response } from "express";
import { ApiError } from "../utils/apiError.js";

function normalizeErrors(errors: unknown[]): string[] {
  return errors.map((item) => {
    if (typeof item === "string") return item;
    if (
      item &&
      typeof item === "object" &&
      "message" in item &&
      typeof item.message === "string"
    ) {
      return item.message;
    }
    return "Invalid input";
  });
}

export const errorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  if (err instanceof ApiError) {
    res.status(err.statusCode).json({
      success: false,
      statusCode: err.statusCode,
      message: err.message,
      errors: normalizeErrors(err.errors),
      data: null,
    });
    return;
  }

  const statusCode = 500;
  const message =
    err instanceof Error ? err.message : "Internal server error";

  res.status(statusCode).json({
    success: false,
    statusCode,
    message,
    errors: [],
    data: null,
  });
};
