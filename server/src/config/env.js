import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
dotenv.config({
  path: fileURLToPath(new URL('../../.env', import.meta.url))
});
const e = process.env;
function normalizeOrigin(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error("Origins must be valid HTTP or HTTPS origins.");
  }
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  )
    throw new Error("Origins must be valid HTTP or HTTPS origins.");
  return url.origin;
}
const origin = normalizeOrigin(e.APP_ORIGIN || "http://localhost:5173");
const production = e.NODE_ENV === "production";
const configuredOrigins = (e.CORS_ORIGINS || "")
  .split(",")
  .map((value) => value.trim())
  .filter(Boolean);
export const config = {
  production,
  port: Number(e.PORT || 5000),
  origin,
  corsOrigins: [...new Set(
    [
      ...(configuredOrigins.length ? configuredOrigins : [origin]),
      ...(production
        ? []
        : ["http://localhost:5173", "http://127.0.0.1:5173"]),
    ].map(normalizeOrigin),
  )],
  secret: e.JWT_SECRET,
  db: {
    host: e.DB_HOST || '127.0.0.1',
    port: Number(e.DB_PORT || 3306),
    user: e.DB_USER,
    password: e.DB_PASSWORD,
    database: e.DB_NAME || 'ignite',
    timezone: 'Z',
    allowPublicKeyRetrieval: e.NODE_ENV !== 'production',
    dateStrings: true,
    supportBigNumbers: true,
    bigNumberStrings: true
  },
  smtp: {
    host: e.SMTP_HOST,
    port: Number(e.SMTP_PORT || 587),
    user: e.SMTP_USER,
    pass: e.SMTP_PASSWORD,
    from: e.MAIL_FROM || 'Ignite <no-reply@example.com>'
  }
};
export function checkConfig() {
  if (!config.secret || config.secret.length < 32 || config.secret.startsWith('replace-')) throw Error('Set a strong JWT_SECRET in server/.env');
  if (!config.corsOrigins.includes(config.origin)) throw Error("CORS_ORIGINS must include APP_ORIGIN.");
  if (config.production && (!config.origin.startsWith('https://') || config.corsOrigins.some((origin) => !origin.startsWith("https://")) || !config.smtp.host)) throw Error('Production requires HTTPS APP_ORIGIN, HTTPS CORS_ORIGINS, and SMTP');
  console.log('[config] YOUTUBE_API_KEY:', e.YOUTUBE_API_KEY ? 'set' : 'NOT SET — YouTube lookup will return 503');
}
