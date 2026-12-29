import { ApifyClient } from "apify-client";
import { fail } from "../../shared/http.js";
import { downloadFirstAvatar } from "./avatar.js";

// Actor IDs — exact IDs from Apify documentation
const ACTORS = {
  instagram: "dSCLg0C3YEZ83HzYX",   // apify/instagram-profile-scraper
  tiktok:    "GdWCkxBtKWOsKjdch",   // clockworks/tiktok-scraper
  facebook: "clappi/facebook-profile-scraper",
  facebookPages: "apify/facebook-pages-scraper",
};

function client() {
  const token = process.env.APIFY_API_TOKEN;
  if (!token) fail(503, "Set APIFY_API_TOKEN in server/.env for social profile lookup.");
  return new ApifyClient({ token });
}

function parseUrl(url) {
  try { return new URL(url.startsWith("http") ? url : "https://" + url); }
  catch { return null; }
}

export function detectPlatform(identifier) {
  const u = parseUrl(identifier);
  if (!u) return null;
  const h = u.hostname.replace(/^www\./, "");
  if (h === "instagram.com") return "instagram";
  if (h === "tiktok.com") return "tiktok";
  if (h === "facebook.com" || h === "fb.com") return "facebook";
  return null;
}

export function normalizeFacebookUrl(identifier) {
  const text = String(identifier ?? "").trim();
  if (!text) return null;
  let u;
  try {
    u = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  const host = u.hostname.toLowerCase().replace(/^www\./, "");
  if (!["facebook.com", "fb.com"].includes(host)) return null;
  if (u.protocol !== "https:" || u.username || u.password) return null;

  if (u.pathname.replace(/\/+$/, "") === "/profile.php") {
    const id = u.searchParams.get("id");
    return /^\d+$/.test(id || "") ? `https://www.facebook.com/profile.php?id=${id}` : null;
  }
  const segments = u.pathname.split("/").filter(Boolean);
  if (!segments.length) return null;
  if (segments[0] === "people" && segments.length >= 3 && /^\d+$/.test(segments.at(-1)))
    return `https://www.facebook.com/people/${encodeURIComponent(segments[1])}/${segments.at(-1)}/`;
  if (segments[0] === "pages" && segments.length >= 3 && /^\d+$/.test(segments.at(-1)))
    return `https://www.facebook.com/pages/${encodeURIComponent(segments[1])}/${segments.at(-1)}/`;
  if (segments.length !== 1) return null;
  if (!/^[A-Za-z0-9_.-]+$/.test(segments[0])) return null;
  return `https://www.facebook.com/${segments[0]}`;
}

export function extractFacebookNumericId(identifier) {
  const u = parseUrl(identifier);
  if (!u) return null;
  if (u.pathname.replace(/\/+$/, "") === "/profile.php")
    return /^\d+$/.test(u.searchParams.get("id") || "") ? u.searchParams.get("id") : null;
  const segments = u.pathname.split("/").filter(Boolean);
  if (["people", "pages"].includes(segments[0]) && /^\d+$/.test(segments.at(-1)))
    return segments.at(-1);
  return null;
}

export function extractHandle(identifier, platform) {
  const text = String(identifier ?? "").trim();
  if (!text) return null;
  const isBareHandle =
    !/^https?:\/\//i.test(text) &&
    !text.includes("/") &&
    !/\s/.test(text);
  if (platform === "facebook" && isBareHandle)
    return text.replace(/^@/, "") || null;

  const u = parseUrl(text);
  if (!u) return text.replace(/^@/, "");
  const p = u.pathname.replace(/\/$/, "");
  if (platform === "instagram") return p.match(/^\/([A-Za-z0-9_.]+)/)?.[1] ?? null;
  if (platform === "tiktok")    return p.match(/^\/@?([A-Za-z0-9_.]+)/)?.[1] ?? null;
  if (platform === "facebook") {
    const normalized = normalizeFacebookUrl(text);
    if (!normalized) return null;
    return extractFacebookNumericId(normalized) ||
      new URL(normalized).pathname.split("/").filter(Boolean)[0] ||
      null;
  }
  return null;
}

function upstreamStatus(error) {
  const s = Number(error?.statusCode || error?.status || 0);
  if ([401, 403].includes(s)) return 503;
  if (s === 429) return 503;
  if ([408, 504].includes(s) || /timeout/i.test(`${error?.message ?? ""}`)) return 504;
  return 502;
}

function redactLog(value) {
  return String(value ?? "")
    .replace(/https?:\/\/\S+/gi, "[URL REDACTED]")
    .replace(/\bBearer\s+[^\s,;]+/gi, "Bearer [REDACTED]")
    .replace(/(APIFY_API_TOKEN\s*[:=]\s*)[^\s,;]+/gi, "$1[REDACTED]")
    .replace(/(["']?(?:api[_-]?key|token|secret|password)["']?\s*[:=]\s*["']?)[^"'`,}\s]+/gi, "$1[REDACTED]")
    .replace(/([?&](?:token|api[_-]?key|secret|password)=)[^&\s]+/gi, "$1[REDACTED]");
}

function logApifyError(stage, error, details = {}) {
  console.error("[apify] request failed", {
    stage,
    ...details,
    errorName: error?.name || "Error",
    message: redactLog(error?.message),
    stack: redactLog(error?.stack),
  });
}

export function instagramAvatarSources(item) {
  return [item.profilePicUrlHD, item.profilePicUrl].filter(
    (value) => typeof value === "string" && value,
  );
}

export function facebookAvatarSources(item) {
  return [
    item.personalProfile?.profilePicLarge,
    item.personalProfile?.profilePicMedium,
    item.personalProfile?.profilePicSmall,
    item.profilePictureUrl,
    item.profilePicUrl,
    item.profilePicture,
  ].filter((value) => typeof value === "string" && value);
}

export function normalizeFacebookName(name) {
  const value = String(name ?? "").trim();
  const normalized = value
    .replace(/\s*(?:\(@[^)]*\)\s*)?•\s*Facebook(?:,.*)?$/i, "")
    .trim();
  return normalized || value;
}

async function runActor(
  actorId,
  input,
  timeoutSecs = 120,
  limit = 1,
  allowEmpty = false,
) {
  const apify = client();
  let run;
  try {
    run = await apify.actor(actorId).call(input, { timeoutSecs, memory: 256 });
  } catch (e) {
    logApifyError("actor-run", e, { actorId });
    const s = upstreamStatus(e);
    const upstreamCode = Number(e?.statusCode || e?.status);
    if ([401, 403].includes(upstreamCode))
      fail(503, "Apify rejected the configured API token or denied scraper access.");
    if (upstreamCode === 429)
      fail(503, "Apify rate limit reached. Try again later.");
    if (s === 504) fail(504, "Apify profile lookup timed out. Try again.");
    fail(502, "Apify profile lookup failed.");
  }
  if (run.status !== "SUCCEEDED") {
    console.error("[apify] actor run did not succeed", {
      actorId,
      runId: run.id,
      status: run.status,
    });
    if (run.status === "TIMED-OUT") fail(504, "Apify profile lookup timed out. Try again.");
    fail(502, `Apify scraper ended with status ${run.status}.`);
  }
  let result;
  try {
    result = await apify.dataset(run.defaultDatasetId).listItems({ limit });
  } catch (error) {
    logApifyError("dataset-read", error, {
      actorId,
      runId: run.id,
      datasetId: run.defaultDatasetId,
    });
    fail(502, "Apify completed but results could not be retrieved.");
  }
  if (!result.items?.length) {
    if (allowEmpty) return [];
    fail(404, "No profile data returned by scraper.");
  }
  // Log raw keys in development to help diagnose field mapping issues
  if (process.env.NODE_ENV !== "production") {
    console.log("[apify] raw keys from", actorId, ":", Object.keys(result.items[0]));
  }
  return limit === 1 ? result.items[0] : result.items;
}

function validProfileHandle(identifier, platform) {
  const url = parseUrl(identifier);
  const allowedHosts = {
    instagram: ["instagram.com"],
    tiktok: ["tiktok.com"],
  };
  if (
    !url ||
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    !allowedHosts[platform]?.some(
      (host) => url.hostname === host || url.hostname.endsWith(`.${host}`),
    )
  )
    fail(400, `Provide a valid ${platform} profile URL.`);
  const handle = extractHandle(url.href, platform);
  if (!handle) fail(400, `Could not extract ${platform} username from URL.`);
  return handle;
}

function contentUrl(value, platform, id, handle) {
  if (typeof value === "string") {
    try {
      const url = new URL(value);
      const hosts = {
        instagram: ["instagram.com"],
        tiktok: ["tiktok.com"],
      };
      if (
        url.protocol === "https:" &&
        !url.username &&
        !url.password &&
        hosts[platform].some(
          (host) => url.hostname === host || url.hostname.endsWith(`.${host}`),
        )
      )
        return url.href;
    } catch {
      // Fall back to the canonical URL constructed from provider identifiers.
    }
  }
  if (platform === "instagram" && id)
    return `https://www.instagram.com/p/${encodeURIComponent(id)}/`;
  if (platform === "tiktok" && id && handle)
    return `https://www.tiktok.com/@${encodeURIComponent(handle)}/video/${encodeURIComponent(id)}`;
  return null;
}

function contentThumbnail(value) {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    const hosts = [
      "cdninstagram.com",
      "fbcdn.net",
      "tiktokcdn.com",
      "tiktokcdn-eu.com",
      "tiktokcdn-us.com",
      "tiktokv.com",
      "byteoversea.com",
    ];
    return url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      url.href.length <= 1000 &&
      hosts.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`))
      ? url.href
      : null;
  } catch {
    return null;
  }
}

function contentDate(value) {
  if (value == null) return null;
  const numeric = Number(value);
  const date = Number.isFinite(numeric) && /^\d{10,13}$/.test(String(value))
    ? new Date(numeric < 100000000000 ? numeric * 1000 : numeric)
    : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function normalizeInstagramPosts(profile, limit = 3) {
  return (Array.isArray(profile?.latestPosts) ? profile.latestPosts : [])
    .map((post) => {
      const code = post.shortCode || post.shortcode;
      return {
        provider: "instagram",
        url: contentUrl(post.url, "instagram", code),
        title: String(post.caption || post.accessibilityCaption || "Instagram post").slice(0, 300),
        thumbnail_url: contentThumbnail(post.displayUrl || post.thumbnailUrl),
        published_at: contentDate(post.timestamp || post.takenAtTimestamp),
      };
    })
    .filter((post) => post.url)
    .slice(0, limit);
}

export function normalizeTikTokPosts(posts, handle, limit = 3) {
  return (Array.isArray(posts) ? posts : [])
    .map((post) => {
      const id = post.id || post.videoId;
      const publishedAt = post.createTimeISO || post.createTime || null;
      return {
        provider: "tiktok",
        url: contentUrl(post.webVideoUrl, "tiktok", id, handle),
        title: String(post.text || post.desc || "TikTok video").slice(0, 300),
        thumbnail_url: contentThumbnail(
          post.videoMeta?.coverUrl || post.videoMeta?.originalCoverUrl,
        ),
        published_at: contentDate(publishedAt),
      };
    })
    .filter((post) => post.url)
    .slice(0, limit);
}

function engagementCount(value) {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const count = String(value);
  if (!/^\d{1,20}$/.test(count)) return null;
  try {
    return BigInt(count) <= 18446744073709551615n ? count : null;
  } catch {
    return null;
  }
}

function instagramShortCode(post) {
  const shortCode = post.shortCode || post.shortcode;
  if (shortCode) return String(shortCode);
  try {
    return new URL(post.url).pathname.match(/^\/(?:reel|reels|p)\/([A-Za-z0-9_-]+)/)?.[1] || null;
  } catch {
    return null;
  }
}

function safeVideoId(value) {
  const id = String(value ?? "");
  return /^[A-Za-z0-9_-]{1,191}$/.test(id) ? id : null;
}

export function normalizeInstagramVideos(profile, limit = 12) {
  return (Array.isArray(profile?.latestPosts) ? profile.latestPosts : [])
    .filter((post) =>
      ["video", "reel"].includes(String(post.type || "").toLowerCase()) ||
      post.isVideo === true ||
      post.videoViewCount != null ||
      post.videoPlayCount != null,
    )
    .map((post) => {
      const shortCode = instagramShortCode(post);
      const url = contentUrl(post.url, "instagram", shortCode);
      const videoId = safeVideoId(post.id) || safeVideoId(shortCode);
      if (!videoId || !url) return null;
      const caption = typeof post.caption === "string" && post.caption.trim()
        ? post.caption.slice(0, 10000)
        : null;
      return {
        platform: "instagram",
        video_id: videoId,
        video_url: url,
        thumbnail_url: contentThumbnail(post.displayUrl || post.thumbnailUrl),
        caption,
        views: engagementCount(
          post.videoViewCount ??
            post.videoPlayCount ??
            post.viewCount ??
            post.viewsCount,
        ),
        likes: engagementCount(post.likesCount ?? post.likeCount),
        published_at: contentDate(post.timestamp || post.takenAtTimestamp),
      };
    })
    .filter(Boolean)
    .slice(0, limit);
}

export function normalizeTikTokVideos(posts, handle, limit = 12) {
  return (Array.isArray(posts) ? posts : [])
    .map((post) => {
      const url = contentUrl(post.webVideoUrl, "tiktok", post.id || post.videoId, handle);
      const urlVideoId = url?.match(/\/video\/([A-Za-z0-9_-]+)/)?.[1];
      const videoId =
        safeVideoId(post.id) ||
        safeVideoId(post.videoId) ||
        safeVideoId(urlVideoId);
      if (!videoId || !url) return null;
      const captionValue = post.text || post.desc;
      const caption = typeof captionValue === "string" && captionValue.trim()
        ? captionValue.slice(0, 10000)
        : null;
      const cover = post.videoMeta?.coverUrl ||
        post.videoMeta?.originalCoverUrl ||
        post.slideshowImageLinks?.[0]?.tiktokLink ||
        post.slideshowImageLinks?.[0]?.downloadLink;
      return {
        platform: "tiktok",
        video_id: videoId,
        video_url: url,
        thumbnail_url: contentThumbnail(cover),
        caption,
        views: engagementCount(post.playCount),
        likes: engagementCount(post.diggCount),
        published_at: contentDate(post.createTimeISO || post.createTime),
      };
    })
    .filter(Boolean)
    .slice(0, limit);
}

export async function fetchRecentInstagramPosts(identifier) {
  const handle = validProfileHandle(identifier, "instagram");
  const profile = await runActor(ACTORS.instagram, {
    usernames: [handle],
    includeAboutSection: false,
  });
  return normalizeInstagramPosts(profile);
}

export async function fetchInstagramVideos(identifier) {
  const handle = validProfileHandle(identifier, "instagram");
  const profile = await runActor(ACTORS.instagram, {
    usernames: [handle],
    includeAboutSection: false,
  }, 120, 1, true);
  return normalizeInstagramVideos(profile);
}

export async function fetchRecentTikTokPosts(identifier) {
  const handle = validProfileHandle(identifier, "tiktok");
  const posts = await runActor(
    ACTORS.tiktok,
    {
      profiles: [`https://www.tiktok.com/@${handle}`],
      profileScrapeSections: ["videos"],
      profileSorting: "latest",
      resultsPerPage: 3,
      maxProfilesPerQuery: 1,
      shouldDownloadVideos: false,
      shouldDownloadCovers: false,
      shouldDownloadAvatars: false,
      shouldDownloadMusicCovers: false,
      shouldDownloadSlideshowImages: false,
      scrapeRelatedVideos: false,
      scrapeAdditionalAuthorMeta: false,
      commentsPerPost: 0,
      topLevelCommentsPerPost: 0,
      maxRepliesPerComment: 0,
      downloadSubtitlesOptions: "NEVER_DOWNLOAD_SUBTITLES",
      aiVideoDescription: false,
      aiVideoSummary: false,
      proxyCountryCode: "None",
    },
    120,
    3,
  );
  return normalizeTikTokPosts(posts, handle);
}

export async function fetchTikTokVideos(identifier) {
  const handle = validProfileHandle(identifier, "tiktok");
  const posts = await runActor(
    ACTORS.tiktok,
    {
      profiles: [`https://www.tiktok.com/@${handle}`],
      profileScrapeSections: ["videos"],
      profileSorting: "latest",
      resultsPerPage: 12,
      maxProfilesPerQuery: 1,
      shouldDownloadVideos: false,
      shouldDownloadCovers: false,
      shouldDownloadAvatars: false,
      shouldDownloadMusicCovers: false,
      shouldDownloadSlideshowImages: false,
      scrapeRelatedVideos: false,
      scrapeAdditionalAuthorMeta: false,
      commentsPerPost: 0,
      topLevelCommentsPerPost: 0,
      maxRepliesPerComment: 0,
      downloadSubtitlesOptions: "NEVER_DOWNLOAD_SUBTITLES",
      aiVideoDescription: false,
      aiVideoSummary: false,
      proxyCountryCode: "None",
    },
    120,
    12,
    true,
  );
  return normalizeTikTokVideos(posts, handle);
}

// ─── Instagram ────────────────────────────────────────────────────────────────
// apify/instagram-profile-scraper (dSCLg0C3YEZ83HzYX) output fields:
//   id, username, fullName, followersCount, profilePicUrl, profilePicUrlHD
export async function fetchInstagram(identifier) {
  const handle = extractHandle(identifier, "instagram");
  if (!handle) fail(400, "Could not extract Instagram username from URL.");
  const item = await runActor(ACTORS.instagram, {
    usernames: [handle],
    includeAboutSection: false,
  });
  const username = item.username || handle;
  const profile_image_url = await downloadFirstAvatar(instagramAvatarSources(item));
  const followers = item.followersCount ?? item.followers ?? null;
  return {
    name: item.fullName || username,
    external_id: String(item.id || item.userId || handle),
    handle: username.toLowerCase(),
    profile_url: `https://www.instagram.com/${encodeURIComponent(username)}/`,
    profile_image_url,
    followers: followers != null ? String(followers) : null,
  };
}

// ─── TikTok ───────────────────────────────────────────────────────────────────
// clockworks/tiktok-scraper (GdWCkxBtKWOsKjdch) profile output fields:
//   authorMeta.id, authorMeta.name (uniqueId), authorMeta.nickName,
//   authorMeta.fans, authorMeta.avatar
export async function fetchTikTok(identifier) {
  const handle = extractHandle(identifier, "tiktok");
  if (!handle) fail(400, "Could not extract TikTok username from URL.");
  const item = await runActor(ACTORS.tiktok, {
    profiles: [`https://www.tiktok.com/@${handle}`],
    profileScrapeSections: ["videos"],
    profileSorting: "latest",
    resultsPerPage: 1,
    maxProfilesPerQuery: 1,
    shouldDownloadVideos: false,
    shouldDownloadCovers: false,
    shouldDownloadAvatars: false,
    shouldDownloadMusicCovers: false,
    shouldDownloadSlideshowImages: false,
    scrapeRelatedVideos: false,
    scrapeAdditionalAuthorMeta: false,
    commentsPerPost: 0,
    topLevelCommentsPerPost: 0,
    maxRepliesPerComment: 0,
    downloadSubtitlesOptions: "NEVER_DOWNLOAD_SUBTITLES",
    aiVideoDescription: false,
    aiVideoSummary: false,
    proxyCountryCode: "None",
  });
  // Profile scrape returns items where authorMeta holds the profile
  const a = item.authorMeta ?? item;
  const followers = a.fans ?? a.followerCount ?? a.followers ?? item.fans ?? null;
  const rawImage  = a.avatar ?? a.avatarLarger ?? a.avatarMedium ?? item.avatarLarger ?? item.avatar ?? null;
  const profile_image_url = await downloadFirstAvatar([rawImage].filter(Boolean));
  const uniqueId  = a.name ?? a.uniqueId ?? item.uniqueId ?? handle;
  const name      = a.nickName ?? a.nickname ?? item.nickName ?? item.nickname ?? uniqueId;
  return {
    name: String(name),
    external_id: String(a.id ?? item.authorId ?? item.id ?? handle),
    handle: String(uniqueId).toLowerCase().replace(/^@/, ""),
    profile_url: `https://www.tiktok.com/@${encodeURIComponent(String(uniqueId).replace(/^@/, ""))}`,
    profile_image_url,
    followers: followers != null ? String(followers) : null,
  };
}

// ─── Facebook ─────────────────────────────────────────────────────────────────
// apify/facebook-pages-scraper output fields (from Apify docs):
//   title, url, likes, followers, profilePictureUrl, username, pageId
export async function fetchFacebook(identifier) {
  const text = String(identifier ?? "").trim();
  const bareHandle = !/^https?:\/\//i.test(text) &&
    /^[A-Za-z0-9_.-]+$/.test(text);
  const profileUrl = bareHandle
    ? `https://www.facebook.com/${text.replace(/^@/, "")}`
    : normalizeFacebookUrl(text);
  if (!profileUrl) fail(400, "Provide a valid Facebook profile or Page URL.");

  const numericId = extractFacebookNumericId(profileUrl);
  const handle = numericId ||
    new URL(profileUrl).pathname.split("/").filter(Boolean)[0] ||
    null;
  if (!handle) fail(400, "Could not extract Facebook profile identifier.");

  let item;
  let actorUsed = ACTORS.facebook;
  try {
    item = await runActor(ACTORS.facebook, { profileUrls: [profileUrl] });
  } catch (error) {
    const isProfileUrl = /^https:\/\/www\.facebook\.com\/(profile\.php\?|people\/)/i.test(profileUrl);
    if (error?.status === 404 && isProfileUrl)
      fail(404, "This numeric Facebook profile or Page is unavailable, private, or returned no data. Check the URL and profile visibility.");
    if (error?.status === 404 && !isProfileUrl) {
      console.warn("[facebook] profile actor returned no data; trying Facebook Pages actor", {
        actor: ACTORS.facebookPages,
        urlHost: new URL(profileUrl).hostname,
      });
      item = await runActor(ACTORS.facebookPages, {
        startUrls: [{ url: profileUrl }],
      });
      actorUsed = ACTORS.facebookPages;
    } else {
      throw error;
    }
  }
  if (String(item?.status || "").toLowerCase() === "unavailable")
    fail(404, "This Facebook profile or Page is unavailable or private. Check the URL and profile visibility.");

  const name = item.name ?? item.title ?? item.pageName;
  const externalId = item.userId ?? item.facebookId ?? item.pageId ?? item.id ?? numericId ?? handle;
  if (!name && !item.username && !item.pageName)
    fail(502, "Facebook scraper returned no usable profile data.");
  const followers = item.followers ?? item.likes ?? null;
  const profileImage = item.profilePic ??
    item.profilePictureUrl ??
    item.profilePicUrl ??
    null;
  const profile_image_url = await downloadFirstAvatar(
    profileImage ? [profileImage] : facebookAvatarSources(item),
  );
  console.info("[facebook] profile scraped", {
    actor: actorUsed,
    pageType: item.pageType || (numericId ? "numeric-profile" : "unknown"),
  });
  return {
    name: normalizeFacebookName(name ?? item.username ?? handle),
    external_id: String(externalId),
    handle: String(item.username ?? item.pageName ?? handle).toLowerCase(),
    profile_url: item.url ?? item.pageUrl ?? profileUrl,
    profile_image_url,
    followers: followers != null ? String(followers) : null,
    scraping_source: actorUsed,
  };
}
