import { Router } from "express";
import { requireRole } from "../../auth/middleware.js";
import * as controller from "./creators.controller.js";
const router = Router();
const brand = requireRole("company"),
  creator = requireRole("ugc_creator");
router.get("/creators", controller.listCreators);
export default router;
