import { Router } from "express";
import { requireAuth } from "../../auth/middleware.js";
import { lookupChannel } from "./youtube.controller.js";

const router = Router();
router.post("/youtube/lookup", requireAuth, lookupChannel);
export default router;
