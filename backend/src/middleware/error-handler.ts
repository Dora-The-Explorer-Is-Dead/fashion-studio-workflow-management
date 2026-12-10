import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { describeDatabaseError } from "./database-errors.js";

export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ZodError) {
    res.status(400).json({
      success: false,
      message: "Validation failed.",
      errors: error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
    return;
  }

  // Business rules live in PostgreSQL: pass on what the database said.
  const databaseError = describeDatabaseError(error);

  if (databaseError) {
    res.status(databaseError.statusCode).json({
      success: false,
      message: databaseError.message,
      source: "database",
    });
    return;
  }

  const statusCode = error instanceof AppError ? error.statusCode : 500;

  const message =
    error instanceof AppError ? error.message : "Internal server error";

  if (statusCode >= 500) {
    console.error(error);
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
};
