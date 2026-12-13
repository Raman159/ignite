import { request, metrics } from "../social/providers.js";
import { graphBase, graphVersion } from "../social/settings.js";
import { fail } from "../../shared/http.js";
const number = (v) =>
  v != null && /^\d{1,19}$/.test(String(v)) ? String(v) : null;
const cleanHandle = (v) =>
  typeof v === "string" && /^@?[A-Za-z0-9_.-]{1,100}$/.test(v)
    ? v.replace(/^@/, "").toLowerCase()
    : null;
export async function fetchInfluencer(provider, identifier) {
  const env = process.env,
    handle = identifier.replace(/^@/, "");
  let data;
  if (provider === "youtube") {
    if (!env.YOUTUBE_API_KEY)
      fail(503, "Set YOUTUBE_API_KEY for public channel lookup.");
    const byId = /^UC[A-Za-z0-9_-]{22}$/.test(identifier);
    const r = await request("https://www.googleapis.com/youtube/v3/channels", {
      params: {
        part: "snippet,statistics",
        key: env.YOUTUBE_API_KEY,
        ...(byId ? { id: identifier } : { forHandle: handle }),
      },
    });
    const c = r.items?.[0];
    if (!c?.id) fail(404, "YouTube channel not found.");
    data = {
      name: c.snippet?.title,
      external_id: String(c.id),
      handle:
        cleanHandle(c.snippet?.customUrl) ||
        (!byId ? cleanHandle(handle) : null),
      profile_url: `https://www.youtube.com/channel/${encodeURIComponent(c.id)}`,
      followers: c.statistics?.hiddenSubscriberCount
        ? null
        : number(c.statistics?.subscriberCount),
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
