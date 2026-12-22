import { fetchInfluencer } from "../modules/influencers/influencers.providers.js";
import { transaction } from "../config/database.js";
import * as repo from "../modules/influencers/influencers.repository.js";
import { ProviderError } from "../modules/social/providers.js";

let running = false;
const refreshTimeZone = "Asia/Kathmandu";

function zonedDateParts(timestamp) {
  return Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: refreshTimeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date(timestamp))
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, Number(part.value)]),
  );
}

function localMidnightToUtc(year, month, day) {
  const desired = Date.UTC(year, month - 1, day);
  let timestamp = desired;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const local = zonedDateParts(timestamp);
    const represented = Date.UTC(
      local.year,
      local.month - 1,
      local.day,
      local.hour,
      local.minute,
      local.second,
    );
    const adjustment = desired - represented;
    if (!adjustment) return timestamp;
    timestamp += adjustment;
  }
  return timestamp;
}

export function nextSaturdayMidnight(now = Date.now()) {
  const localNow = zonedDateParts(now);
  const today = Date.UTC(localNow.year, localNow.month - 1, localNow.day);
  const daysUntilSaturday = (6 - new Date(today).getUTCDay() + 7) % 7;
  const targetDate = new Date(today);
  targetDate.setUTCDate(targetDate.getUTCDate() + daysUntilSaturday);

  let target = localMidnightToUtc(
    targetDate.getUTCFullYear(),
    targetDate.getUTCMonth() + 1,
    targetDate.getUTCDate(),
  );
  if (target <= now) {
    targetDate.setUTCDate(targetDate.getUTCDate() + 7);
    target = localMidnightToUtc(
      targetDate.getUTCFullYear(),
      targetDate.getUTCMonth() + 1,
      targetDate.getUTCDate(),
    );
  }
  return target;
}

async function refreshOne(account) {
  const identifier =
    account.profile_url ||
    (account.handle
      ? `https://www.${account.provider}.com/${account.provider === "tiktok" ? "@" : ""}${account.handle}`
      : null);
  if (!identifier) return;

  let data;
  try {
    data = await fetchInfluencer(account.provider, identifier);
  } catch (e) {
    if (e instanceof ProviderError) {
      console.warn("[apify-refresh] scraper failed for", account.provider, account.handle || account.id, e.message);
      return;
    }
    throw e;
  }

  try {
    await transaction(async (db) => {
      const old = await repo.getAccount(String(account.influencer_id), account.provider, db);
      if (old) {
        await repo.replaceApiAccount(String(account.influencer_id), old.id, data, db);
      } else {
        await repo.insertAccount(String(account.influencer_id), data, db);
      }
    });
    console.info("[apify-refresh] refreshed", account.provider, account.handle || account.id);
  } catch (e) {
    if (e?.code === "ER_DUP_ENTRY" || e?.errno === 1062) {
      console.warn("[apify-refresh] duplicate skipped for", account.provider, account.handle);
      return;
    }
    throw e;
  }
}

async function tick(io) {
  if (running) return;
  running = true;
  try {
    let afterId = "0";
    let refreshed = 0;
    while (true) {
      const batch = await repo.listAutoRefreshBatch({
        apifyEnabled: Boolean(process.env.APIFY_API_TOKEN),
        youtubeEnabled: Boolean(process.env.YOUTUBE_API_KEY),
        afterId,
      });
      if (!batch.length) break;
      refreshed += batch.length;
      console.info(`[apify-refresh] refreshing batch of ${batch.length} account(s)`);
      for (const account of batch) {
        afterId = String(account.id);
        try {
          await refreshOne(account);
        } catch (e) {
          console.error("[apify-refresh] unexpected error for account", account.id, e.message);
        }
      }
    }
    if (io && refreshed) {
      io.to("admin").emit("influencer:changed");
      io.to("company").emit("influencer:changed");
    }
  } catch (e) {
    console.error("[apify-refresh] job error:", e.message);
  } finally {
    running = false;
  }
}

export function startApifyRefreshJob(io) {
  if (!process.env.APIFY_API_TOKEN && !process.env.YOUTUBE_API_KEY) {
    console.info("[apify-refresh] No social provider API keys set — auto-refresh disabled.");
    return () => {};
  }
  let stopped = false;
  let timer;
  const schedule = () => {
    const next = nextSaturdayMidnight();
    const delay = Math.max(0, next - Date.now());
    console.info(
      `[apify-refresh] next weekly refresh: ${new Intl.DateTimeFormat("en-NP", {
        dateStyle: "full",
        timeStyle: "short",
        timeZone: refreshTimeZone,
      }).format(new Date(next))} (${refreshTimeZone})`,
    );
    timer = setTimeout(async () => {
      await tick(io);
      if (!stopped) schedule();
    }, delay);
  };
  schedule();
  return () => {
    stopped = true;
    clearTimeout(timer);
  };
}
