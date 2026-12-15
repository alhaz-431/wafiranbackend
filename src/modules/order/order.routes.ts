import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import * as controller from "./order.controller";
import { createOrderSchema, updateOrderSchema, updateStatusSchema } from "./order.validation";

const router = Router();

router.use(authenticate);

// Customer
router.post("/", validate(createOrderSchema), controller.create);
router.get("/my", controller.listMine);
router.get("/my/:id", controller.getMine);
router.patch("/my/:id", validate(updateOrderSchema), controller.updateMine);
router.patch("/my/:id/cancel", controller.cancelMine);

// Admin
router.get("/admin/all", authorize("ADMIN"), controller.adminList);
router.get("/admin/:id", authorize("ADMIN"), controller.adminGet);
router.patch("/admin/:id/status", authorize("ADMIN"), validate(updateStatusSchema), controller.adminUpdateStatus);
router.delete("/admin/:id", authorize("ADMIN"), controller.adminDelete);
export default router;
