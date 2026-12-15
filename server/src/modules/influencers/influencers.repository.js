import { rows, one } from "../../config/database.js";
export async function list({ q, platform, page }, admin) {
  const like = `%${q}%`;
  const where =
    `WHERE ${admin ? "1=1" : "i.active=1"} AND (i.name LIKE ? OR COALESCE(i.category,'') LIKE ? OR COALESCE(i.location,'') LIKE ? OR EXISTS(SELECT 1 FROM influencer_social_accounts a WHERE a.influencer_id=i.id AND a.handle LIKE ?))` +
    (platform
      ? " AND EXISTS(SELECT 1 FROM influencer_social_accounts a WHERE a.influencer_id=i.id AND a.provider=?)"
      : "");
  const args = [like, like, like, like, ...(platform ? [platform] : [])];
  const items = await rows(
    `SELECT i.id,i.name,i.bio,i.category,i.location,i.active,i.updated_at FROM influencers i ${where} ORDER BY i.name,i.id LIMIT 15 OFFSET ?`,
    [...args, (page - 1) * 15],
  );
  const total = await one(
    `SELECT COUNT(*) total FROM influencers i ${where}`,
    args,
  );
  if (items.length) {
    const ids = items.map((x) => x.id);
    const accounts = await rows(
      `SELECT id,influencer_id,provider,external_id,handle,profile_url,profile_image_url,followers,source,fetched_at FROM influencer_social_accounts WHERE influencer_id IN (${ids.map(() => "?").join(",")}) ORDER BY provider`,
      ids,
    );
    for (const item of items)
      item.accounts = accounts.filter(
        (a) => String(a.influencer_id) === String(item.id),
      );
  }
  return { items, total: Number(total.total), page };
}
export const insertProfile = (v, uid, db) =>
  rows(
    "INSERT INTO influencers(name,bio,category,location,created_by) VALUES(?,?,?,?,?)",
    [v.name, v.bio ?? null, v.category ?? null, v.location ?? null, uid],
    db,
  );
export const lockProfile = (id, db) =>
  one("SELECT id FROM influencers WHERE id=? FOR UPDATE", [id], db);
export const updateProfile = (id, v, db) => {
  const keys = Object.keys(v).filter((k) =>
    ["name", "bio", "category", "location", "active"].includes(k),
  );
  return rows(
    `UPDATE influencers SET ${keys.map((k) => k + "=?").join(",")} WHERE id=?`,
    [...keys.map((k) => v[k]), id],
    db,
  );
};
export const getAccount = (id, p, db) =>
  one(
    "SELECT * FROM influencer_social_accounts WHERE influencer_id=? AND provider=? FOR UPDATE",
    [id, p],
    db,
  );
export const getAccountById = (accountId, db) =>
  one(
    "SELECT * FROM influencer_social_accounts WHERE id=?",
    [accountId],
    db,
  );
export const setAutoRefresh = (accountId, enabled, db) =>
  rows(
    "UPDATE influencer_social_accounts SET auto_refresh_enabled=? WHERE id=?",
    [enabled ? 1 : 0, accountId],
    db,
  );
export const listDueForRefresh = () =>
  rows(
    `SELECT a.id, a.influencer_id, a.provider, a.handle, a.profile_url, a.external_id
     FROM influencer_social_accounts a
     JOIN influencers i ON i.id = a.influencer_id
     WHERE a.source = 'api'
       AND a.auto_refresh_enabled = 1
       AND i.active = 1
       AND a.provider IN ('facebook','instagram','tiktok')
       AND (a.fetched_at IS NULL OR a.fetched_at <= DATE_SUB(UTC_TIMESTAMP(), INTERVAL 24 HOUR))
     LIMIT 50`,
  );
export const insertAccount = (id, a, db) =>
  rows(
    "INSERT INTO influencer_social_accounts(influencer_id,provider,external_id,handle,profile_url,profile_image_url,followers,source,fetched_at) VALUES(?, ?, ?, ?, ?, ?, ?, ?, IF(?='api',UTC_TIMESTAMP(),NULL))",
    [
      id,
      a.provider,
      a.external_id ?? null,
      a.handle ?? null,
      a.profile_url ?? null,
      a.profile_image_url ?? null,
      a.followers ?? null,
      a.source,
      a.source,
    ],
    db,
  );
export const updateAccount = (id, a, db) =>
  rows(
    "UPDATE influencer_social_accounts SET external_id=?,handle=?,profile_url=?,profile_image_url=?,followers=?,source=?,fetched_at=IF(?='api',UTC_TIMESTAMP(),NULL) WHERE id=?",
    [
      a.external_id ?? null,
      a.handle ?? null,
      a.profile_url ?? null,
      a.profile_image_url ?? null,
      a.followers ?? null,
      a.source,
      a.source,
      id,
    ],
    db,
  );
export const deleteAccount = (id, accountId) =>
  rows(
    "DELETE FROM influencer_social_accounts WHERE influencer_id=? AND id=?",
    [id, accountId],
  );
export const replaceApiAccount = (profileId, oldId, a, db) =>
  (async () => {
    await rows(
      "DELETE FROM influencer_social_accounts WHERE influencer_id=? AND id=?",
      [profileId, oldId],
      db,
    );
    return insertAccount(profileId, a, db);
  })();
