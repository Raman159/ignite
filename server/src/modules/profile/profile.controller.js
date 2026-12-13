import { ok, wrap } from "../../shared/http.js";
import * as service from "./profile.service.js";
export const updateProfile = wrap(async (req, res) => {
  const result = await service.updateProfile(req);
  return ok(res, result.data, result.status);
});
export const profileIndustries = wrap(async (req, res) => {
  const result = await service.profileIndustries(req);
  return ok(res, result.data, result.status);
});
