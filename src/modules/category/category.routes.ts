import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import * as controller from "./category.controller";
import { categorySchema } from "./category.validation";

const router = Router();

router.get("/", controller.list);
router.post("/", authenticate, authorize("ADMIN"), validate(categorySchema), controller.create);
router.patch("/:id", authenticate, authorize("ADMIN"), validate(categorySchema), controller.update);
router.delete("/:id", authenticate, authorize("ADMIN"), controller.remove);

export default router;
