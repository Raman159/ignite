import { ApifyClient } from "apify-client";
import { fail } from "../../shared/http.js";
import { downloadFirstAvatar } from "./avatar.js";

// Actor IDs — exact IDs from Apify documentation
const ACTORS = {
  instagram: "dSCLg0C3YEZ83HzYX",   // apify/instagram-profile-scraper
  tiktok:    "GdWCkxBtKWOsKjdch",   // clockworks/tiktok-scraper
  facebook:  "apify/facebook-pages-scraper",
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

function extractHandle(identifier, platform) {
  const u = parseUrl(identifier);
  if (!u) return identifier.replace(/^@/, "");
  const p = u.pathname.replace(/\/$/, "");
  if (platform === "instagram") return p.match(/^\/([A-Za-z0-9_.]+)/)?.[1] ?? null;
  if (platform === "tiktok")    return p.match(/^\/@?([A-Za-z0-9_.]+)/)?.[1] ?? null;
  if (platform === "facebook")  return p.match(/^\/([A-Za-z0-9_.]+)/)?.[1] ?? null;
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

async function runActor(actorId, input, timeoutSecs = 120) {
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
    result = await apify.dataset(run.defaultDatasetId).listItems({ limit: 1 });
  } catch (error) {
    logApifyError("dataset-read", error, {
      actorId,
      runId: run.id,
      datasetId: run.defaultDatasetId,
    });
    fail(502, "Apify completed but results could not be retrieved.");
  }
  if (!result.items?.length) fail(404, "No profile data returned by scraper.");
  // Log raw keys in development to help diagnose field mapping issues
  if (process.env.NODE_ENV !== "production") {
    console.log("[apify] raw keys from", actorId, ":", Object.keys(result.items[0]));
  }
  return result.items[0];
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
  const handle = extractHandle(identifier, "facebook");
  if (!handle) fail(400, "Could not extract Facebook page handle from URL.");
  const pageUrl = `https://www.facebook.com/${handle}`;
  const item = await runActor(ACTORS.facebook, {
    startUrls: [{ url: pageUrl }],
  });
  // Exact field names from apify/facebook-pages-scraper documentation
  const followers = item.followers ?? item.likes ?? null;
  // profilePhoto is a Facebook page permalink; personalProfile contains direct image URLs.
  const profile_image_url = await downloadFirstAvatar(facebookAvatarSources(item));
  return {
    name: String(item.title ?? item.name ?? handle),
    external_id: String(item.pageId ?? item.id ?? handle),
    handle: String(item.username ?? handle).toLowerCase(),
    profile_url: item.url ?? pageUrl,
    profile_image_url,
    followers: followers != null ? String(followers) : null,
  };
}
