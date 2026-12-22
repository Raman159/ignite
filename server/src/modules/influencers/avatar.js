import { createHash, randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, rename, unlink, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const avatarsDir = fileURLToPath(new URL("../../../public/avatars", import.meta.url));
const maxAvatarBytes = 5 * 1024 * 1024;
const allowedImageDomains = [
  "fbcdn.net",
  "cdninstagram.com",
  "instagram.com",
  "facebook.com",
  "fbsbx.com",
  "tiktokcdn.com",
  "tiktokcdn-eu.com",
  "tiktokcdn-us.com",
  "tiktokv.com",
  "byteoversea.com",
];
const imageExtensions = {
  "image/avif": "avif",
  "image/gif": "gif",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function isAllowedHost(hostname) {
  return allowedImageDomains.some(
    (domain) => hostname === domain || hostname.endsWith(`.${domain}`),
  );
}

export function normalizeImageUrl(sourceUrl) {
  if (typeof sourceUrl !== "string" || !sourceUrl.trim()) return null;
  let url;
  try {
    url = new URL(sourceUrl.trim().replace(/&amp;/gi, "&"));
  } catch {
    return null;
  }
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    !isAllowedHost(url.hostname.toLowerCase())
  )
    return null;
  return url.href;
}

function safeErrorText(value) {
  return String(value ?? "")
    .replace(/https?:\/\/\S+/gi, "[URL REDACTED]")
    .replace(/\bBearer\s+[^\s,;]+/gi, "Bearer [REDACTED]")
    .replace(/([?&](?:token|api[_-]?key|secret|password)=)[^&\s]+/gi, "$1[REDACTED]");
}

function logDownloadFailure(sourceUrl, error) {
  const normalizedUrl = normalizeImageUrl(sourceUrl);
  const host = normalizedUrl ? new URL(normalizedUrl).hostname : null;
  console.warn("[avatar] image download failed", {
    host,
    errorName: error?.name || "Error",
    message: safeErrorText(error?.message),
    stack: safeErrorText(error?.stack),
  });
}

async function fetchImage(url) {
  let currentUrl = url;
  for (let redirects = 0; redirects <= 3; redirects++) {
    const response = await fetch(currentUrl, {
      headers: { "User-Agent": "Mozilla/5.0" },
      signal: AbortSignal.timeout(15000),
      redirect: "manual",
    });
    if (response.status < 300 || response.status >= 400) return response;
    const location = response.headers.get("location");
    await response.body?.cancel();
    if (!location || redirects === 3)
      throw new Error("Avatar source returned an invalid redirect.");
    currentUrl = normalizeImageUrl(new URL(location, currentUrl).href);
    if (!currentUrl) throw new Error("Avatar redirect host is not allowed.");
  }
  throw new Error("Avatar source exceeded the redirect limit.");
}

async function readImage(response) {
  const reader = response.body?.getReader();
  if (!reader) throw new Error("Avatar response had no body.");
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxAvatarBytes) {
        await reader.cancel();
        throw new Error("Avatar image exceeds the 5 MiB limit.");
      }
      chunks.push(Buffer.from(value));
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks, size);
}

async function saveImage(sourceUrl, extension, image) {
  await mkdir(avatarsDir, { recursive: true });
  const hash = createHash("sha256").update(sourceUrl).digest("hex").slice(0, 32);
  const name = `${hash}.${extension}`;
  const dest = `${avatarsDir}/${name}`;
  if (existsSync(dest)) return `/avatars/${name}`;

  const temp = `${dest}.${randomUUID()}.tmp`;
  try {
    await writeFile(temp, image, { flag: "wx" });
    try {
      await rename(temp, dest);
    } catch (error) {
      if (!existsSync(dest)) throw error;
    }
  } finally {
    await unlink(temp).catch(() => {});
  }
  return `/avatars/${name}`;
}

export async function downloadAvatar(sourceUrl) {
  const normalizedUrl = normalizeImageUrl(sourceUrl);
  if (!normalizedUrl) {
    logDownloadFailure(sourceUrl, new Error("Avatar URL is invalid or its host is not allowed."));
    return null;
  }
  try {
    const response = await fetchImage(normalizedUrl);
    const contentType = response.headers.get("content-type")?.split(";")[0].toLowerCase();
    const extension = imageExtensions[contentType];
    if (!response.ok || !extension) {
      await response.body?.cancel();
      throw new Error(
        `Avatar source returned HTTP ${response.status} with content type ${contentType || "unknown"}.`,
      );
    }
    const contentLength = Number(response.headers.get("content-length") || 0);
    if (contentLength > maxAvatarBytes) {
      await response.body?.cancel();
      throw new Error("Avatar image exceeds the 5 MiB limit.");
    }
    return await saveImage(
      normalizedUrl,
      extension,
      await readImage(response),
    );
  } catch (error) {
    logDownloadFailure(normalizedUrl, error);
    return null;
  }
}

export async function downloadFirstAvatar(sourceUrls) {
  for (const sourceUrl of sourceUrls) {
    const avatar = await downloadAvatar(sourceUrl);
    if (avatar) return avatar;
  }
  return null;
}
