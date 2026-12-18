import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import * as controller from "./order.controller";
import {
  createOrderSchema,
  updateOrderSchema,
  updateStatusSchema,
} from "./order.validation";

const router = Router();

// Guest / Customer public checkout (no login required)
router.post("/", validate(createOrderSchema), controller.create);

// Authenticated Customer routes
router.get("/my", authenticate, controller.listMine);
router.get("/my/:id", authenticate, controller.getMine);
router.patch(
  "/my/:id",
  authenticate,
  validate(updateOrderSchema),
  controller.updateMine
);
router.patch("/my/:id/cancel", authenticate, controller.cancelMine);

// Admin routes
router.get("/admin/all", authenticate, authorize("ADMIN"), controller.adminList);
router.get("/admin/:id", authenticate, authorize("ADMIN"), controller.adminGet);
// Public Guest Order Tracking (no login required)
router.get("/track", controller.trackPublic);
router.patch(
  "/admin/:id/status",
  authenticate,
  authorize("ADMIN"),
  validate(updateStatusSchema),
  controller.adminUpdateStatus
);
router.delete(
  "/admin/:id",
  authenticate,
  authorize("ADMIN"),
  controller.adminDelete
);

export default router;