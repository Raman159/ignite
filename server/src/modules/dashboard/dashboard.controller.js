import { ok, wrap } from "../../shared/http.js";
import * as service from "./dashboard.service.js";
export const dashboardStats = wrap(async (req, res) => {
  const result = await service.dashboardStats(req);
  return ok(res, result.data, result.status);
});
