import { transaction } from "../../config/database.js";
import { adminRole } from "../../utils/domain.js";
import { fail } from "../../shared/http.js";
import * as repo from "./influencers.repository.js";
import { fetchInfluencer } from "./influencers.providers.js";
import { ProviderError } from "../social/providers.js";
export const listDirectory = (q, user) => repo.list(q, adminRole(user.role));
async function saveAccount(profileId, a, db) {
  if (!(await repo.lockProfile(profileId, db)))
    fail(404, "Influencer not found.");
  const old = await repo.getAccount(profileId, a.provider, db);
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
export const createProfile = (v, uid) =>
  transaction(async (db) => {
    const r = await repo.insertProfile(v, uid, db);
    const id = String(r.insertId);
    if (v.account)
      await saveAccount(id, { ...v.account, source: "manual" }, db);
    return { id };
  });
export const editProfile = (id, v) =>
  transaction(async (db) => {
    if (!(await repo.lockProfile(id, db))) fail(404, "Influencer not found.");
    await repo.updateProfile(id, v, db);
    return { id };
  });
export const manualAccount = (id, a) =>
  transaction(async (db) => {
    await saveAccount(id, { ...a, source: "manual" }, db);
    return { id };
  });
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
      return { id };
    });
  } catch (e) {
    if (e?.code === "ER_DUP_ENTRY" || e?.errno === 1062)
      fail(409, "This social account is already linked to another influencer.");
    throw e;
  }
}
export async function removeAccount(id, accountId) {
  const r = await repo.deleteAccount(id, accountId);
  if (!r.affectedRows) fail(404, "Social account not found.");
  return { id };
}
