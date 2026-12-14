import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import * as c from "./adminplus.controller";
import {
  bannerUpdateSchema,
  expenseUpdateSchema,
  investmentUpdateSchema,
  marqueeUpdateSchema,
  userStatusSchema,
} from "./adminplus.validation";

const admin = [authenticate, authorize("ADMIN")];
const router = Router();

router.patch("/banners/:id", ...admin, validate(bannerUpdateSchema), c.updateBanner);
router.delete("/banners/:id", ...admin, c.deleteBanner);

router.patch("/marquee/:id", ...admin, validate(marqueeUpdateSchema), c.updateMarquee);
router.delete("/marquee/:id", ...admin, c.deleteMarquee);

router.get("/expenses/daily", ...admin, c.dailyExpenses);
router.get("/expenses", ...admin, c.listExpenses);
router.patch("/expenses/:id", ...admin, validate(expenseUpdateSchema), c.updateExpense);
router.delete("/expenses/:id", ...admin, c.deleteExpense);

router.get("/investments", ...admin, c.listInvestments);
router.patch("/investments/:id", ...admin, validate(investmentUpdateSchema), c.updateInvestment);
router.delete("/investments/:id", ...admin, c.deleteInvestment);

router.get("/users", ...admin, c.listUsers);
router.get("/users/:id", ...admin, c.getUser);
router.patch("/users/:id/status", ...admin, validate(userStatusSchema), c.setUserStatus);
router.delete("/users/:id", ...admin, c.deleteUser);

router.get("/analytics", ...admin, c.analytics);
router.get("/insights", ...admin, c.insights);

export default router;
