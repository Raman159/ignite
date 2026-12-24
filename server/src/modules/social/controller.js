import * as repo from "./repository.js";
import * as schemas from "./schema.js";
import { z } from "zod";
import { sessionUser } from "../../auth/service.js";
import { config } from "../../config/env.js";
import { transaction } from "../../config/database.js";
import { ok, fail, wrap } from "../../shared/http.js";
import { canUse } from "../../utils/domain.js";
import { providers, enabled } from "./settings.js";
import { randomState, hashState } from "./crypto.js";
import { authorization, exchange, ProviderError } from "./providers.js";
import {
  safeAccount,
  saveConnection,
  syncAccount,
  disconnect,
  saveCreatorLinks as saveLinks,
} from "./service.js";
const provider = (req) => z.enum(providers).parse(req.params.provider);
export const listAccounts = wrap(async (req, res) => {
  const accounts = await repo.controllerQuery1([req.user.id]);
  ok(res, {
    providers: providers.map((p) => ({
      provider: p,
      configured: enabled(p),
      account: accounts.find((a) => a.provider === p)
        ? safeAccount(accounts.find((a) => a.provider === p))
        : null,
    })),
  });
});
export const getCreatorLinks = wrap(async (req, res) => {
  const links = await repo.creatorLinksQuery1([req.user.id]);
  ok(res, {
    facebook: links?.facebook_url || "",
    instagram: links?.instagram_url || "",
    tiktok: links?.tiktok_url || "",
    youtube: links?.youtube_url || "",
    facebook_followers: links?.facebook_followers ?? null,
    instagram_followers: links?.instagram_followers ?? null,
    tiktok_followers: links?.tiktok_followers ?? null,
    youtube_followers: links?.youtube_followers ?? null,
  });
});
export const saveCreatorLinks = wrap(async (req, res) => {
  const links = schemas.creatorSocialLinksBody.parse(req.body);
  ok(res, await saveLinks(req.user.id, links, req.app.get("io")));
});
export const connect = wrap(async (req, res) => {
  const p = provider(req);
  if (!enabled(p))
    fail(503, "Configure provider credentials and APP_ENCRYPTION_KEY first.");
  const business = schemas.controllerInput1.parse(req.body || {}).business;
  const state = randomState(),
    verifier = p === "youtube" ? randomState() : null;
  await repo.controllerQuery2([
    hashState(state),
    req.user.id,
    req.user.session_id,
    p,
    verifier,
  ]);
  ok(res, {
    url: authorization(p, state, verifier, business),
  });
});
export const refresh = wrap(async (req, res) =>
  ok(res, await syncAccount(req.user.id, provider(req), req.app.get("io"))),
);
export const disconnectAccount = wrap(async (req, res) =>
  ok(res, await disconnect(req.user.id, provider(req), req.app.get("io"))),
);
export const history = wrap(async (req, res) => {
  const p = provider(req);
  const data = await repo.controllerQuery3([req.user.id, p]);
  ok(
    res,
    data.map((x) => ({
      ...x,
      metrics:
        typeof x.metrics === "string" ? JSON.parse(x.metrics) : x.metrics,
    })),
  );
});
export const callback = async (req, res) => {
  res.set("Cache-Control", "no-store");
  res.set("Referrer-Policy", "no-referrer");
  const dest = new URL("/app/social", config.origin);
  let p;
  try {
    p = provider(req);
    dest.searchParams.set("provider", p);
    const u = await sessionUser(req.cookies.ignite_session);
    if (!canUse(u) || u.role !== "ugc_creator")
      throw new ProviderError(
        "Sign in with the same approved creator account.",
      );
    const state = z
      .string()
      .regex(/^[A-Za-z0-9_-]{43}$/)
      .parse(req.query.state);
    const saved = await transaction(async (c) => {
      const s = await repo.controllerQuery4(
        [hashState(state), p, u.id, u.session_id],
        c,
      );
      if (!s)
        throw new ProviderError(
          "Invalid or expired authorization. Try connecting again.",
        );
      await repo.controllerQuery5([hashState(state)], c);
      return s;
    });
    if (req.query.error)
      throw new ProviderError("Authorization was denied or cancelled.");
    const code = z.string().min(1).max(4096).parse(req.query.code);
    if (!enabled(p))
      throw new ProviderError("Provider credentials are not configured.");
    const result = await exchange(p, code, saved.verifier);
    const fresh = await sessionUser(req.cookies.ignite_session);
    if (
      !canUse(fresh) ||
      fresh.role !== "ugc_creator" ||
      fresh.session_id !== u.session_id
    )
      throw new ProviderError("Your session changed. Connect again.");
    await saveConnection(u.id, p, result, req.app.get("io"));
    dest.searchParams.set("result", "connected");
  } catch (e) {
    dest.searchParams.set("result", "error");
    dest.searchParams.set(
      "message",
      e instanceof ProviderError
        ? e.message
        : e.code === "ER_DUP_ENTRY"
          ? "This social account is already connected to another Ignite creator."
          : "Connection failed. Check configuration and try again.",
    );
  }
  res.redirect(303, dest.href);
};
