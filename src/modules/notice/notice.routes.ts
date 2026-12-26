import { Router } from "express";
import {
  createNotice,
  deleteNotice,
  getNotices,
  updateNotice,
} from "./notice.contraller";

const router = Router();

router.get("/", getNotices);
router.post("/", createNotice);
router.patch("/:id", updateNotice);
router.delete("/:id", deleteNotice);

export const NoticeRoutes = router;
export default router;