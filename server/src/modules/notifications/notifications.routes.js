import { Router } from "express";
import { requireRole } from "../../auth/middleware.js";
import * as controller from "./notifications.controller.js";
const router = Router();
const brand = requireRole("company"),
  creator = requireRole("ugc_creator");
router.get("/notifications", controller.listNotifications);
router.get("/notifications/unread-count", controller.unreadNotifications);
router.post("/notifications/read", controller.markNotificationsRead);
export default router;
