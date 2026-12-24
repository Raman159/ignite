import "./config/env.js";
import express from "express";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";
import { fileURLToPath } from "node:url";
import { config } from "./config/env.js";
import { pool } from "./config/database.js";
import { auth } from "./auth/routes.js";
import { social, callbacks } from "./modules/social/routes.js";
import { api } from "./shared/index.js";
import { publicRouter as onboardingPublic } from "./modules/onboarding/onboarding.routes.js";
import { requestSecurity } from "./middlewares/requestSecurity.js";
import { cors } from "./middlewares/cors.js";
import { errorHandler, wrap } from "./shared/http.js";
export function createApp() {
  const app = express();
  if (config.production) app.set("trust proxy", 1);
  app.disable("x-powered-by");
  app.use((req, res, next) => {
    if (req.method === "OPTIONS")
      console.info("[cors] OPTIONS reached Express:", req.path);
    next();
  });
  app.use(cors);
  app.use(
    helmet({
      contentSecurityPolicy: config.production
        ? {
            directives: {
              connectSrc: ["'self'", ...config.corsOrigins],
              scriptSrc: ["'self'"],
              imgSrc: [
                "'self'",
                "data:",
                "https://*.ytimg.com",
                "https://*.ggpht.com",
              ],
            },
          }
        : false,
    }),
  );
  app.use(
    express.json({
      limit: "64kb",
    }),
  );
  app.use(cookieParser());
  // Serve locally cached profile avatars — no auth required, filenames are hashed
  const avatarsPath = fileURLToPath(new URL("../public/avatars", import.meta.url));
  app.use("/avatars", express.static(avatarsPath, { maxAge: "7d", immutable: false }));
  app.use(
    "/api",
    rateLimit({
      windowMs: 60000,
      limit: 250,
      standardHeaders: true,
      legacyHeaders: false,
      message: {
        error: "Too many requests",
      },
    }),
  );
  app.use("/api", requestSecurity);
  app.get(
    "/api/health",
    wrap(async (req, res) => {
      await pool.query("SELECT 1");
      res.json({
        status: "ok",
      });
    }),
  );
  app.use("/auth", callbacks);
  app.use("/api/v1/auth", auth);
  app.use("/api/v1/social", social);
  app.use("/api/v1", onboardingPublic);
  app.use("/api/v1", api);
  app.use("/api", (req, res) =>
    res.status(404).json({
      error: "Endpoint not found.",
    }),
  );
  if (config.production) {
    const dist = fileURLToPath(new URL("../../client/dist/", import.meta.url));
    app.use(express.static(dist));
    app.get("*", (req, res) =>
      res.sendFile("index.html", {
        root: dist,
      }),
    );
  }
  app.use(errorHandler);
  return app;
}
