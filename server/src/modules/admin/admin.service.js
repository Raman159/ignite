import { z } from "zod";
import { transaction } from "../../config/database.js";
import { id, fail } from "../../shared/http.js";
import { notify, emitUser, emitAdmin } from "../../socket/index.js";
import * as repo from "./admin.repository.js";
import * as schemas from "./admin.schema.js";
const body = (req, schema) => schema.parse(req.body);
const param = (req) => id.parse(req.params.id);
const pageSchema = z.coerce.number().int().min(1).max(10000).default(1);
const page = (req) => pageSchema.parse(req.query.page);
const reply = (data, status = 200) => ({
  data,
  status,
});
export async function listUsers(req) {
  const q = z.string().max(100).default("").parse(req.query.q);
  const gender = z.enum(["m", "f", "other"]).optional().parse(req.query.gender);
  const approval = z.enum(["approved", "pending"]).optional().parse(req.query.approval);
  const status = z.enum(["active", "suspended"]).optional().parse(req.query.status);
  const role = z
    .enum(["company", "ugc_creator", "admin", "super_admin"])
    .optional()
    .parse(req.query.role);
  const p = page(req);
  const hasGender = await repo.genderColumnExists();
  const genderSelect = hasGender ? "gender" : "'' AS gender";
  const conditions = ["(name LIKE ? OR email LIKE ?)"];
  const args = [`%${q}%`, `%${q}%`];
  if (gender) {
    conditions.push("gender=?");
    args.push(gender);
  }
  if (approval)
    conditions.push(
      approval === "approved" ? "approved_at IS NOT NULL" : "approved_at IS NULL",
    );
  if (status) {
    conditions.push("active=?");
    args.push(status === "active" ? 1 : 0);
  }
  if (role) {
    conditions.push("role=?");
    args.push(role);
  }
  const where = `WHERE ${
    req.user.role === "super_admin" ? "" : "role IN ('company','ugc_creator') AND "
  }${conditions.join(" AND ")}`;
  const list = await repo.listUsersQuery1(
    `SELECT id,name,email,role,${genderSelect},active,email_verified_at,approved_at,created_at FROM users ` +
      where +
      " ORDER BY id DESC LIMIT 25 OFFSET ?",
    [...args, (p - 1) * 25],
  );
  const total = await repo.listUsersQuery2(
    "SELECT COUNT(*) total FROM users " + where,
    args,
  );
  return reply({
    items: list,
    total: Number(total.total),
    page: p,
  });
}
export async function updateUser(req) {
  const b = body(req, schemas.updateUserBody);
  const uid = param(req);
  await transaction(async (db) => {
    const u = await repo.updateUserQuery1(
      [uid, req.user.role === "super_admin" ? 1 : 0],
      db,
    );
    if (!u) fail(404, "User not found.");
    if (u.role === "admin" && !b.approved)
      fail(
        400,
        "Admin approval is managed by role; suspend the account instead.",
      );
    if (b.approved && !u.email_verified_at)
      fail(409, "User must verify email first.");
    await repo.updateUserQuery2([b.approved, b.active, uid], db);
    if (!b.active) await repo.updateUserQuery3([uid], db);
    await notify(
      db,
      uid,
      "account",
      b.approved ? "Account approved" : "Account approval removed",
    );
  });
  emitUser(req, uid, "account:changed", {});
  if (!b.active || !b.approved)
    req.app
      .get("io")
      .in("user:" + uid)
      .disconnectSockets(true);
  emitAdmin(req);
  return reply(true);
}
export async function deleteCreator(req) {
  const uid = param(req);
  await transaction(async (db) => {
    const user = await repo.deleteCreatorQuery1([uid], db);
    if (!user || user.role !== "ugc_creator")
      fail(404, "UGC creator not found.");
    await repo.deleteCreatorQuery2([uid], db);
  });
  req.app.get("io").in("user:" + uid).disconnectSockets(true);
  emitAdmin(req);
  return reply(true);
}
