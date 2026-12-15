import "./config/env.js";
import { createServer } from "node:http";
import { config, checkConfig } from "./config/env.js";
import { pool, rows } from "./config/database.js";
import { validateSocial } from "./modules/social/settings.js";
import { startSocialJobs } from "./jobs/social-sync.js";
import { startApifyRefreshJob } from "./jobs/apify-refresh.js";
import { attachRealtime } from "./socket/index.js";
import { createApp } from "./app.js";
checkConfig();
validateSocial();
await pool.query("SELECT 1");
const app = createApp(),
  server = createServer(app),
  io = attachRealtime(server);
app.set("io", io);
const stopSocial = startSocialJobs(io);
const stopApify = startApifyRefreshJob(io);
const cleanup = setInterval(
  () =>
    Promise.all([
      rows("DELETE FROM sessions WHERE expires_at<=UTC_TIMESTAMP()"),
      rows("DELETE FROM auth_tokens WHERE expires_at<=UTC_TIMESTAMP()"),
    ]).catch(() => console.error("Token cleanup failed")),
  3600000,
);
server.listen(config.port, process.env.HOST || "127.0.0.1", () =>
  console.log("Ignite API listening on " + config.port),
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.once(signal, () => {
    clearInterval(cleanup);
    stopSocial();
    stopApify();
    io.close(async () => {
      await pool.end();
      process.exit(0);
    });
  });
