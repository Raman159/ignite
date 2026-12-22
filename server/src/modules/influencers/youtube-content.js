import { fail } from "../../shared/http.js";

const BASE = "https://www.googleapis.com/youtube/v3";

async function youtubeRequest(path, params) {
  const url = new URL(`${BASE}/${path}`);
  url.search = new URLSearchParams({
    ...params,
    key: process.env.YOUTUBE_API_KEY,
  });
  const response = await fetch(url, {
    signal: AbortSignal.timeout(15000),
  });
  let body;
  try {
    body = await response.json();
  } catch {
    fail(502, "YouTube returned an invalid response.");
  }
  if (!response.ok) {
    if (response.status === 403)
      fail(503, "YouTube API quota exceeded or the API key is invalid.");
    fail(502, "YouTube content lookup failed.");
  }
  return body;
}

function parseChannelUrl(identifier) {
  let url;
  try {
    url = new URL(identifier);
  } catch {
    fail(400, "Provide a valid YouTube channel URL.");
  }
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    !["youtube.com", "www.youtube.com", "m.youtube.com"].includes(url.hostname)
  )
    fail(400, "Provide a valid YouTube channel URL.");

  const path = url.pathname.replace(/\/+$/, "");
  const id = path.match(/^\/channel\/(UC[A-Za-z0-9_-]{22})$/);
  if (id) return { id: id[1] };
  const handle = path.match(/^\/@([A-Za-z0-9_.-]{1,100})$/);
  if (handle) return { handle: `@${handle[1]}` };
  const named = path.match(/^\/(?:c|user)\/([A-Za-z0-9_.-]{1,100})$/);
  if (named) return { search: named[1] };
  fail(400, "Unsupported YouTube channel URL.");
}

async function resolveChannelId(identifier) {
  const parsed = parseChannelUrl(identifier);
  if (parsed.id) return parsed.id;
  if (parsed.handle) {
    const result = await youtubeRequest("channels", {
      part: "id",
      forHandle: parsed.handle,
    });
    if (result.items?.[0]?.id) return result.items[0].id;
  }
  const query = parsed.search || parsed.handle?.slice(1);
  if (!query) return null;
  const result = await youtubeRequest("search", {
    part: "id",
    type: "channel",
    q: query,
    maxResults: "1",
  });
  return result.items?.[0]?.id?.channelId || null;
}

function parseDate(value) {
  if (value == null) return null;
  const numeric = Number(value);
  const date = Number.isFinite(numeric)
    ? new Date(numeric < 100000000000 ? numeric * 1000 : numeric)
    : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function safeYoutubeThumbnail(value) {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      ["ytimg.com", "ggpht.com"].some(
        (host) => url.hostname === host || url.hostname.endsWith(`.${host}`),
      )
      ? url.href
      : null;
  } catch {
    return null;
  }
}

export async function fetchRecentYoutubeVideos(identifier) {
  if (!process.env.YOUTUBE_API_KEY)
    fail(503, "Set YOUTUBE_API_KEY to load YouTube content.");
  const channelId = await resolveChannelId(identifier);
  if (!channelId) fail(404, "YouTube channel not found.");
  const channel = await youtubeRequest("channels", {
    part: "contentDetails",
    id: channelId,
  });
  const uploads = channel.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
  if (!uploads) fail(404, "YouTube uploads playlist not found.");
  const playlist = await youtubeRequest("playlistItems", {
    part: "snippet,contentDetails",
    playlistId: uploads,
    maxResults: "3",
  });
  return (playlist.items || [])
    .map((item) => {
      const videoId =
        item.contentDetails?.videoId || item.snippet?.resourceId?.videoId;
      if (!videoId) return null;
      return {
        provider: "youtube",
        url: `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`,
        title: String(item.snippet?.title || "YouTube video").slice(0, 300),
        thumbnail_url: safeYoutubeThumbnail(
          item.snippet?.thumbnails?.high?.url ||
            item.snippet?.thumbnails?.medium?.url ||
            item.snippet?.thumbnails?.default?.url,
        ),
        published_at: parseDate(
          item.contentDetails?.videoPublishedAt || item.snippet?.publishedAt,
        ),
      };
    })
    .filter(Boolean)
    .slice(0, 3);
}
