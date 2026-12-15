import { request, metrics } from "../social/providers.js";
import { graphBase, graphVersion } from "../social/settings.js";
import { fail } from "../../shared/http.js";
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
    if (!env.META_DIRECTORY_ACCESS_TOKEN)
      fail(503, "Configure an authorized Meta directory access token.");
    const r = await request(
      `${graphBase}/${graphVersion}/${encodeURIComponent(handle)}`,
      {
        params: { fields: "id,name,username,followers_count,fan_count" },
        token: env.META_DIRECTORY_ACCESS_TOKEN,
      },
    );
    if (!r.id) fail(404, "Facebook Page not found.");
    data = {
      name: r.name,
      external_id: String(r.id),
      handle: cleanHandle(r.username),
      profile_url: `https://www.facebook.com/${encodeURIComponent(r.id)}`,
      followers: number(r.followers_count),
    };
  } else if (provider === "instagram") {
    if (
      !env.META_DIRECTORY_ACCESS_TOKEN ||
      !/^\d+$/.test(env.META_DIRECTORY_IG_USER_ID || "")
    )
      fail(
        503,
        "Configure Meta access token and professional Instagram account ID.",
      );
    if (!/^[A-Za-z0-9_.]+$/.test(handle))
      fail(400, "Invalid Instagram username.");
    const r = await request(
      `${graphBase}/${graphVersion}/${env.META_DIRECTORY_IG_USER_ID}`,
      {
        params: {
          fields: `business_discovery.username(${handle}){id,username,name,followers_count}`,
        },
        token: env.META_DIRECTORY_ACCESS_TOKEN,
      },
    );
    const c = r.business_discovery;
    if (!c?.id || !c.username)
      fail(404, "Eligible Instagram professional account not found.");
    data = {
      name: c.name || c.username,
      external_id: String(c.id),
      handle: cleanHandle(c.username),
      profile_url: `https://www.instagram.com/${encodeURIComponent(c.username)}/`,
      followers: number(c.followers_count),
    };
  } else if (provider === "tiktok") {
    // Display API is limited to the consenting account, never an arbitrary username lookup.
    if (!env.TIKTOK_DIRECTORY_ACCESS_TOKEN)
      fail(
        503,
        "TikTok requires consent from the specific account. Use manual entry or configure its authorized token.",
      );
    const c = await metrics("tiktok", env.TIKTOK_DIRECTORY_ACCESS_TOKEN, null);
    if (!c.username || c.username.toLowerCase() !== handle.toLowerCase())
      fail(409, "The authorized TikTok account does not match this username.");
    data = {
      name: c.display_name || c.username,
      external_id: c.openId,
      handle: cleanHandle(c.username),
      profile_url: `https://www.tiktok.com/@${encodeURIComponent(c.username)}`,
      followers: number(c.follower_count),
    };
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
