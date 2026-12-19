import { Router } from "express";
import {
  listOffers,
  createOffer,
  updateOffer,
  deleteOffer,
} from "./offers.controller";

const router = Router();

router.get("/", listOffers);
router.post("/", createOffer);
router.patch("/:id", updateOffer);
router.delete("/:id", deleteOffer);

export default router;