import { Router } from "express";
import { requireRole } from "../../auth/middleware.js";
import * as controller from "./quotes.controller.js";
const router = Router();
const brand = requireRole("company"),
  creator = requireRole("ugc_creator");
router.get("/quotes", controller.listQuotes);
router.post("/quotes", brand, controller.createQuote);
router.patch("/quotes/:id", creator, controller.answerQuote);
export default router;
