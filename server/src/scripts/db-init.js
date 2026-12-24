import mysql from "mysql2/promise";
import { readFile } from "node:fs/promises";
import { config } from "../config/env.js";
const c = await mysql.createConnection({
  ...config.db,
  multipleStatements: true,
});
try {
  for (const f of [
    "schema.sql",
    "seed.sql",
    "migrations/002_social.sql",
    "migrations/003_roles_directory.sql",
    "migrations/004_influencer_profile_image.sql",
    "migrations/004_apify_refresh.sql",
    "migrations/005_widen_image_url.sql",
    "migrations/006_influencer_profile_details.sql",
    "migrations/007_influencer_videos.sql",
    "migrations/008_influencer_profile_image_provider.sql",
    "migrations/009_influencer_account_display_name.sql",
    "migrations/010_creator_social_links.sql",
    "migrations/012_influencer_categories.sql",
    "migrations/015_creator_social_followers.sql",
  ]) {
    await c.query(
      await readFile(
        new URL("../../../database/" + f, import.meta.url),
        "utf8",
      ),
    );
    console.log("Applied " + f);
  }
} finally {
  await c.end();
}
