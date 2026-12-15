import { request, metrics } from "../social/providers.js";
import { graphBase, graphVersion } from "../social/settings.js";
import { fail } from "../../shared/http.js";
import { fetchInstagram, fetchTikTok, fetchFacebook } from "./apify.js";
const number = (v) =>
  v != null && /^\d{1,19}$/.test(String(v)) ? String(v) : null;
const cleanHandle = (v) =>
  typeof v === "string" && /^@?[A-Za-z0-9_.-][A-Za-z0-9_.\-]{0,99}$/.test(v)
    ? v.replace(/^@/, "").toLowerCase()
    : null;
export async function fetchInfluencer(provider, identifier) {
  const env = process.env,
    handle = identifier.replace(/^@/, "");
  let data;
  if (provider === "youtube") {
    if (!env.YOUTUBE_API_KEY)
      fail(503, "Set YOUTUBE_API_KEY for public channel lookup.");

    let resolvedHandle = identifier.trim().replace(/^@/, "");
    let channelId = null;
    if (/^https?:\/\//i.test(resolvedHandle)) {
      let u;
      try {
        u = new URL(resolvedHandle);
      } catch {
        fail(400, "Invalid YouTube URL.");
      }
      if (
        !["youtube.com", "www.youtube.com", "m.youtube.com"].includes(
          u.hostname.toLowerCase(),
        ) ||
        u.username ||
        u.password
      )
        fail(400, "Unsupported YouTube URL format.");

      const path = u.pathname.replace(/\/+$/, "");
      const atHandle = path.match(/^\/@([A-Za-z0-9_.-]{1,100})$/);
      const directId = path.match(/^\/channel\/(UC[A-Za-z0-9_-]{22})$/);
      const named = path.match(/^\/(?:c|user)\/([A-Za-z0-9_.-]{1,100})$/);
      if (atHandle) resolvedHandle = atHandle[1];
      else if (directId) {
        channelId = directId[1];
        resolvedHandle = null;
      } else if (named) resolvedHandle = named[1];
      else fail(400, "Unsupported YouTube URL format.");
    } else {
      resolvedHandle = /^UC[A-Za-z0-9_-]{22}$/.test(resolvedHandle)
        ? null
        : resolvedHandle;
      if (!resolvedHandle) channelId = identifier.trim();
    }

    let r;
    if (channelId) {
      r = await request("https://www.googleapis.com/youtube/v3/channels", {
        params: {
          part: "snippet,statistics",
          id: channelId,
          key: env.YOUTUBE_API_KEY,
        },
      });
    } else {
      r = await request("https://www.googleapis.com/youtube/v3/channels", {
        params: {
          part: "snippet,statistics",
          forHandle: "@" + resolvedHandle,
          key: env.YOUTUBE_API_KEY,
        },
      });
      if (!r.items?.length) {
        const search = await request("https://www.googleapis.com/youtube/v3/search", {
          params: {
            part: "id",
            type: "channel",
            q: resolvedHandle,
            maxResults: 1,
            key: env.YOUTUBE_API_KEY,
          },
        });
        const resolvedId = search.items?.[0]?.id?.channelId;
        if (/^UC[A-Za-z0-9_-]{22}$/.test(resolvedId || "")) {
          r = await request("https://www.googleapis.com/youtube/v3/channels", {
            params: {
              part: "snippet,statistics",
              id: resolvedId,
              key: env.YOUTUBE_API_KEY,
            },
          });
        }
      }
    }
    const c = r.items?.[0];
    if (!c?.id) fail(404, "YouTube channel not found.");
    if (!/^UC[A-Za-z0-9_-]{22}$/.test(c.id))
      fail(502, "YouTube returned an invalid channel ID.");
    const subscriberCount =
      c.statistics?.hiddenSubscriberCount
        ? null
        : number(c.statistics?.subscriberCount);
    const profileImageUrl =
      c.snippet?.thumbnails?.high?.url ||
      c.snippet?.thumbnails?.medium?.url ||
      c.snippet?.thumbnails?.default?.url ||
      null;
    data = {
      name: c.snippet?.title,
      external_id: String(c.id),
      handle: cleanHandle(c.snippet?.customUrl) || cleanHandle(resolvedHandle),
      profile_url: `https://www.youtube.com/channel/${encodeURIComponent(c.id)}`,
      followers: subscriberCount,
      profile_image_url: profileImageUrl,
    };
  } else if (provider === "facebook") {
    data = await fetchFacebook(identifier);
  } else if (provider === "instagram") {
    data = await fetchInstagram(identifier);
  } else if (provider === "tiktok") {
    data = await fetchTikTok(identifier);
  } else fail(400, "Unsupported platform.");
  if (!data.external_id || !data.name)
    fail(502, "Provider returned incomplete profile data.");
  return {
    ...data,
    name: String(data.name).slice(0, 160),
    provider,
    source: "api",
  };
}
