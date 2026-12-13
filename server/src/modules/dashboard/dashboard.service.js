import { z } from "zod";
import { adminRole } from "../../utils/domain.js";
import { id } from "../../shared/http.js";
import * as repo from "./dashboard.repository.js";
const body = (req, schema) => schema.parse(req.body);
const param = (req) => id.parse(req.params.id);
const pageSchema = z.coerce.number().int().min(1).max(10000).default(1);
const page = (req) => pageSchema.parse(req.query.page);
const reply = (data, status = 200) => ({
  data,
  status,
});
export async function dashboardStats(req) {
  const u = req.user;
  const a = adminRole(u.role);
  const [stats] = await repo.dashboardStatsQuery1(
    a
      ? "SELECT (SELECT COUNT(*) FROM users WHERE role='company') companies,(SELECT COUNT(*) FROM users WHERE role='ugc_creator') ugc_creators,(SELECT COUNT(*) FROM influencers WHERE active=1) influencers,(SELECT COUNT(*) FROM users WHERE approved_at IS NULL AND role IN ('company','ugc_creator')) pending,(SELECT COUNT(*) FROM campaigns) campaigns"
      : "SELECT (SELECT COUNT(*) FROM conversations WHERE brand_id=? OR creator_id=?) conversations,(SELECT COUNT(*) FROM quote_requests WHERE brand_id=? OR creator_id=?) quotes,(SELECT COUNT(*) FROM notifications WHERE user_id=? AND read_at IS NULL) unread,(SELECT COUNT(*) FROM campaigns WHERE brand_id=? OR id IN(SELECT campaign_id FROM campaign_applications WHERE creator_id=?)) campaigns",
    a ? [] : Array(7).fill(u.id),
  );
  return reply(stats);
}
