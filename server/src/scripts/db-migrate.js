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
    "006_influencer_profile_details.sql",
    "007_influencer_videos.sql",
    "008_influencer_profile_image_provider.sql",
    "009_influencer_account_display_name.sql",
    "010_creator_social_links.sql",
    "012_influencer_categories.sql",
    "013_user_gender.sql",
    "014_influencer_gender.sql",
    "015_creator_social_followers.sql",
    "018_influencer_scraping_source.sql",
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
