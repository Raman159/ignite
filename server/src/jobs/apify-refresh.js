import { rows } from "../config/database.js";
import { fetchInfluencer } from "../modules/influencers/influencers.providers.js";
import { transaction } from "../config/database.js";
import * as repo from "../modules/influencers/influencers.repository.js";
import { ProviderError } from "../modules/social/providers.js";

let running = false;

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
    const due = await repo.listDueForRefresh();
    if (!due.length) return;
    console.info(`[apify-refresh] refreshing ${due.length} account(s)`);
    for (const account of due) {
      try {
        await refreshOne(account);
      } catch (e) {
        console.error("[apify-refresh] unexpected error for account", account.id, e.message);
      }
    }
    if (io && due.length) {
      io.to("admin").emit("influencer:changed");
      io.to("company").emit("influencer:changed");
    }
  } catch (e) {
    console.error("[apify-refresh] job error:", e.message);
  } finally {
    running = false;
  }
}

// Run every hour; actual 24h gate is enforced in the SQL query
export function startApifyRefreshJob(io) {
  if (!process.env.APIFY_API_TOKEN) {
    console.info("[apify-refresh] APIFY_API_TOKEN not set — auto-refresh disabled.");
    return () => {};
  }
  const timer = setInterval(() => tick(io), 60 * 60 * 1000);
  // Run once shortly after startup
  setTimeout(() => tick(io), 30000);
  return () => clearInterval(timer);
}
