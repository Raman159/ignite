import { ok, wrap } from "../../shared/http.js";
import * as service from "./admin.service.js";
export const listUsers = wrap(async (req, res) => {
  const result = await service.listUsers(req);
  return ok(res, result.data, result.status);
});
export const updateUser = wrap(async (req, res) => {
  const result = await service.updateUser(req);
  return ok(res, result.data, result.status);
});
export const deleteCreator = wrap(async (req, res) => {
  const result = await service.deleteCreator(req);
  return ok(res, result.data, result.status);
});
