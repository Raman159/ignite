import { ok, wrap, id } from "../../shared/http.js";
import * as schema from "./influencers.schema.js";
import * as service from "./influencers.service.js";
const changed = (req) => {
  const io = req.app.get("io");
  io?.to("admin").emit("influencer:changed");
  io?.to("company").emit("influencer:changed");
};
export const list = wrap(async (req, res) =>
  ok(res, await service.listDirectory(schema.query.parse(req.query), req.user)),
);
export const create = wrap(async (req, res) => {
  const r = await service.createProfile(
    schema.create.parse(req.body),
    req.user.id,
  );
  changed(req);
  ok(res, r, 201);
});
export const edit = wrap(async (req, res) => {
  const r = await service.editProfile(
    id.parse(req.params.id),
    schema.update.parse(req.body),
  );
  changed(req);
  ok(res, r);
});
export const manual = wrap(async (req, res) => {
  const r = await service.manualAccount(
    id.parse(req.params.id),
    schema.account.parse(req.body),
  );
  changed(req);
  ok(res, r);
});
export const lookup = wrap(async (req, res) => {
  const r = await service.importAccount(
    schema.lookup.parse(req.body),
    req.user.id,
  );
  changed(req);
  ok(res, r, 201);
});

export const apifyImport = wrap(async (req, res) => {
  const r = await service.apifyImportAccount(
    schema.apifyLookup.parse(req.body),
    req.user.id,
  );
  changed(req);
  ok(res, r, 201);
});
export const remove = wrap(async (req, res) => {
  const r = await service.removeAccount(
    id.parse(req.params.id),
    id.parse(req.params.accountId),
  );
  changed(req);
  ok(res, r);
});

export const refresh = wrap(async (req, res) => {
  const r = await service.refreshAccount(
    id.parse(req.params.id),
    id.parse(req.params.accountId),
  );
  changed(req);
  ok(res, r);
});

export const autoRefresh = wrap(async (req, res) => {
  const enabled = schema.autoRefreshToggle.parse(req.body).enabled;
  const r = await service.toggleAutoRefresh(
    id.parse(req.params.id),
    id.parse(req.params.accountId),
    enabled,
  );
  changed(req);
  ok(res, r);
});
