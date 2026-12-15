const API_KEY = process.env.YOUTUBE_API_KEY;
const BASE = "https://www.googleapis.com/youtube/v3";

function parseUrl(input) {
  let raw = input.trim();
  if (!raw.startsWith("http")) raw = "https://" + raw;
  let url;
  try { url = new URL(raw); } catch { return null; }
  if (!["www.youtube.com", "youtube.com", "youtu.be"].includes(url.hostname)) return null;
  const p = url.pathname.replace(/\/$/, "");
  const handle = p.match(/^\/@([\w.-]+)$/);
  if (handle) return { type: "handle", value: handle[1] };
  const channel = p.match(/^\/channel\/([\w-]+)$/);
  if (channel) return { type: "id", value: channel[1] };
  const named = p.match(/^\/(?:c|user)\/([\w.-]+)$/);
  if (named) return { type: "search", value: named[1] };
  return null;
}

async function ytFetch(path) {
  const res = await fetch(`${BASE}${path}`, { cache: "no-store" });
  const json = await res.json();
  if (!res.ok) {
    const err = new Error(json?.error?.message || "YouTube API error");
    err.status = json?.error?.code || res.status;
    throw err;
  }
  return json;
}

async function resolveChannelId(parsed) {
  if (parsed.type === "id") return parsed.value;
  if (parsed.type === "handle") {
    const data = await ytFetch(
      `/channels?part=id&forHandle=${encodeURIComponent("@" + parsed.value)}&key=${API_KEY}`
    );
    if (data.items?.length) return data.items[0].id;
  }
  const data = await ytFetch(
    `/search?part=snippet&type=channel&q=${encodeURIComponent(parsed.value)}&maxResults=1&key=${API_KEY}`
  );
  if (data.items?.length) return data.items[0].snippet.channelId;
  return null;
}

export async function lookupChannel(req, res) {
  if (!API_KEY) return res.status(503).json({ error: "YouTube API key not configured." });
  const { url } = req.body;
  if (!url || typeof url !== "string")
    return res.status(400).json({ error: "Provide a YouTube channel URL." });
  const parsed = parseUrl(url);
  if (!parsed) return res.status(400).json({ error: "Invalid or unsupported YouTube URL." });

  let channelId;
  try {
    channelId = await resolveChannelId(parsed);
  } catch (e) {
    if (e.status === 403) return res.status(403).json({ error: "YouTube API quota exceeded or key invalid." });
    return res.status(502).json({ error: e.message });
  }
  if (!channelId) return res.status(404).json({ error: "Channel not found." });

  let data;
  try {
    data = await ytFetch(`/channels?part=snippet,statistics&id=${channelId}&key=${API_KEY}`);
  } catch (e) {
    if (e.status === 403) return res.status(403).json({ error: "YouTube API quota exceeded or key invalid." });
    return res.status(502).json({ error: e.message });
  }
  if (!data.items?.length)
    return res.status(404).json({ error: "Channel not found or statistics are private." });

  const ch = data.items[0];
  res.json({
    data: {
      id: ch.id,
      name: ch.snippet.title,
      handle: ch.snippet.customUrl || null,
      description: ch.snippet.description,
      thumbnail:
        ch.snippet.thumbnails?.high?.url ||
        ch.snippet.thumbnails?.medium?.url ||
        ch.snippet.thumbnails?.default?.url ||
        null,
      created_at: ch.snippet.publishedAt,
      subscribers: ch.statistics.hiddenSubscriberCount ? null : ch.statistics.subscriberCount,
      views: ch.statistics.viewCount,
      videos: ch.statistics.videoCount,
    },
  });
}
