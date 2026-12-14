import { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { AppError } from "../utils/AppError";
import { env } from "../config/env";

export const notFound = (req: Request, _res: Response, next: NextFunction) => {
  next(new AppError(404, `Route পাওয়া যায়নি: ${req.method} ${req.originalUrl}`));
};

// Prisma এর known error চেনার জন্য class এর বদলে code দেখা হচ্ছে
const getPrismaCode = (err: unknown): string | undefined => {
  if (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    typeof (err as { code: unknown }).code === "string" &&
    "clientVersion" in err
  ) {
    return (err as { code: string }).code;
  }
  return undefined;
};

export const errorHandler = (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  let statusCode = 500;
  let message = "Internal server error";
  let errors: unknown;

  const prismaCode = getPrismaCode(err);

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    message = "Validation error";
    errors = err.issues.map((i) => ({ field: i.path.join("."), message: i.message }));
  } else if (prismaCode === "P2002") {
    statusCode = 409;
    message = "এই তথ্য আগে থেকেই আছে (duplicate)";
  } else if (prismaCode === "P2025") {
    statusCode = 404;
    message = "রেকর্ড পাওয়া যায়নি";
  }

  if (statusCode === 500) console.error(err);

  res.status(statusCode).json({
    success: false,
    message,
    errors,
    stack: env.NODE_ENV === "development" && err instanceof Error ? err.stack : undefined,
  });
};