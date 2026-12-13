import { Router } from "express";
import { requireRole } from "../../auth/middleware.js";
import * as controller from "./conversations.controller.js";
const router = Router();
const brand = requireRole("company"),
  creator = requireRole("ugc_creator");
router.get("/conversations", controller.listConversations);
router.post("/conversations", brand, controller.createConversation);
router.get("/conversations/:id/messages", controller.listMessages);
router.post("/conversations/:id/messages", controller.sendMessage);
router.post("/conversations/:id/read", controller.markMessagesRead);
export default router;
