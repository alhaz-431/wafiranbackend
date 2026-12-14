import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth";
import * as controller from "./admin.controller";

const router = Router();

router.get("/settings", controller.getAllSiteSettings);
router.get("/banners", controller.listBanners);
router.get("/marquee", controller.listMarquee);
router.post("/visits", controller.trackVisit);
router.post("/ai-chat", controller.aiChat);

router.get("/summary", authenticate, authorize("ADMIN"), controller.getDashboardSummary);
router.post("/investments", authenticate, authorize("ADMIN"), controller.addInvestment);
router.post("/expenses", authenticate, authorize("ADMIN"), controller.addExpense);

router.get("/users", authenticate, authorize("ADMIN"), controller.listUsers);
router.patch("/users/:id/status", authenticate, authorize("ADMIN"), controller.updateUserStatus);
router.delete("/users/:id", authenticate, authorize("ADMIN"), controller.deleteUser);

router.put("/settings", authenticate, authorize("ADMIN"), controller.upsertSiteSetting);
router.post("/banners", authenticate, authorize("ADMIN"), controller.createBanner);
router.post("/marquee", authenticate, authorize("ADMIN"), controller.createMarquee);

export default router;