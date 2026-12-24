import { rows, one } from "../../config/database.js";
export const controllerQuery1 = (args = [], db) =>
  rows(
    "SELECT id,provider,metrics,status,synced_at FROM social_accounts WHERE user_id=?",
    args,
    db,
  );
export const creatorLinksQuery1 = (args = [], db) =>
  one(
    "SELECT facebook_url,instagram_url,tiktok_url,youtube_url,facebook_followers,instagram_followers,tiktok_followers,youtube_followers FROM creator_social_links WHERE user_id=?",
    args,
    db,
  );
export const creatorLinksQuery2 = (args = [], db) =>
  rows(
    "INSERT INTO creator_social_links(user_id,facebook_url,instagram_url,tiktok_url,youtube_url) VALUES(?,?,?,?,?) ON DUPLICATE KEY UPDATE facebook_followers=IF(facebook_url <=> VALUES(facebook_url),facebook_followers,NULL),instagram_followers=IF(instagram_url <=> VALUES(instagram_url),instagram_followers,NULL),tiktok_followers=IF(tiktok_url <=> VALUES(tiktok_url),tiktok_followers,NULL),youtube_followers=IF(youtube_url <=> VALUES(youtube_url),youtube_followers,NULL),facebook_url=VALUES(facebook_url),instagram_url=VALUES(instagram_url),tiktok_url=VALUES(tiktok_url),youtube_url=VALUES(youtube_url)",
    args,
    db,
  );
const followerColumns = {
  facebook: "facebook_followers",
  instagram: "instagram_followers",
  tiktok: "tiktok_followers",
  youtube: "youtube_followers",
};
const profileUrlColumns = {
  facebook: "facebook_url",
  instagram: "instagram_url",
  tiktok: "tiktok_url",
  youtube: "youtube_url",
};
export const creatorLinkFollowersQuery1 = (provider, args = [], db) =>
  rows(
    `UPDATE creator_social_links SET ${followerColumns[provider]}=COALESCE(?,${followerColumns[provider]}) WHERE user_id=? AND ${profileUrlColumns[provider]}=?`,
    args,
    db,
  );
export const controllerQuery2 = (args = [], db) =>
  rows(
    "INSERT INTO oauth_states(state_hash,user_id,session_id,provider,verifier,expires_at) VALUES(?,?,?,?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 10 MINUTE))",
    args,
    db,
  );
export const controllerQuery3 = (args = [], db) =>
  rows(
    "SELECT h.metrics,h.captured_at FROM social_metrics_history h JOIN social_accounts a ON a.id=h.account_id WHERE a.user_id=? AND a.provider=? ORDER BY h.id DESC LIMIT 100",
    args,
    db,
  );
export const controllerQuery4 = (args = [], db) =>
  one(
    "SELECT * FROM oauth_states WHERE state_hash=? AND provider=? AND user_id=? AND session_id=? AND expires_at>UTC_TIMESTAMP() FOR UPDATE",
    args,
    db,
  );
export const controllerQuery5 = (args = [], db) =>
  rows("DELETE FROM oauth_states WHERE state_hash=?", args, db);
export const serviceQuery1 = (args = [], db) =>
  one("SELECT GET_LOCK(?, 1) acquired", args, db);
export const serviceQuery2 = (args = [], db) =>
  rows("SELECT RELEASE_LOCK(?)", args, db);
export const serviceQuery3 = (args = [], db) =>
  rows(
    "INSERT INTO social_metrics_history(account_id,metrics) VALUES(?,?)",
    args,
    db,
  );
export const serviceQuery4 = (args = [], db) =>
  rows(
    "INSERT INTO social_sync_logs(account_id,outcome) VALUES(?,'success')",
    args,
    db,
  );
export const serviceQuery5 = (args = [], db) =>
  one("SELECT * FROM social_accounts WHERE user_id=? AND provider=?", args, db);
export const serviceQuery6 = (args = [], db) =>
  rows("DELETE FROM social_metrics_history WHERE account_id=?", args, db);
export const serviceQuery7 = (args = [], db) =>
  rows("DELETE FROM social_sync_logs WHERE account_id=?", args, db);
export const serviceQuery8 = (args = [], db) =>
  rows(
    "UPDATE social_accounts SET open_id=?,access_token=?,refresh_token=?,expires_at=?,metrics=?,status='connected',synced_at=UTC_TIMESTAMP(),attempted_at=UTC_TIMESTAMP() WHERE id=?",
    args,
    db,
  );
export const serviceQuery9 = (args = [], db) =>
  rows(
    "INSERT INTO social_accounts(user_id,provider,open_id,access_token,refresh_token,expires_at,metrics,synced_at,attempted_at) VALUES(?,?,?,?,?,?,?,UTC_TIMESTAMP(),UTC_TIMESTAMP())",
    args,
    db,
  );
export const serviceQuery10 = (args = [], db) =>
  one("SELECT * FROM social_accounts WHERE user_id=? AND provider=?", args, db);
export const serviceQuery11 = (args = [], db) =>
  rows(
    "UPDATE social_accounts SET attempted_at=UTC_TIMESTAMP() WHERE id=?",
    args,
    db,
  );
export const serviceQuery12 = (args = [], db) =>
  rows(
    "UPDATE social_accounts SET access_token=?,refresh_token=?,expires_at=? WHERE id=?",
    args,
    db,
  );
export const serviceQuery13 = (args = [], db) =>
  rows(
    "UPDATE social_accounts SET metrics=?,status='connected',synced_at=UTC_TIMESTAMP() WHERE id=?",
    args,
    db,
  );
export const serviceQuery14 = (args = [], db) =>
  one("SELECT * FROM social_accounts WHERE id=?", args, db);
export const serviceQuery15 = (args = [], db) =>
  rows("UPDATE social_accounts SET status=? WHERE id=?", args, db);
export const serviceQuery16 = (args = [], db) =>
  rows(
    "INSERT INTO social_sync_logs(account_id,outcome) VALUES(?,?)",
    args,
    db,
  );
export const serviceQuery17 = (args = [], db) =>
  rows("DELETE FROM oauth_states WHERE user_id=? AND provider=?", args, db);
export const serviceQuery18 = (args = [], db) =>
  one("SELECT * FROM social_accounts WHERE user_id=? AND provider=?", args, db);
export const serviceQuery19 = (args = [], db) =>
  rows("DELETE FROM social_accounts WHERE id=?", args, db);
