import { Router } from "express";
import { requireRole } from "../../auth/middleware.js";
import * as controller from "./campaigns.controller.js";
const router = Router();
const brand = requireRole("company"),
  creator = requireRole("ugc_creator");
router.get("/campaigns", controller.listCampaigns);
router.post("/campaigns", brand, controller.createCampaign);
router.patch("/campaigns/:id", brand, controller.updateCampaign);
router.post("/campaigns/:id/apply", creator, controller.applyToCampaign);
router.get("/campaigns/:id/applications", controller.listApplications);
router.patch("/applications/:id", brand, controller.answerApplication);
export default router;
