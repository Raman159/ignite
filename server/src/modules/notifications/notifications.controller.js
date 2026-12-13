import { ok, wrap } from "../../shared/http.js";
import * as service from "./notifications.service.js";
export const listNotifications = wrap(async (req, res) => {
  const result = await service.listNotifications(req);
  return ok(res, result.data, result.status);
});
export const markNotificationsRead = wrap(async (req, res) => {
  const result = await service.markNotificationsRead(req);
  return ok(res, result.data, result.status);
});
