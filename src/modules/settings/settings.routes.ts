import { NextFunction, Request, Response, Router } from "express";
import {
  getStoreSettings,
  updateStoreSettings,
} from "./settings.controller";
// আপনার প্রজেক্টের auth middleware থাকলে নিচের লাইনটি আনকমেন্ট করে ব্যবহার করুন:
// import { authenticate } from "../../middlewares/auth.middleware";

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const authReq = req as Request & { user?: { role?: string } };
  const role = String(authReq.user?.role || "").toUpperCase();

  if (!authReq.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  if (role !== "ADMIN") {
    return res.status(403).json({
      success: false,
      message: "Forbidden: Only ADMIN can update store settings",
    });
  }

  return next();
}

const router = Router();

// Public: কাস্টমার ও হোমপেজ এখান থেকে লোগো, ব্যানার ও ফুটার পড়বে
router.get("/", getStoreSettings);

// Protected ADMIN-only: শুধু অ্যাডমিন পরিবর্তন করতে পারবে
// router.patch("/", authenticate, requireAdmin, updateStoreSettings);
router.patch("/", requireAdmin, updateStoreSettings);

export default router;