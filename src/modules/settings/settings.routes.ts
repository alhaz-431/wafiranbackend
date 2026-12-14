import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth";
import {
  getStoreSettings,
  updateStoreSettings,
} from "./settings.controller";

const router = Router();

// Public: কাস্টমার ও হোমপেজ এখান থেকে লোগো, ব্যানার, মার্কি ও ফুটার পড়বে
router.get("/", getStoreSettings);

// Protected ADMIN-only: শুধু লগইনকৃত ADMIN স্টোর সেটিংস আপডেট করতে পারবে
router.patch("/", authenticate, authorize("ADMIN"), updateStoreSettings);

export default router;