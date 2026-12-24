import * as repo from "./repository.js";
import { pool } from "../../config/database.js";
import { encrypt, decrypt } from "./crypto.js";
import { key, enabled, intervalMinutes, providers } from "./settings.js";
import { metrics, refreshToken, revoke, ProviderError } from "./providers.js";
import { fail, HttpError } from "../../shared/http.js";
import { fetchInfluencer } from "../influencers/influencers.providers.js";
const ctx = (uid, p, type) => `ignite:social:${uid}:${p}:${type}`;
const enc = (v, uid, p, type) => encrypt(v, key(), ctx(uid, p, type));
const dec = (v, uid, p, type) => decrypt(v, key(), ctx(uid, p, type));
const json = (v) => (typeof v === "string" ? JSON.parse(v) : v);
export const safeAccount = (a) => ({
  id: String(a.id),
  provider: a.provider,
  metrics: json(a.metrics),
  status: a.status,
  synced_at: a.synced_at,
});
export async function locked(uid, p, fn) {
  const c = await pool.getConnection();
  const name = `ignite:social:${uid}:${p}`;
  let acquired = false;
  try {
    acquired = Number((await repo.serviceQuery1([name], c)).acquired) === 1;
    if (!acquired) fail(409, "A social account operation is already running.");
    return await fn(c);
  } finally {
    try {
      if (acquired) await repo.serviceQuery2([name], c);
    } finally {
      c.release();
    }
  }
}
async function atomic(c, fn) {
  await c.beginTransaction();
  try {
    const result = await fn();
    await c.commit();
    return result;
  } catch (e) {
    await c.rollback();
    throw e;
  }
}
async function snapshot(c, id, m) {
  await repo.serviceQuery3([id, JSON.stringify(m)], c);
  await repo.serviceQuery4([id], c);
}
export function announce(io, uid) {
  io.to("user:" + uid).emit("social:metrics-updated");
  io.emit("social:discovery-updated");
}
export async function saveConnection(uid, p, result, io) {
  return locked(uid, p, async (c) => {
    const a = await repo.serviceQuery5([uid, p], c);
    const access = enc(result.access, uid, p, "access");
    const refresh = result.refresh
      ? enc(result.refresh, uid, p, "refresh")
      : a?.open_id === result.openId
        ? a.refresh_token
        : null;
    await atomic(c, async () => {
      let id = a?.id;
      if (a) {
        if (a.open_id !== result.openId) {
          await repo.serviceQuery6([id], c);
          await repo.serviceQuery7([id], c);
        }
        await repo.serviceQuery8(
          [
            result.openId,
            access,
            refresh,
            result.expires,
            JSON.stringify(result.metrics),
            id,
          ],
          c,
        );
      } else {
        const r = await repo.serviceQuery9(
          [
            uid,
            p,
            result.openId,
            access,
            refresh,
            result.expires,
            JSON.stringify(result.metrics),
          ],
          c,
        );
        id = String(r.insertId);
      }
      await snapshot(c, id, result.metrics);
    });
    announce(io, uid);
  });
}
export async function syncAccount(uid, p, io, { scheduled = false } = {}) {
  if (!enabled(p)) fail(503, "Social integration is not configured.");
  return locked(uid, p, async (c) => {
    const a = await repo.serviceQuery10([uid, p], c);
    if (!a) fail(404, "Social account not connected.");
    if (a.status === "reconnect") fail(409, "Reconnect this account first.");
    const attempted = a.attempted_at
      ? Date.parse(a.attempted_at.replace(" ", "T") + "Z")
      : 0;
    if (
      Date.now() - attempted <
      (scheduled ? intervalMinutes * 60000 : 30000)
    ) {
      if (scheduled) return null;
      fail(429, "Please wait 30 seconds between refresh attempts.");
    }
    await repo.serviceQuery11([a.id], c);
    try {
      let access = dec(a.access_token, uid, p, "access"),
        refresh = dec(a.refresh_token, uid, p, "refresh");
      const renew = async () => {
        const r = await refreshToken(p, refresh);
        access = r.access;
        refresh = r.refresh;
        await repo.serviceQuery12(
          [
            enc(access, uid, p, "access"),
            enc(refresh, uid, p, "refresh"),
            r.expires,
            a.id,
          ],
          c,
        );
      };
      let renewed = false;
      if (
        a.expires_at &&
        Date.parse(a.expires_at.replace(" ", "T") + "Z") <= Date.now() + 60000
      ) {
        await renew();
        renewed = true;
      }
      let m;
      try {
        m = await metrics(p, access, a.open_id);
      } catch (e) {
        if (e.reconnect && refresh && !renewed) {
          await renew();
          m = await metrics(p, access, a.open_id);
        } else throw e;
      }
      if (m.openId !== a.open_id)
        throw new ProviderError("Account identity changed. Reconnect.", true);
      await atomic(c, async () => {
        await repo.serviceQuery13([JSON.stringify(m), a.id], c);
        await snapshot(c, a.id, m);
      });
      announce(io, uid);
      return safeAccount(await repo.serviceQuery14([a.id], c));
    } catch (e) {
      const status = e.reconnect ? "reconnect" : "error";
      await atomic(c, async () => {
        await repo.serviceQuery15([status, a.id], c);
        await repo.serviceQuery16([a.id, status], c);
      });
      announce(io, uid);
      fail(
        e.reconnect ? 409 : 502,
        e.reconnect
          ? "Authorization expired. Reconnect your account."
          : "Social synchronization failed. Try again later.",
      );
    }
  });
}
async function fetchCreatorLinkFollowers(uid, p, url) {
  return locked(uid, p, async () => {
    const profile = await fetchInfluencer(p, url);
    await repo.creatorLinkFollowersQuery1(p, [
      profile.followers,
      uid,
      url,
    ]);
    const updatedLinks = await repo.creatorLinksQuery1([uid]);
    if (updatedLinks?.[`${p}_url`] !== url)
      fail(409, "The social profile link changed while it was refreshing. Try again.");
    return updatedLinks[`${p}_followers`];
  });
}
export async function saveCreatorLinks(uid, links, io) {
  await repo.creatorLinksQuery2([
    uid,
    links.facebook || null,
    links.instagram || null,
    links.tiktok || null,
    links.youtube || null,
  ]);
  const outcomes = await Promise.allSettled(
    providers
      .filter((provider) => links[provider])
      .map(async (provider) => ({
        provider,
        followers: await fetchCreatorLinkFollowers(
          uid,
          provider,
          links[provider],
        ),
      })),
  );
  const failures = [];
  for (const [index, outcome] of outcomes.entries()) {
    if (outcome.status === "fulfilled") continue;
    if (
      outcome.reason instanceof HttpError ||
      outcome.reason instanceof ProviderError
    ) {
      const provider = providers.filter((item) => links[item])[index];
      failures.push({ provider, message: outcome.reason.message });
      continue;
    }
    throw outcome.reason;
  }
  const updatedLinks = await repo.creatorLinksQuery1([uid]);
  announce(io, uid);
  return {
    followers: Object.fromEntries(
      providers.map((provider) => [
        provider,
        updatedLinks?.[`${provider}_followers`] ?? null,
      ]),
    ),
    failures,
  };
}
export async function disconnect(uid, p, io) {
  return locked(uid, p, async (c) => {
    await repo.serviceQuery17([uid, p], c);
    const a = await repo.serviceQuery18([uid, p], c);
    if (!a)
      return {
        revoked: false,
      };
    let revoked = false; // Meta permissions may be shared; do not revoke the entire Meta grant.
    if (["tiktok", "youtube"].includes(p) && enabled(p)) {
      try {
        await revoke(
          p,
          dec(a.access_token, uid, p, "access"),
          dec(a.refresh_token, uid, p, "refresh"),
        );
        revoked = true;
      } catch {}
    }
    await repo.serviceQuery19([a.id], c);
    announce(io, uid);
    return {
      revoked,
    };
  });
}
