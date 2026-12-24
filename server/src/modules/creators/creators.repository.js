import { rows, one } from "../../config/database.js";
const linkColumns = {
  facebook: "facebook_url",
  instagram: "instagram_url",
  tiktok: "tiktok_url",
  youtube: "youtube_url",
};
const followerColumns = {
  facebook: "facebook_followers",
  instagram: "instagram_followers",
  tiktok: "tiktok_followers",
  youtube: "youtube_followers",
};
export async function searchCreators({ q, industry, platform, sort, p }) {
  const where =
    "u.role='ugc_creator' AND u.active=1 AND u.approved_at IS NOT NULL AND u.email_verified_at IS NOT NULL AND (u.name LIKE ? OR COALESCE(u.bio,'') LIKE ? OR COALESCE(u.district,'') LIKE ?)" +
    (industry
      ? " AND EXISTS(SELECT 1 FROM user_industries ui WHERE ui.user_id=u.id AND ui.industry_id=?)"
      : "") +
    (platform
      ? ` AND (EXISTS(SELECT 1 FROM social_accounts sa WHERE sa.user_id=u.id AND sa.provider=? AND sa.status='connected') OR EXISTS(SELECT 1 FROM creator_social_links csl WHERE csl.user_id=u.id AND csl.${linkColumns[platform]} IS NOT NULL))`
      : "");
  const args = [
    `%${q}%`,
    `%${q}%`,
    `%${q}%`,
    ...(industry ? [industry] : []),
    ...(platform ? [platform] : []),
  ];
  const oauthScore = `(SELECT SUM(CASE WHEN x.n REGEXP '^[0-9]+$' THEN CAST(x.n AS UNSIGNED) ELSE NULL END) FROM (SELECT user_id,provider,status,CASE provider WHEN 'youtube' THEN JSON_UNQUOTE(JSON_EXTRACT(metrics,'$.subscriber_count')) WHEN 'tiktok' THEN JSON_UNQUOTE(JSON_EXTRACT(metrics,'$.follower_count')) ELSE JSON_UNQUOTE(JSON_EXTRACT(metrics,'$.followers_count')) END n FROM social_accounts) x WHERE x.user_id=u.id AND x.status='connected'${platform ? " AND x.provider=?" : ""})`;
  const linkProviders = platform ? [platform] : Object.keys(followerColumns);
  const linkTotals = linkProviders
    .map(
      (provider) =>
        `CASE WHEN NOT EXISTS(SELECT 1 FROM social_accounts sa WHERE sa.user_id=u.id AND sa.provider='${provider}' AND sa.status='connected') THEN COALESCE(csl.${followerColumns[provider]},0) ELSE 0 END`,
    )
    .join(" + ");
  const linkedScore = `(SELECT ${linkTotals} FROM creator_social_links csl WHERE csl.user_id=u.id${platform ? ` AND csl.${linkColumns[platform]} IS NOT NULL` : ""})`;
  const score = `COALESCE(${oauthScore},0)+COALESCE(${linkedScore},0)`;
  const data = await rows(
    `SELECT u.id,u.name,u.bio,u.province,u.district,(SELECT GROUP_CONCAT(i.name ORDER BY i.name SEPARATOR ', ') FROM industries i JOIN user_industries ui ON ui.industry_id=i.id WHERE ui.user_id=u.id) industries,${score} audience_sum FROM users u WHERE ${where} ORDER BY ${sort === "followers" ? "audience_sum DESC," : ""}u.name,u.id LIMIT 15 OFFSET ?`,
    [...(platform ? [platform] : []), ...args, (p - 1) * 15],
  );
  const total = await one(
    `SELECT COUNT(*) total FROM users u WHERE ${where}`,
    args,
  );
  return { data, total };
}
export const findSocialAccounts = (ids) =>
  rows(
    `SELECT user_id,provider,metrics,synced_at FROM social_accounts WHERE status='connected' AND user_id IN (${ids.map(() => "?").join(",")})`,
    ids,
  );
export const findCreatorSocialLinks = (ids) =>
  rows(
    `SELECT user_id,facebook_url,instagram_url,tiktok_url,youtube_url,facebook_followers,instagram_followers,tiktok_followers,youtube_followers FROM creator_social_links WHERE user_id IN (${ids.map(() => "?").join(",")})`,
    ids,
  );
