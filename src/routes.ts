import { Router } from "express";
import authRoutes from "./modules/auth/auth.routes";
import categoryRoutes from "./modules/category/category.routes";
import orderRoutes from "./modules/order/order.routes";
import productRoutes from "./modules/product/product.routes";
import adminRoutes from "./modules/admin/admin.routes";
import adminPlusRoutes from "./modules/adminplus/adminplus.routes";
import settingsRoutes from "./modules/settings/settings.routes";
import accountsRoutes from "./modules/accounts/accounts.routes";

const router = Router();

router.get("/health", (_req, res) => {
  res.json({ success: true, message: "WAFIRAN API is running 🚀" });
});

router.use("/auth", authRoutes);
router.use("/categories", categoryRoutes);
router.use("/products", productRoutes);
router.use("/orders", orderRoutes);
router.use("/admin", adminPlusRoutes);
router.use("/admin", adminRoutes);
router.use("/settings", settingsRoutes);
router.use("/accounts", accountsRoutes);

export default router;