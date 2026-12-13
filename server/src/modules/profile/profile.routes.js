import { Router } from "express";
import { requireRole } from "../../auth/middleware.js";
import * as controller from "./profile.controller.js";
const router = Router();
const brand = requireRole("company"),
  creator = requireRole("ugc_creator");
router.patch("/profile", controller.updateProfile);
router.get("/profile/industries", controller.profileIndustries);
export default router;
