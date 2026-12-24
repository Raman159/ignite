import { config } from "../config/env.js";
import corsMiddleware from "cors";

const methods = ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"];
const allowedHeaders = ["Content-Type", "Authorization", "X-Ignite-Request"];

const handleCors = corsMiddleware({
  origin: config.corsOrigins,
  credentials: true,
  methods,
  allowedHeaders,
  optionsSuccessStatus: 204,
});

export function cors(req, res, next) {
  const origin = req.get("origin");
  if (origin && !config.corsOrigins.includes(origin)) {
    res.vary("Origin");
    console.warn("[security] Request blocked", {
      method: req.method,
      path: (req.path || "/").replace(/(\/public\/form\/(?:register|edit)\/)[^/]+/g, "$1[redacted]"),
      origin,
      reason: "origin_not_allowed",
    });
    return res.status(403).json({ error: "Origin not allowed." });
  }

  return handleCors(req, res, next);
}
