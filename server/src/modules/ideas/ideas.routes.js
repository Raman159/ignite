import { Router } from "express";
import { requireRole } from "../../auth/middleware.js";
import * as controller from "./ideas.controller.js";
const router = Router();
const brand = requireRole("company"),
  creator = requireRole("ugc_creator");
router.get("/ideas", controller.listIdeas);
router.post("/ideas", creator, controller.createIdea);
export default router;
