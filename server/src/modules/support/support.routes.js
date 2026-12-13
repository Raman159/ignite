import { Router } from "express";
import { requireRole, requireAdmin } from "../../auth/middleware.js";
import * as controller from "./support.controller.js";
const router = Router();
const brand = requireRole("company"),
  creator = requireRole("ugc_creator");
router.get("/support", controller.listSupport);
router.post("/support", controller.createSupport);
router.patch("/support/:id", requireAdmin, controller.updateSupport);
export default router;
