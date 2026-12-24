import { showErrorToast, showToast } from "../utils/toast.js";

const isLocalhost =
  typeof window !== "undefined" &&
  ["localhost", "127.0.0.1"].includes(window.location.hostname);
export const API_ORIGIN = (
  isLocalhost ? "" : import.meta.env.VITE_API_URL || ""
).replace(/\/+$/, "");

export function resolveMediaUrl(url) {
  return typeof url === "string" && url.startsWith("/") && !url.startsWith("//")
    ? `${API_ORIGIN}${url}`
    : url;
}

export async function api(path, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const isLogout = path.split("?")[0] === "/auth/logout";
  let res;
  try {
    res = await fetch(`${API_ORIGIN}/api/v1${path}`, {
      credentials: "include",
      ...options,
      headers: {
        "Content-Type": "application/json",
        "X-Ignite-Request": "1",
        ...options.headers,
      },
      ...(options.body !== undefined
        ? { body: JSON.stringify(options.body) }
        : {}),
    });
  } catch (error) {
    showErrorToast(error);
    throw error;
  }
  let json;
  try {
    json = await res.json();
  } catch {
    const error = new Error(
      "Server unavailable or returned an invalid response.",
    );
    showErrorToast(error);
    throw error;
  }
  if (!res.ok) {
    const e = new Error(json.error || "Request failed");
    e.status = res.status;
    if (!isLogout || res.status !== 401) showErrorToast(e);
    throw e;
  }
  if (
    !isLogout &&
    method !== "GET" &&
    !/^\/conversations\/[^/]+\/read$/.test(path.split("?")[0])
  )
    showToast("success", "Action completed successfully.");
  return json.data;
}
export const post = (path, body = {}) => api(path, { method: "POST", body });
export const patch = (path, body) => api(path, { method: "PATCH", body });
