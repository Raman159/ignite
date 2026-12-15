import mysql from "mysql2/promise";
import { readFile } from "node:fs/promises";
import { config } from "../config/env.js";
const c = await mysql.createConnection({
  ...config.db,
  multipleStatements: true,
});
try {
  for (const f of [
    "002_social.sql",
    "003_roles_directory.sql",
    "004_influencer_profile_image.sql",
    "004_apify_refresh.sql",
    "005_widen_image_url.sql",
  ]) {
    await c.query(
      await readFile(
        new URL("../../../database/migrations/" + f, import.meta.url),
        "utf8",
      ),
    );
    console.log("Applied " + f);
  }
} finally {
  await c.end();
}
