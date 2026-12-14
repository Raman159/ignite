import { parseKey } from "./crypto.js";
export const providers = ["facebook", "instagram", "tiktok", "youtube"];
const e = process.env;
const config = {
  port: Number(e.PORT || 5000),
  production: e.NODE_ENV === "production",
};
const base = e.SOCIAL_CALLBACK_ORIGIN || `http://localhost:${config.port}`;
const callback = (p) => `${base.replace(/\/$/, "")}/auth/${p}/callback`;
export const settings = {
  facebook: {
    id: e.FACEBOOK_CLIENT_ID,
    secret: e.FACEBOOK_CLIENT_SECRET,
    redirect: e.FACEBOOK_REDIRECT_URI || callback("facebook"),
  },
  instagram: {
    id: e.FACEBOOK_CLIENT_ID,
    secret: e.FACEBOOK_CLIENT_SECRET,
    redirect: e.INSTAGRAM_REDIRECT_URI || callback("instagram"),
  },
  tiktok: {
    id: e.TIKTOK_CLIENT_KEY,
    secret: e.TIKTOK_CLIENT_SECRET,
    redirect: e.TIKTOK_REDIRECT_URI || callback("tiktok"),
  },
  youtube: {
    id: e.GOOGLE_CLIENT_ID,
    secret: e.GOOGLE_CLIENT_SECRET,
    redirect: e.GOOGLE_REDIRECT_URI || callback("youtube"),
  },
};
export const graphVersion = e.GRAPH_API_VERSION || "v25.0";
export const graphBase = e.GRAPH_API_URL || "https://graph.facebook.com";
export const intervalMinutes = Number(e.SOCIAL_SYNC_INTERVAL_MINUTES || 60);
export const syncEnabled = e.SOCIAL_SYNC_ENABLED !== "false";
export function key() {
  return parseKey(e.APP_ENCRYPTION_KEY);
}
export function enabled(p) {
  const s = settings[p];
  if (!s?.id || !s.secret) return false;
  try {
    key();
    return true;
  } catch {
    return false;
  }
}
// OAuth providers — youtube excluded here; it uses API key for public stats only
const oauthProviders = ["facebook", "instagram", "tiktok"];
export function validateSocial() {
  if (
    !/^v\d+\.\d+$/.test(graphVersion) ||
    graphBase !== "https://graph.facebook.com"
  )
    throw Error("Invalid Meta Graph API configuration");
  if (
    !Number.isInteger(intervalMinutes) ||
    intervalMinutes < 5 ||
    intervalMinutes > 1440
  )
    throw Error("SOCIAL_SYNC_INTERVAL_MINUTES must be 5–1440");
  if (e.APP_ENCRYPTION_KEY) key();
  for (const p of oauthProviders) {
    const s = settings[p];
    if (s.id || s.secret) {
      if (!s.id || !s.secret) throw Error(`Incomplete ${p} OAuth credentials`);
      key();
      const u = new URL(s.redirect);
      if (
        u.hostname !==
          new URL(e.APP_ORIGIN || "http://localhost:5173").hostname ||
        u.pathname !== `/auth/${p}/callback` ||
        u.search ||
        u.hash ||
        u.username ||
        u.password ||
        !(
          u.protocol === "https:" ||
          (!config.production &&
            u.protocol === "http:" &&
            ["localhost", "127.0.0.1"].includes(u.hostname))
        )
      )
        throw Error(`Invalid ${p} callback URL`);
    }
  }
}
