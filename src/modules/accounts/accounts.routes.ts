import { Router } from "express";
import { AccountsController } from "./accounts.controller";

const router = Router();
const controller = new AccountsController();

router.get("/summary", controller.summary.bind(controller));
router.post("/expenses", controller.createExpense.bind(controller));
router.delete("/expenses/:id", controller.deleteExpense.bind(controller));
router.patch("/orders/:id/collect", controller.collectOrder.bind(controller));

router.get("/cycles", controller.listCycles.bind(controller));
router.post("/cycles/close", controller.closeCycle.bind(controller));
router.delete("/cycles/:id", controller.deleteCycle.bind(controller));

export default router;