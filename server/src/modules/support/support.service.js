import { z } from "zod";
import { transaction } from "../../config/database.js";
import { adminRole } from "../../utils/domain.js";
import { id, fail } from "../../shared/http.js";
import { notify, notifyAdmins, emitUser, emitAdmin } from "../../socket/index.js";
import * as repo from "./support.repository.js";
import * as schemas from "./support.schema.js";
const body = (req, schema) => schema.parse(req.body);
const param = (req) => id.parse(req.params.id);
const pageSchema = z.coerce.number().int().min(1).max(10000).default(1);
const page = (req) => pageSchema.parse(req.query.page);
const reply = (data, status = 200) => ({
  data,
  status,
});
export async function listSupport(req) {
  return reply(
    await repo.listSupportQuery1(
      "SELECT t.*,u.name FROM support_tickets t JOIN users u ON u.id=t.user_id " +
        (adminRole(req.user.role) ? "" : "WHERE t.user_id=? ") +
        "ORDER BY t.id DESC LIMIT 100",
      adminRole(req.user.role) ? [] : [req.user.id],
    ),
  );
}
export async function createSupport(req) {
  const b = body(req, schemas.createSupportBody);
  await transaction(async (db) => {
    const result = await repo.createSupportQuery1(
      [req.user.id, b.subject, b.message],
      db,
    );
    await notifyAdmins(
      db,
      "support",
      `New support ticket from ${req.user.name}: ${b.subject}`,
      result.insertId,
    );
  });
  emitAdmin(req);
  return reply(true, 201);
}
export async function updateSupport(req) {
  const { status } = body(req, schemas.updateSupportBody);
  const t = await transaction(async (db) => {
    const t = await repo.updateSupportQuery1([param(req)], db);
    if (!t) fail(404, "Ticket not found.");
    await repo.updateSupportQuery2([status, t.id], db);
    await notify(db, t.user_id, "support", "Support ticket " + status, t.id);
    return t;
  });
  emitUser(req, t.user_id, "support:changed", {});
  emitUser(req, t.user_id, "notification:new", {});
  return reply(true);
}
