import { NextFunction, Request, Response } from "express";
import { prisma } from "../lib/prisma";
import { verifyToken } from "../lib/jwt";
import { AppError } from "../utils/AppError";
import { catchAsync } from "../utils/catchAsync";

// লগইন করা থাকতে হবে
export const authenticate = catchAsync(async (req: Request, _res: Response, next: NextFunction) => {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    throw new AppError(401, "লগইন করুন (token পাওয়া যায়নি)");
  }

  let decoded;
  try {
    decoded = verifyToken(header.split(" ")[1]);
  } catch {
    throw new AppError(401, "Token invalid বা মেয়াদ শেষ");
  }

  const user = await prisma.user.findUnique({
    where: { id: decoded.id },
    select: { id: true, role: true, status: true },
  });

  if (!user) throw new AppError(401, "ইউজার পাওয়া যায়নি");
  if (user.status === "BANNED") throw new AppError(403, "আপনার একাউন্ট ব্যান করা হয়েছে");

  req.user = { id: user.id, role: user.role };
  next();
});

// শুধু নির্দিষ্ট role এর জন্য
export const authorize =
  (...roles: Array<"CUSTOMER" | "ADMIN">) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new AppError(403, "এই কাজের অনুমতি আপনার নেই"));
    }
    next();
  };
