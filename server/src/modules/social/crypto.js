import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  createHash,
} from "node:crypto";
export function parseKey(raw) {
  if (!/^[a-fA-F0-9]{64}$/.test(raw || ""))
    throw Error(
      "APP_ENCRYPTION_KEY must contain exactly 64 hexadecimal characters",
    );
  return Buffer.from(raw, "hex");
}
export const hashState = (s) => createHash("sha256").update(s).digest("hex");
export const randomState = () => randomBytes(32).toString("base64url");
export const pkceChallenge = (s) =>
  createHash("sha256").update(s).digest("base64url");
export function encrypt(value, key, context) {
  if (value == null) return null;
  const iv = randomBytes(12),
    cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(context));
  const body = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return [
    "v1",
    iv.toString("base64url"),
    cipher.getAuthTag().toString("base64url"),
    body.toString("base64url"),
  ].join(".");
}
export function decrypt(value, key, context) {
  if (value == null) return null;
  const [version, iv, tag, body, ...extra] = value.split(".");
  if (version !== "v1" || !iv || !tag || !body || extra.length)
    throw Error("Invalid encrypted token");
  const cipher = createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(iv, "base64url"),
  );
  cipher.setAAD(Buffer.from(context));
  cipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([
    cipher.update(Buffer.from(body, "base64url")),
    cipher.final(),
  ]).toString("utf8");
}
