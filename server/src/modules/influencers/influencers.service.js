import { transaction } from "../../config/database.js";
import { adminRole } from "../../utils/domain.js";
import { fail } from "../../shared/http.js";
import * as repo from "./influencers.repository.js";
import { fetchInfluencer } from "./influencers.providers.js";
import { ProviderError } from "../social/providers.js";
import {
  fetchInstagramVideos,
  fetchRecentInstagramPosts,
  fetchTikTokVideos,
  fetchRecentTikTokPosts,
} from "./apify.js";
import { fetchRecentYoutubeVideos } from "./youtube-content.js";
export const listDirectory = (q, user) => repo.list(q, adminRole(user.role));
const contentFetchers = {
  instagram: fetchRecentInstagramPosts,
  tiktok: fetchRecentTikTokPosts,
  youtube: fetchRecentYoutubeVideos,
};
const videoFetchers = {
  instagram: fetchInstagramVideos,
  tiktok: fetchTikTokVideos,
};
const videoRefreshIntervalMs = 24 * 60 * 60 * 1000;
const pendingVideoFetches = new Map();
function contentIdentifier(account) {
  if (account.profile_url) return account.profile_url;
  if (account.provider === "youtube" && account.external_id)
    return `https://www.youtube.com/channel/${account.external_id}`;
  if (account.handle) {
    const handle = account.handle.replace(/^@/, "");
    return account.provider === "tiktok"
      ? `https://www.tiktok.com/@${handle}`
      : `https://www.instagram.com/${handle}/`;
  }
  return null;
}
function parseDatabaseDate(value) {
  if (!value) return NaN;
  const text = value instanceof Date ? value.toISOString() : String(value);
  const date = new Date(text.includes("T") ? text : `${text.replace(" ", "T")}Z`);
  return date.getTime();
}
function isVideoSyncStale(sync) {
  const attemptedAt = parseDatabaseDate(sync?.last_attempted_at);
  return !Number.isFinite(attemptedAt) ||
    Date.now() - attemptedAt >= videoRefreshIntervalMs;
}
async function getVideoProfile(id, user) {
  const profile = await repo.getWorkSources(id, adminRole(user.role));
  if (!profile) fail(404, "Influencer not found.");
  return profile;
}
async function fetchVideoSource(influencerId, provider, identifier) {
  let videos;
  try {
    videos = await videoFetchers[provider](identifier);
  } catch (error) {
    const message = error?.status
      ? error.message
      : `Could not load ${provider} videos.`;
    console.warn("[influencer-videos] provider request failed", {
      provider,
      errorName: error?.name || "Error",
    });
    await transaction((db) =>
      repo.markVideoSync(
        influencerId,
        provider,
        identifier,
        message.slice(0, 500),
        db,
      ),
    );
    return { platform: provider, message };
  }
  await transaction(async (db) => {
    await repo.upsertVideos(influencerId, videos, db);
    await repo.markVideoSync(influencerId, provider, identifier, null, db);
  });
  return null;
}
function refreshVideoSource(influencerId, provider, identifier) {
  const key = `${influencerId}:${provider}`;
  const pending = pendingVideoFetches.get(key);
  if (pending) return pending;
  const task = fetchVideoSource(influencerId, provider, identifier).finally(() => {
    if (pendingVideoFetches.get(key) === task)
      pendingVideoFetches.delete(key);
  });
  pendingVideoFetches.set(key, task);
  return task;
}
function videoSources(profile) {
  return profile.accounts
    .filter((account) => videoFetchers[account.provider])
    .map((account) => ({
      provider: account.provider,
      identifier: contentIdentifier(account),
    }))
    .filter((account) => account.identifier);
}
function isVideoSyncStaleForSource(sync, sourceUrl) {
  return sync?.source_url !== sourceUrl || isVideoSyncStale(sync);
}
async function videoData(influencerId, sources) {
  const sourceUrls = sources.map(({ identifier }) => identifier);
  const [items, syncs] = await Promise.all([
    repo.listVideos(influencerId, Object.keys(videoFetchers)),
    repo.listVideoSyncs(influencerId),
  ]);
  const currentSyncs = syncs.filter((sync) => sourceUrls.includes(sync.source_url));
  return {
    items,
    syncs: currentSyncs,
    failures: currentSyncs
      .filter((sync) => sync.last_error)
      .map(({ platform, last_error }) => ({
        platform,
        message: last_error,
      })),
  };
}
export async function listInfluencerVideos(id, user) {
  const profile = await getVideoProfile(id, user);
  const sources = videoSources(profile);
  const syncs = await repo.listVideoSyncs(id);
  const syncByPlatform = new Map(syncs.map((sync) => [sync.platform, sync]));
  const staleSources = sources.filter(({ provider, identifier }) =>
    isVideoSyncStaleForSource(syncByPlatform.get(provider), identifier),
  );
  await Promise.all(
    staleSources.map(({ provider, identifier }) =>
      refreshVideoSource(id, provider, identifier),
    ),
  );
  return videoData(id, sources);
}
export async function refreshInfluencerVideos(id, user) {
  const profile = await getVideoProfile(id, user);
  const sources = videoSources(profile);
  await Promise.all(
    sources.map(({ provider, identifier }) =>
      refreshVideoSource(id, provider, identifier),
    ),
  );
  return videoData(id, sources);
}
export async function recentWork(id, user) {
  const profile = await repo.getWorkSources(id, adminRole(user.role));
  if (!profile) fail(404, "Influencer not found.");
  const sources = profile.accounts
    .map((account) => ({
      provider: account.provider,
      identifier: contentIdentifier(account),
    }))
    .filter((account) => account.identifier && contentFetchers[account.provider]);
  const fetched = await Promise.all(
    sources.map(async ({ provider, identifier }) => {
      try {
        return { items: await contentFetchers[provider](identifier), failure: null };
      } catch (error) {
        console.warn("[influencer-work] provider request failed", {
          provider,
          errorName: error?.name || "Error",
        });
        return {
          items: [],
          failure: {
            provider,
            message: error?.status
              ? error.message
              : `Could not load ${provider} content.`,
          },
        };
      }
    }),
  );
  const items = fetched.flatMap((result) => result.items);
  items.sort((a, b) => {
    const dateA = a.published_at ? new Date(a.published_at).getTime() : NaN;
    const dateB = b.published_at ? new Date(b.published_at).getTime() : NaN;
    if (Number.isFinite(dateA) && Number.isFinite(dateB)) return dateB - dateA;
    if (Number.isFinite(dateA)) return -1;
    if (Number.isFinite(dateB)) return 1;
    return 0;
  });
  return {
    items: items.slice(0, 3),
    failures: fetched.map((result) => result.failure).filter(Boolean),
  };
}
async function saveAccount(profileId, a, db) {
  if (!(await repo.lockProfile(profileId, db)))
    fail(404, "Influencer not found.");
  const old = await repo.getAccount(profileId, a.provider, db);
  a.display_name = a.name ?? old?.display_name ?? a.display_name ?? null;
  if (a.source === "api") {
    if (a.followers == null || a.followers === "" || a.followers === "0")
      a.followers = old?.followers ?? null;
    if (!a.profile_image_url)
      a.profile_image_url = old?.profile_image_url ?? null;
  }
  if (old) {
    if (a.source === "manual" && old.source === "api")
      fail(
        409,
        "API-linked account: refresh through API or remove it before replacing manually.",
      );
    if (old.external_id && a.external_id && old.external_id !== a.external_id)
      fail(
        409,
        "A different social account already exists for this platform. Remove it before replacing.",
      );
    if (
      old.source === "manual" &&
      a.source === "api" &&
      old.handle &&
      a.handle &&
      old.handle !== a.handle
    )
      fail(
        409,
        "Imported username differs from manual record. Check the account first.",
      );
    const result = a.source === "api"
      ? await repo.replaceApiAccount(profileId, old.id, a, db)
      : await repo.updateAccount(old.id, a, db);
    if (a.provider === "youtube")
      console.info("YouTube influencer import", {
        channelId: a.external_id,
        previousSubscribers: old.followers,
        fetchedSubscribers: a.followers,
        databaseUpdate: { affectedRows: result?.affectedRows ?? null },
        importedAt: new Date().toISOString(),
      });
  } else {
    await repo.insertAccount(profileId, a, db);
    if (a.provider === "youtube")
      console.info("YouTube influencer import", {
        channelId: a.external_id,
        previousSubscribers: null,
        fetchedSubscribers: a.followers,
        databaseUpdate: "insert",
        importedAt: new Date().toISOString(),
      });
  }
}
function accountFetchFailure(profileId, provider, error) {
  console.warn("[influencer-profile] automatic profile fetch failed", {
    provider,
    errorName: error?.name || "Error",
  });
  return {
    accountId: `${profileId}:${provider}`,
    provider,
    message:
      error?.status || error instanceof ProviderError
        ? error.message
        : `Could not fetch ${provider} profile details.`,
  };
}
async function fetchAndSaveLinkedAccount(profileId, provider, identifier) {
  let account;
  try {
    account = await fetchInfluencer(provider, identifier);
  } catch (error) {
    return { failure: accountFetchFailure(profileId, provider, error) };
  }
  try {
    await transaction((db) => saveAccount(profileId, account, db));
  } catch (error) {
    if (error?.status)
      return { failure: accountFetchFailure(profileId, provider, error) };
    if (error?.code === "ER_DUP_ENTRY" || error?.errno === 1062) {
      return {
        failure: {
          accountId: `${profileId}:${provider}`,
          provider,
          message: "This social account is already linked to another influencer.",
        },
      };
    }
    throw error;
  }
  return { account: await repo.getAccount(profileId, provider) };
}
export async function fetchLinkedAccounts(profileId, links) {
  const results = await Promise.all(
    links.map(({ provider, profile_url }) =>
      fetchAndSaveLinkedAccount(profileId, provider, profile_url),
    ),
  );
  return {
    accounts: results.map((result) => result.account).filter(Boolean),
    failures: results.map((result) => result.failure).filter(Boolean),
  };
}
export const createProfile = async (v, uid) => {
  const { id } = await transaction(async (db) => {
    const r = await repo.insertProfile(v, uid, db);
    const id = String(r.insertId);
    if (v.account)
      await saveAccount(id, { ...v.account, source: "manual" }, db);
    for (const account of v.accounts || [])
      if (account.profile_url)
        await saveAccount(id, { ...account, source: "manual" }, db);
    return { id };
  });
  const links = [
    ...(v.account?.profile_url ? [v.account] : []),
    ...(v.accounts || []).filter((account) => account.profile_url),
  ];
  return { id, ...(await fetchLinkedAccounts(id, links)) };
};
export const editProfile = async (id, v) => {
  const linksToFetch = await transaction(async (db) => {
    if (!(await repo.lockProfile(id, db))) fail(404, "Influencer not found.");
    await repo.updateProfile(id, v, db);
    const links = [];
    for (const account of v.accounts || []) {
      const old = await repo.getAccount(id, account.provider, db);
      if (old) {
        if (account.profile_url) {
          if (
            old.profile_url !== account.profile_url ||
            (old.source === "manual" && !old.fetched_at)
          )
            links.push(account);
          await repo.setAccountProfileUrl(old.id, account.profile_url, db);
        } else if (old.source === "manual") {
          await repo.removeManualAccount(old.id, db);
        } else {
          await repo.setAccountProfileUrl(old.id, null, db);
        }
      } else if (account.profile_url) {
        await repo.insertAccount(
          id,
          { ...account, source: "manual" },
          db,
        );
        links.push(account);
      }
    }
    return links;
  });
  return { id, ...(await fetchLinkedAccounts(id, linksToFetch)) };
};
export async function removeProfile(id) {
  const result = await repo.deleteProfile(id);
  if (!result.affectedRows) fail(404, "Influencer not found.");
  return { id };
}
export const manualAccount = async (id, a) => {
  await transaction(async (db) => {
    await saveAccount(id, { ...a, source: "manual" }, db);
  });
  if (!a.profile_url)
    return {
      id,
      accounts: [await repo.getAccount(id, a.provider)],
      failures: [],
    };
  return { id, ...(await fetchLinkedAccounts(id, [a])) };
};
export async function importAccount(v, uid) {
  let a;
  try {
    a = await fetchInfluencer(v.provider, v.identifier);
  } catch (e) {
    if (e instanceof ProviderError)
      fail(
        502,
        "Provider refused lookup or is unavailable. Check credentials, permissions and identifier.",
      );
    throw e;
  }
  try {
    return await transaction(async (db) => {
      const id =
        v.influencerId ||
        String((await repo.insertProfile({ name: a.name }, uid, db)).insertId);
      await saveAccount(id, a, db);
      return {
        id,
        account: await repo.getAccount(id, a.provider, db),
      };
    });
  } catch (e) {
    if (e?.code === "ER_DUP_ENTRY" || e?.errno === 1062)
      fail(409, "This social account is already linked to another influencer.");
    throw e;
  }
}
export async function apifyImportAccount(v, uid) {
  const { detectPlatform } = await import("./apify.js");
  const platform = detectPlatform(v.identifier);
  if (!platform) fail(400, "Could not detect platform from URL. Provide a TikTok, Instagram or Facebook URL.");
  return importAccount({ provider: platform, identifier: v.identifier, influencerId: v.influencerId }, uid);
}

export async function removeAccount(id, accountId) {
  const r = await repo.deleteAccount(id, accountId);
  if (!r.affectedRows) fail(404, "Social account not found.");
  return { id };
}

export async function refreshAccount(influencerId, accountId) {
  const account = await repo.getAccountById(accountId);
  if (!account || String(account.influencer_id) !== String(influencerId))
    fail(404, "Social account not found.");
  if (!["facebook", "instagram", "tiktok", "youtube"].includes(account.provider))
    fail(400, "Unsupported social platform.");
  const identifier =
    account.profile_url ||
    (account.provider === "youtube"
      ? account.external_id
        ? `https://www.youtube.com/channel/${account.external_id}`
        : account.handle
          ? `https://www.youtube.com/@${account.handle.replace(/^@/, "")}`
          : null
      : account.handle
        ? `https://www.${account.provider}.com/${account.provider === "tiktok" ? "@" : ""}${account.handle}`
        : null);
  if (!identifier) fail(400, "No profile URL or handle available to refresh.");
  let a;
  try {
    a = await fetchInfluencer(account.provider, identifier);
  } catch (e) {
    if (e instanceof ProviderError)
      fail(502, "Social platform refresh failed. Try again later.");
    throw e;
  }
  try {
    const updatedAccount = await transaction(async (db) => {
      await saveAccount(String(influencerId), a, db);
      return repo.getAccount(String(influencerId), account.provider, db);
    });
    return { id: influencerId, account: updatedAccount };
  } catch (e) {
    if (e?.code === "ER_DUP_ENTRY" || e?.errno === 1062)
      fail(409, "This social account is already linked to another influencer.");
    throw e;
  }
}

async function refreshAccounts(accounts) {
  const failures = [];
  const updatedAccounts = [];
  const results = await Promise.all(
    accounts.map(async (account) => {
      try {
        const result = await refreshAccount(account.influencer_id, account.id);
        return { account: result.account, failure: null };
      } catch (error) {
        return {
          account: null,
          failure: {
            accountId: String(account.id),
            influencer: account.influencer_name,
            provider: account.provider,
            message: error.status
              ? error.message
              : "Account refresh failed due to a server error.",
          },
        };
      }
    }),
  );
  let refreshed = 0;
  for (const result of results) {
    if (result.account) {
      updatedAccounts.push(result.account);
      refreshed += 1;
    }
    if (result.failure) failures.push(result.failure);
  }
  return {
    refreshed,
    failed: failures.length,
    failures,
    accounts: updatedAccounts,
  };
}

export const refreshProfileAccounts = async (influencerId) =>
  refreshAccounts(await repo.listAccountsForInfluencer(influencerId));

export const refreshAllAccounts = async () =>
  refreshAccounts(await repo.listRefreshableAccounts());

export async function toggleProfileAutoRefresh(influencerId, enabled) {
  const result = await repo.setProfileAutoRefresh(influencerId, enabled);
  return {
    id: influencerId,
    enabled,
    accounts: result.affectedRows,
  };
}

export async function toggleAutoRefresh(influencerId, accountId, enabled) {
  const account = await repo.getAccountById(accountId);
  if (!account || String(account.influencer_id) !== String(influencerId))
    fail(404, "Social account not found.");
  await repo.setAutoRefresh(accountId, enabled);
  return { id: influencerId, accountId, auto_refresh_enabled: enabled };
}
