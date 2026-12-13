import { Router } from "express";
import { requireRole } from "../../auth/middleware.js";
import * as controller from "./dashboard.controller.js";
const router = Router();
const brand = requireRole("company"),
  creator = requireRole("ugc_creator");
router.get("/dashboard", controller.dashboardStats);
export default router;
