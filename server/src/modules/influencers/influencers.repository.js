import { rows, one } from "../../config/database.js";
export async function list(
  {
    q,
    gender,
    platform,
    platforms,
    page,
    archived,
    categories,
    location,
    prAvailability,
    prLocation,
    minFollowers,
    maxFollowers,
    hasWorkSamples,
    sort,
  },
  admin,
) {
  const like = `%${q}%`;
  const selectedPlatforms = platforms?.length
    ? platforms
    : platform
      ? [platform]
      : [];
  const followerTotal =
    "(SELECT COALESCE(SUM(a.followers),0) FROM influencer_social_accounts a WHERE a.influencer_id=i.id)";
  const hasWork =
    "(i.tiktok_work_url IS NOT NULL OR i.instagram_reels_url IS NOT NULL OR i.work_url IS NOT NULL OR EXISTS(SELECT 1 FROM influencer_social_accounts a WHERE a.influencer_id=i.id AND a.profile_url IS NOT NULL))";
  const conditions = [
    "(i.name LIKE ? OR COALESCE(i.bio,'') LIKE ? OR COALESCE(i.category,'') LIKE ? OR CAST(i.categories AS CHAR) LIKE ? OR COALESCE(i.location,'') LIKE ? OR COALESCE(i.pr_package_location,'') LIKE ? OR EXISTS(SELECT 1 FROM influencer_social_accounts a WHERE a.influencer_id=i.id AND a.handle LIKE ?))",
  ];
  const args = Array(7).fill(like);
  if (gender) {
    conditions.push(gender === "unknown" ? "i.gender IS NULL" : "i.gender=?");
    if (gender !== "unknown") args.push(gender);
  }
  if (selectedPlatforms.length) {
    conditions.push(
      `EXISTS(SELECT 1 FROM influencer_social_accounts a WHERE a.influencer_id=i.id AND a.provider IN (${selectedPlatforms.map(() => "?").join(",")}))`,
    );
    args.push(...selectedPlatforms);
  }
  if (categories?.length) {
    conditions.push(
      `(${categories
        .map(
          () =>
            "JSON_CONTAINS(COALESCE(i.categories,JSON_ARRAY(i.category)),JSON_QUOTE(?))",
        )
        .join(" OR ")})`,
    );
    args.push(...categories);
  }
  if (location) {
    conditions.push("COALESCE(i.location,'') LIKE ?");
    args.push(`%${location}%`);
  }
  if (prAvailability) {
    conditions.push("i.pr_package_available=?");
    args.push(prAvailability === "available" ? 1 : 0);
  }
  if (prLocation) {
    conditions.push("COALESCE(i.pr_package_location,'') LIKE ?");
    args.push(`%${prLocation}%`);
  }
  if (minFollowers !== undefined) {
    conditions.push(`${followerTotal}>=?`);
    args.push(minFollowers);
  }
  if (maxFollowers !== undefined) {
    conditions.push(`${followerTotal}<=?`);
    args.push(maxFollowers);
  }
  if (hasWorkSamples) {
    conditions.push(
      hasWorkSamples === "yes" ? hasWork : `NOT ${hasWork}`,
    );
  }
  const where = `WHERE i.active=${admin ? (archived === "true" ? "0" : "1") : "1"} AND ${conditions.join(" AND ")}`;
  const order =
    sort === "followers" ? `${followerTotal} DESC,i.name,i.id` : "i.name,i.id";
  const items = await rows(
    `SELECT i.id,i.name,i.gender,i.bio,i.category,i.categories,i.location,i.active,i.pr_package_available,i.pr_package_location,i.tiktok_work_url,i.instagram_reels_url,i.work_url,i.profile_image_provider,i.updated_at FROM influencers i ${where} ORDER BY ${order} LIMIT 15 OFFSET ?`,
    [...args, (page - 1) * 15],
  );
  const total = await one(
    `SELECT COUNT(*) total FROM influencers i ${where}`,
    args,
  );
  for (const item of items) {
    const savedCategories =
      typeof item.categories === "string"
        ? JSON.parse(item.categories)
        : item.categories;
    item.categories = Array.isArray(savedCategories)
      ? savedCategories
      : item.category
        ? [item.category]
        : [];
  }
  if (items.length) {
    const ids = items.map((x) => x.id);
    const accounts = await rows(
      `SELECT id,influencer_id,provider,external_id,handle,display_name,profile_url,profile_image_url,followers,source,scraping_source,fetched_at,auto_refresh_enabled FROM influencer_social_accounts WHERE influencer_id IN (${ids.map(() => "?").join(",")}) ORDER BY provider`,
      ids,
    );
    for (const item of items)
      item.accounts = accounts.filter(
        (a) => String(a.influencer_id) === String(item.id),
      );
  }
  return { items, total: Number(total.total), page };
}
export async function getWorkSources(id, admin) {
  const profile = await one(
    "SELECT id,tiktok_work_url,instagram_reels_url,work_url FROM influencers WHERE id=? AND (?=1 OR active=1)",
    [id, admin ? 1 : 0],
  );
  if (!profile) return null;
  profile.accounts = await rows(
    "SELECT provider,external_id,handle,profile_url FROM influencer_social_accounts WHERE influencer_id=? AND provider IN ('instagram','tiktok','youtube') ORDER BY provider",
    [id],
  );
  return profile;
}
export const listVideos = (influencerId, platforms) =>
  platforms.length
    ? rows(
    `SELECT id,platform,video_id,video_url,thumbnail_url,caption,
            CAST(views AS CHAR) views,CAST(likes AS CHAR) likes,published_at
     FROM influencer_videos
     WHERE influencer_id=?
       AND platform IN (${platforms.map(() => "?").join(",")})
     ORDER BY published_at DESC,id DESC
     LIMIT 60`,
    [influencerId, ...platforms],
  )
    : Promise.resolve([]);
export const listVideoSyncs = (influencerId) =>
  rows(
    "SELECT platform,source_url,last_attempted_at,last_succeeded_at,last_error FROM influencer_video_syncs WHERE influencer_id=?",
    [influencerId],
  );
export const markVideoSync = (influencerId, platform, sourceUrl, error, db) =>
  rows(
    `INSERT INTO influencer_video_syncs
      (influencer_id,platform,source_url,last_attempted_at,last_succeeded_at,last_error)
     VALUES(?,?,?,UTC_TIMESTAMP(),IF(? IS NULL,UTC_TIMESTAMP(),NULL),?)
     ON DUPLICATE KEY UPDATE
       source_url=VALUES(source_url),
       last_attempted_at=UTC_TIMESTAMP(),
       last_succeeded_at=IF(VALUES(last_error) IS NULL,UTC_TIMESTAMP(),last_succeeded_at),
       last_error=VALUES(last_error)`,
    [influencerId, platform, sourceUrl, error, error],
    db,
  );
export const upsertVideos = (influencerId, videos, db) => {
  if (!videos.length) return Promise.resolve();
  const values = videos.map(() => "(?,?,?,?,?,?,?,?,?)").join(",");
  const args = videos.flatMap((video) => {
    let publishedAt = null;
    if (video.published_at) {
      const date = new Date(video.published_at);
      if (!Number.isNaN(date.getTime()))
        publishedAt = date.toISOString().slice(0, 19).replace("T", " ");
    }
    return [
      influencerId,
      video.platform,
      video.video_id,
      video.video_url,
      video.thumbnail_url,
      video.caption,
      video.views,
      video.likes,
      publishedAt,
    ];
  });
  return rows(
    `INSERT INTO influencer_videos
      (influencer_id,platform,video_id,video_url,thumbnail_url,caption,views,likes,published_at)
     VALUES ${values}
     ON DUPLICATE KEY UPDATE
       video_url=VALUES(video_url),
       thumbnail_url=COALESCE(VALUES(thumbnail_url),thumbnail_url),
       caption=COALESCE(VALUES(caption),caption),
       views=COALESCE(VALUES(views),views),
       likes=COALESCE(VALUES(likes),likes),
       published_at=COALESCE(VALUES(published_at),published_at)`,
    args,
    db,
  );
};
export const insertProfile = (v, uid, db) =>
  rows(
    "INSERT INTO influencers(name,gender,bio,category,categories,location,pr_package_available,pr_package_location,tiktok_work_url,instagram_reels_url,work_url,profile_image_provider,created_by) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)",
    [
      v.name,
      v.gender ?? null,
      v.bio ?? null,
      v.category ?? v.categories?.[0] ?? null,
      JSON.stringify(v.categories ?? (v.category ? [v.category] : [])),
      v.location ?? null,
      v.pr_package_available ?? false,
      v.pr_package_location ?? null,
      v.tiktok_work_url ?? null,
      v.instagram_reels_url ?? null,
      v.work_url ?? null,
      v.profile_image_provider ?? null,
      uid,
    ],
    db,
  );
export const lockProfile = (id, db) =>
  one("SELECT id FROM influencers WHERE id=? FOR UPDATE", [id], db);
export const deleteProfile = (id) =>
  rows("DELETE FROM influencers WHERE id=?", [id]);
export const updateProfile = (id, v, db) => {
  const updates = { ...v };
  if ("categories" in updates && !("category" in updates))
    updates.category = updates.categories[0] ?? null;
  const keys = Object.keys(updates).filter((k) =>
    [
      "name",
      "gender",
      "bio",
      "category",
      "categories",
      "location",
      "active",
      "pr_package_available",
      "pr_package_location",
      "tiktok_work_url",
      "instagram_reels_url",
      "work_url",
      "profile_image_provider",
    ].includes(k),
  );
  if (!keys.length) return Promise.resolve();
  return rows(
    `UPDATE influencers SET ${keys.map((k) => k + "=?").join(",")} WHERE id=?`,
    [
      ...keys.map((k) =>
        k === "categories" ? JSON.stringify(updates[k]) : updates[k],
      ),
      id,
    ],
    db,
  );
};
export const setAccountProfileUrl = (id, url, db) =>
  rows(
    "UPDATE influencer_social_accounts SET profile_url=? WHERE id=?",
    [url, id],
    db,
  );
export const removeManualAccount = (id, db) =>
  rows(
    "DELETE FROM influencer_social_accounts WHERE id=? AND source='manual'",
    [id],
    db,
  );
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
export const setProfileAutoRefresh = (influencerId, enabled) =>
  rows(
    "UPDATE influencer_social_accounts SET auto_refresh_enabled=? WHERE influencer_id=?",
    [enabled ? 1 : 0, influencerId],
  );
export const listAccountsForInfluencer = (influencerId) =>
  rows(
    `SELECT a.id,a.influencer_id,a.provider,a.handle,a.display_name,a.profile_url,
           a.profile_image_url,a.followers,a.source,a.scraping_source,a.fetched_at,a.auto_refresh_enabled,
            a.external_id,i.name influencer_name
     FROM influencer_social_accounts a
     JOIN influencers i ON i.id=a.influencer_id
     WHERE a.influencer_id=? ORDER BY a.provider`,
    [influencerId],
  );
export const listAutoRefreshBatch = ({
  apifyEnabled,
  youtubeEnabled,
  afterId,
}) =>
  rows(
    `SELECT a.id, a.influencer_id, a.provider, a.handle, a.profile_url, a.external_id
     FROM influencer_social_accounts a
     JOIN influencers i ON i.id = a.influencer_id
     WHERE a.id > ?
       AND a.auto_refresh_enabled = 1
       AND i.active = 1
       AND (
         (?=1 AND a.provider IN ('facebook','instagram','tiktok'))
         OR (?=1 AND a.provider='youtube')
       )
     ORDER BY a.id
     LIMIT 100`,
    [afterId, apifyEnabled ? 1 : 0, youtubeEnabled ? 1 : 0],
  );
export const listRefreshableAccounts = () =>
  rows(
     `SELECT a.id,a.influencer_id,a.provider,i.name influencer_name
      FROM influencer_social_accounts a
      JOIN influencers i ON i.id=a.influencer_id
      WHERE i.active=1
        AND a.provider IN ('facebook','instagram','tiktok','youtube')
      ORDER BY a.influencer_id,a.id`,
  );
export const insertAccount = (id, a, db) =>
  rows(
    "INSERT INTO influencer_social_accounts(influencer_id,provider,external_id,handle,display_name,profile_url,profile_image_url,followers,source,scraping_source,fetched_at) VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, IF(?='api',UTC_TIMESTAMP(),NULL))",
    [
      id,
      a.provider,
      a.external_id ?? null,
      a.handle ?? null,
      a.display_name ?? a.name ?? null,
      a.profile_url ?? null,
      a.profile_image_url ?? null,
      a.followers ?? null,
      a.source,
      a.scraping_source ?? null,
      a.source,
    ],
    db,
  );
export const updateAccount = (id, a, db) =>
  rows(
    "UPDATE influencer_social_accounts SET external_id=?,handle=?,display_name=?,profile_url=?,profile_image_url=?,followers=?,source=?,scraping_source=?,fetched_at=IF(?='api',UTC_TIMESTAMP(),NULL) WHERE id=?",
    [
      a.external_id ?? null,
      a.handle ?? null,
      a.display_name ?? a.name ?? null,
      a.profile_url ?? null,
      a.profile_image_url ?? null,
      a.followers ?? null,
      a.source,
      a.scraping_source ?? null,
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
