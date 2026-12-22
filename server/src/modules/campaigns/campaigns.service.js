import { z } from "zod";
import { transaction } from "../../config/database.js";
import { adminRole, canTransition, sameId } from "../../utils/domain.js";
import { id, fail } from "../../shared/http.js";
import { notify, emitUser, emitAdmin } from "../../socket/index.js";
import * as repo from "./campaigns.repository.js";
import * as schemas from "./campaigns.schema.js";
const body = (req, schema) => schema.parse(req.body);
const param = (req) => id.parse(req.params.id);
const pageSchema = z.coerce.number().int().min(1).max(10000).default(1);
const page = (req) => pageSchema.parse(req.query.page);
const reply = (data, status = 200) => ({
  data,
  status,
});
export async function listCampaigns(req) {
  const u = req.user;
  return reply(
    await repo.listCampaignsQuery1(
      "SELECT c.*,u.name brand_name FROM campaigns c JOIN users u ON u.id=c.brand_id " +
        (adminRole(u.role)
          ? ""
          : u.role === "company"
            ? "WHERE c.brand_id=?"
            : "WHERE c.status NOT IN ('completed','cancelled') AND ((c.status='published' AND c.deadline>=UTC_DATE()) OR EXISTS(SELECT 1 FROM campaign_applications a WHERE a.campaign_id=c.id AND a.creator_id=?))") +
        " ORDER BY c.id DESC LIMIT 100",
      adminRole(u.role) ? [] : [u.id],
    ),
  );
}
export async function createCampaign(req) {
  const b = body(req, schemas.createCampaignBody);
  const r = await repo.createCampaignQuery1([
    req.user.id,
    b.title,
    b.description,
    b.budget,
    b.deadline,
  ]);
  emitAdmin(req);
  return reply(
    {
      id: String(r.insertId),
    },
    201,
  );
}
export async function updateCampaign(req) {
  const { status } = body(req, schemas.updateCampaignBody);
  const result = await transaction(async (db) => {
    const c = await repo.updateCampaignQuery1([param(req), req.user.id], db);
    if (!c) fail(404, "Campaign not found.");
    if (!canTransition(c.status, status))
      fail(409, "Invalid status transition.");
    await repo.updateCampaignQuery2([status, c.id], db);
    const recipients =
      status === "published"
        ? await repo.campaignRecipientsQuery1([], db)
        : status === "completed" || status === "cancelled"
          ? await repo.campaignRecipientsQuery2([c.id], db)
          : [];
    for (const recipient of recipients)
      await notify(
        db,
        recipient.id,
        "campaign",
        status === "published"
          ? `New campaign: ${c.title} has been published.`
          : `Campaign "${c.title}" is ${status}.`,
        c.id,
      );
    return recipients;
  });
  req.app.get("io").emit("campaign:changed", {});
  for (const recipient of result)
    emitUser(req, recipient.id, "notification:new", {});
  emitAdmin(req);
  return reply(true);
}
export async function applyToCampaign(req) {
  const { pitch } = body(req, schemas.applyToCampaignBody);
  const c = await transaction(async (db) => {
    const c = await repo.applyToCampaignQuery1([param(req)], db);
    if (!c) fail(404, "Campaign closed.");
    await repo.applyToCampaignQuery2([c.id, req.user.id, pitch], db);
    await notify(
      db,
      c.brand_id,
      "campaign",
      "New application from " + req.user.name,
      c.id,
    );
    return c;
  });
  emitUser(req, c.brand_id, "campaign:changed", {});
  emitUser(req, c.brand_id, "notification:new", {});
  return reply(true, 201);
}
export async function listApplications(req) {
  const c = await repo.listApplicationsQuery1([param(req)]);
  if (!c) fail(404, "Campaign not found.");
  const u = req.user;
  if (u.role === "ugc_creator")
    return reply(await repo.listApplicationsQuery2([c.id, u.id]));
  if (!adminRole(u.role) && !sameId(c.brand_id, u.id))
    fail(404, "Campaign not found.");
  return reply(await repo.listApplicationsQuery3([c.id]));
}
export async function answerApplication(req) {
  const { status } = body(req, schemas.answerApplicationBody);
  const a = await transaction(async (db) => {
    const a = await repo.answerApplicationQuery1([param(req), req.user.id], db);
    if (!a) fail(404, "Application not found.");
    if (a.status !== "pending") fail(409, "Application already answered.");
    await repo.answerApplicationQuery2([status, a.id], db);
    await notify(
      db,
      a.creator_id,
      "campaign",
      "Your application was " + status,
      a.campaign_id,
    );
    return a;
  });
  emitUser(req, a.creator_id, "campaign:changed", {});
  emitUser(req, a.creator_id, "notification:new", {});
  return reply(true);
}
