import { ok, wrap } from "../../shared/http.js";
import * as service from "./support.service.js";
export const listSupport = wrap(async (req, res) => {
  const result = await service.listSupport(req);
  return ok(res, result.data, result.status);
});
export const createSupport = wrap(async (req, res) => {
  const result = await service.createSupport(req);
  return ok(res, result.data, result.status);
});
export const updateSupport = wrap(async (req, res) => {
  const result = await service.updateSupport(req);
  return ok(res, result.data, result.status);
});
