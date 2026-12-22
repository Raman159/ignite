import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { requireRole, requireAdmin } from "../../auth/middleware.js";
import * as c from "./influencers.controller.js";
const r = Router();
const limiter = rateLimit({
  windowMs: 60000,
  limit: 15,
  message: { error: "Too many provider lookups." },
});
r.get("/influencers", requireRole("super_admin", "admin", "company"), c.list);
r.get(
  "/influencers/:id/work",
  requireRole("super_admin", "admin", "company"),
  limiter,
  c.work,
);
r.get(
  "/influencers/:id/videos",
  requireRole("super_admin", "admin", "company"),
  limiter,
  c.videos,
);
r.post(
  "/influencers/:id/videos/refresh",
  requireRole("super_admin", "admin", "company"),
  limiter,
  c.refreshVideos,
);
r.post("/admin/influencers", requireAdmin, c.create);
r.patch("/admin/influencers/:id", requireAdmin, c.edit);
r.delete("/admin/influencers/:id", requireAdmin, c.removeProfile);
r.post("/admin/influencers/:id/accounts", requireAdmin, c.manual);
r.post("/admin/influencers/import", requireAdmin, limiter, c.lookup);
r.post("/admin/influencers/apify-import", requireAdmin, limiter, c.apifyImport);
r.post("/admin/influencers/refresh", requireAdmin, limiter, c.refreshAll);
r.post("/admin/influencers/:id/refresh", requireAdmin, limiter, c.refreshProfile);
r.patch("/admin/influencers/:id/auto-refresh", requireAdmin, c.autoRefreshProfile);
r.post("/admin/influencers/:id/accounts/:accountId/refresh", requireAdmin, limiter, c.refresh);
r.patch("/admin/influencers/:id/accounts/:accountId/auto-refresh", requireAdmin, c.autoRefresh);
r.delete("/admin/influencers/:id/accounts/:accountId", requireAdmin, c.remove);
export default r;
