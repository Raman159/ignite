import { Router } from "express";
import { requireRole, requireAdmin } from "../../auth/middleware.js";
import * as controller from "./admin.controller.js";
const router = Router();
const brand = requireRole("company"),
  creator = requireRole("ugc_creator");
router.get("/admin/users", requireAdmin, controller.listUsers);
router.patch("/admin/users/:id", requireAdmin, controller.updateUser);
router.delete("/admin/users/:id", requireAdmin, controller.deleteCreator);
export default router;
