import { settings, graphBase, graphVersion } from "./settings.js";
import { pkceChallenge } from "./crypto.js";
export class ProviderError extends Error {
  constructor(message, reconnect = false) {
    super(message);
    this.reconnect = reconnect;
  }
}
const graph = graphBase + "/" + graphVersion;
const url = (base, params = {}) => {
  const u = new URL(base);
  for (const [k, v] of Object.entries(params))
    if (v != null) u.searchParams.set(k, v);
  return u;
};
export async function request(base, { params, form, token } = {}) {
  let r, d;
  try {
    r = await fetch(url(base, params), {
      method: form ? "POST" : "GET",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        ...(token
          ? {
              Authorization: `Bearer ${token}`,
            }
          : {}),
        ...(form
          ? {
              "Content-Type": "application/x-www-form-urlencoded",
            }
          : {}),
      },
      body: form ? new URLSearchParams(form) : undefined,
      signal: AbortSignal.timeout(15000),
      redirect: "error",
    });
    const body = await r.text();
    d = body ? JSON.parse(body) : {};
  } catch {
    throw new ProviderError("Provider unavailable. Try again later.");
  }
  if (!r.ok || (d.error && d.error.code !== "ok" && d.error.code !== 0)) {
    const code = d.error?.code || d.error;
    if (r.status === 403)
      throw new ProviderError(
        "Provider quota exceeded or access forbidden.",
        false,
      );
    if (r.status === 429)
      throw new ProviderError("Provider rate limit reached. Try again later.");
    throw new ProviderError(
      "Provider refused the request.",
      r.status === 401 ||
        Number(code) === 190 ||
        [
          "invalid_grant",
          "access_token_invalid",
          "access_token_expired",
        ].includes(code),
    );
  }
  return d;
}
const count = (v) =>
  v == null || v === "" || !/^\d+$/.test(String(v)) ? null : String(v);
export function authorization(p, state, verifier, business = false) {
  const s = settings[p];
  const common = {
    response_type: "code",
    redirect_uri: s.redirect,
    state,
  };
  if (p === "facebook" || p === "instagram") {
    const scopes = [
      "public_profile",
      "pages_show_list",
      "pages_read_engagement",
      ...(p === "instagram"
        ? ["instagram_basic", "instagram_manage_insights"]
        : []),
      ...(business ? ["business_management"] : []),
    ];
    return url(`https://www.facebook.com/${graphVersion}/dialog/oauth`, {
      ...common,
      client_id: s.id,
      scope: scopes.join(","),
    }).href;
  }
  if (p === "tiktok")
    return url("https://www.tiktok.com/v2/auth/authorize/", {
      ...common,
      client_key: s.id,
      scope: "user.info.basic,user.info.profile,user.info.stats",
    }).href;
  return url("https://accounts.google.com/o/oauth2/v2/auth", {
    ...common,
    client_id: s.id,
    scope: "https://www.googleapis.com/auth/youtube.readonly",
    access_type: "offline",
    prompt: "consent",
    code_challenge: pkceChallenge(verifier),
    code_challenge_method: "S256",
  }).href;
}
function credentials(p) {
  const s = settings[p];
  return p === "tiktok"
    ? {
        client_key: s.id,
        client_secret: s.secret,
      }
    : {
        client_id: s.id,
        client_secret: s.secret,
      };
}
const tokenEndpoint = (p) =>
  p === "tiktok"
    ? "https://open.tiktokapis.com/v2/oauth/token/"
    : "https://oauth2.googleapis.com/token";
const graphGet = (path, token, fields) =>
  request(graph + "/" + encodeURIComponent(path), {
    params: {
      fields,
    },
    token,
  });
export async function exchange(p, code, verifier) {
  const s = settings[p];
  if (p === "facebook" || p === "instagram") {
    const short = await request(graph + "/oauth/access_token", {
      params: {
        ...credentials(p),
        redirect_uri: s.redirect,
        code,
      },
    });
    if (!short.access_token)
      throw new ProviderError("No access token returned.");
    const long = await request(graph + "/oauth/access_token", {
      params: {
        ...credentials(p),
        grant_type: "fb_exchange_token",
        fb_exchange_token: short.access_token,
      },
    });
    if (!long.access_token)
      throw new ProviderError("No long-lived token returned.");
    const pages = await request(graph + "/me/accounts", {
      params: {
        fields:
          p === "instagram"
            ? "id,name,access_token,instagram_business_account"
            : "id,name,access_token",
        limit: 100,
      },
      token: long.access_token,
    });
    const page = pages.data?.find(
      (x) =>
        x.access_token &&
        (p === "facebook" || x.instagram_business_account?.id),
    );
    if (!page?.id)
      throw new ProviderError(
        p === "instagram"
          ? "No linked Instagram professional account found in the first 100 Pages."
          : "No authorized Facebook Page found.",
      );
    const id = p === "facebook" ? page.id : page.instagram_business_account.id;
    return {
      openId: String(id),
      access: page.access_token,
      refresh: null,
      expires: null,
      metrics: await metrics(p, page.access_token, id),
    };
  }
  const t = await request(tokenEndpoint(p), {
    form: {
      ...credentials(p),
      grant_type: "authorization_code",
      code,
      redirect_uri: s.redirect,
      ...(p === "youtube"
        ? {
            code_verifier: verifier,
          }
        : {}),
    },
  });
  if (!t.access_token) throw new ProviderError("No access token returned.");
  const m = await metrics(p, t.access_token, null);
  if (p === "tiktok" && t.open_id && String(t.open_id) !== m.openId)
    throw new ProviderError("Account mismatch.");
  return {
    openId: m.openId,
    access: t.access_token,
    refresh: t.refresh_token || null,
    expires: t.expires_in
      ? new Date(Date.now() + Number(t.expires_in) * 1000)
      : null,
    metrics: m,
  };
}
export async function refreshToken(p, refresh) {
  if (!refresh || !["tiktok", "youtube"].includes(p))
    throw new ProviderError("Reconnect your social account.", true);
  const t = await request(tokenEndpoint(p), {
    form: {
      ...credentials(p),
      grant_type: "refresh_token",
      refresh_token: refresh,
    },
  });
  if (!t.access_token)
    throw new ProviderError("No refreshed token returned.", true);
  return {
    access: t.access_token,
    refresh: t.refresh_token || refresh,
    expires: t.expires_in
      ? new Date(Date.now() + Number(t.expires_in) * 1000)
      : null,
  };
}
export async function metrics(p, token, openId) {
  if (p === "facebook") {
    const d = await graphGet(
      openId,
      token,
      "id,name,fan_count,followers_count,picture",
    );
    if (!d.id) throw new ProviderError("No Facebook Page returned.");
    return {
      openId: String(d.id),
      page_name: d.name || null,
      fan_count: count(d.fan_count),
      followers_count: count(d.followers_count),
      profile_picture: d.picture?.data?.url || null,
    };
  }
  if (p === "instagram") {
    const d = await graphGet(
      openId,
      token,
      "id,username,followers_count,media_count,profile_picture_url",
    );
    if (!d.id) throw new ProviderError("No Instagram account returned.");
    return {
      openId: String(d.id),
      username: d.username || null,
      followers_count: count(d.followers_count),
      media_count: count(d.media_count),
      profile_picture_url: d.profile_picture_url || null,
    };
  }
  if (p === "tiktok") {
    const d = await request("https://open.tiktokapis.com/v2/user/info/", {
      params: {
        fields:
          "open_id,username,display_name,avatar_url,follower_count,following_count,video_count",
      },
      token,
    });
    const u = d.data?.user;
    if (!u?.open_id) throw new ProviderError("No TikTok profile returned.");
    return {
      openId: String(u.open_id),
      username: u.username || null,
      display_name: u.display_name || null,
      avatar_url: u.avatar_url || null,
      follower_count: count(u.follower_count),
      following_count: count(u.following_count),
      video_count: count(u.video_count),
    };
  }
  const d = await request("https://www.googleapis.com/youtube/v3/channels", {
    params: {
      part: "snippet,statistics",
      ...(openId
        ? {
            id: openId,
          }
        : {
            mine: "true",
          }),
      maxResults: 50,
    },
    token,
  });
  const c = d.items?.[0];
  if (!c?.id) throw new ProviderError("No YouTube channel found.");
  return {
    openId: String(c.id),
    channel_title: c.snippet?.title || null,
    thumbnail_url:
      c.snippet?.thumbnails?.high?.url ||
      c.snippet?.thumbnails?.medium?.url ||
      c.snippet?.thumbnails?.default?.url ||
      null,
    subscriber_count: c.statistics?.hiddenSubscriberCount
      ? null
      : count(c.statistics?.subscriberCount),
    view_count: count(c.statistics?.viewCount),
    video_count: count(c.statistics?.videoCount),
  };
}
export async function revoke(p, access, refresh) {
  if (p === "tiktok")
    await request("https://open.tiktokapis.com/v2/oauth/revoke/", {
      form: {
        ...credentials(p),
        token: access,
      },
    });
  if (p === "youtube")
    await request("https://oauth2.googleapis.com/revoke", {
      form: {
        token: refresh || access,
      },
    });
}
