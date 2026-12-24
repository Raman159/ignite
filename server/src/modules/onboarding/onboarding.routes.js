import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { requireAdmin } from "../../auth/middleware.js";
import * as c from "./onboarding.controller.js";

// ── Public router (mounted before requireAuth in app.js) ──────────────────────
const publicLimiter = rateLimit({ windowMs: 60000, limit: 20, message: { error: "Too many requests." } });
const submitLimiter = rateLimit({ windowMs: 60000, limit: 5, message: { error: "Too many submission attempts." } });

export const publicRouter = Router();
publicRouter.get("/public/form/register/:token", publicLimiter, c.getRegistrationForm);
publicRouter.get("/public/form/edit/:token", publicLimiter, c.getEditForm);
publicRouter.post("/public/form/register/:token", submitLimiter, c.submitRegistration);
publicRouter.post("/public/form/edit/:token", submitLimiter, c.submitEdit);

// ── Admin router (mounted inside authenticated api router in shared/index.js) ──
export const adminRouter = Router();
adminRouter.post("/admin/influencers/form-link", requireAdmin, c.createRegistrationLink);
adminRouter.post("/admin/influencers/:id/edit-link", requireAdmin, c.createEditLink);
adminRouter.get("/admin/library", requireAdmin, c.listLibrary);
adminRouter.get("/admin/library/:id", requireAdmin, c.getLibraryProfile);
adminRouter.patch("/admin/library/:id/review-status", requireAdmin, c.updateReviewStatus);

// Default export keeps backward compat (used nowhere now but safe to keep)
export default publicRouter;
