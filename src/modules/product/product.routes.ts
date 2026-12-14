import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import * as controller from "./product.controller";
import {
  bulkCreateSchema,
  bulkUpdateSchema,
  createProductSchema,
  updateProductSchema,
} from "./product.validation";

const router = Router();
const admin = [authenticate, authorize("ADMIN")];

// public
router.get("/", controller.list);

// admin (এগুলো /:idOrSlug এর আগে থাকতে হবে)
router.get("/admin/all", ...admin, controller.adminList);
router.post("/bulk-create", ...admin, validate(bulkCreateSchema), controller.bulkCreate);
router.patch("/bulk-update", ...admin, validate(bulkUpdateSchema), controller.bulkUpdate);
router.post("/", ...admin, validate(createProductSchema), controller.create);
router.patch("/:id", ...admin, validate(updateProductSchema), controller.update);
router.delete("/:id", ...admin, controller.remove);

// public (সবার শেষে)
router.get("/:idOrSlug", controller.getOne);

export default router;
