import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { requireAuth, approved, requireRole } from "../../auth/middleware.js";
import * as controller from "./controller.js";
const limit = rateLimit({
  windowMs: 60000,
  limit: 20,
  message: {
    error: "Too many social requests.",
  },
});
export const social = Router();
social.use(requireAuth, approved, requireRole("ugc_creator"));
social.get("/", controller.listAccounts);
social.get("/links", controller.getCreatorLinks);
social.put("/links", limit, controller.saveCreatorLinks);
social.post("/:provider/connect", limit, controller.connect);
social.post("/:provider/refresh", limit, controller.refresh);
social.post("/:provider/disconnect", limit, controller.disconnectAccount);
social.get("/:provider/history", controller.history);
export const callbacks = Router();
callbacks.get("/:provider/callback", limit, controller.callback);
