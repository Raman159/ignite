import { z } from "zod";
import { id } from "../../shared/http.js";
import { emitUser } from "../../socket/index.js";
import * as repo from "./notifications.repository.js";
const body = (req, schema) => schema.parse(req.body);
const param = (req) => id.parse(req.params.id);
const pageSchema = z.coerce.number().int().min(1).max(10000).default(1);
const page = (req) => pageSchema.parse(req.query.page);
const reply = (data, status = 200) => ({
  data,
  status,
});
export async function listNotifications(req) {
  return reply(await repo.listNotificationsQuery1([req.user.id]));
}
export async function unreadNotifications(req) {
  const [result] = await repo.unreadNotificationsQuery1([req.user.id]);
  return reply({ count: Number(result.count) });
}
export async function markNotificationsRead(req) {
  await repo.markNotificationsReadQuery1([req.user.id]);
  emitUser(req, req.user.id, "notification:new", {});
  return reply(true);
}
