import { z } from "zod";
import { adminRole } from "../../utils/domain.js";
import { id } from "../../shared/http.js";
import { emitAdmin } from "../../socket/index.js";
import * as repo from "./ideas.repository.js";
import * as schemas from "./ideas.schema.js";
const body = (req, schema) => schema.parse(req.body);
const param = (req) => id.parse(req.params.id);
const pageSchema = z.coerce.number().int().min(1).max(10000).default(1);
const page = (req) => pageSchema.parse(req.query.page);
const reply = (data, status = 200) => ({
  data,
  status,
});
export async function listIdeas(req) {
  return reply(
    await repo.listIdeasQuery1(
      "SELECT i.*,u.name FROM ideas i JOIN users u ON u.id=i.user_id " +
        (adminRole(req.user.role) ? "" : "WHERE i.user_id=? ") +
        "ORDER BY i.id DESC LIMIT 100",
      adminRole(req.user.role) ? [] : [req.user.id],
    ),
  );
}
export async function createIdea(req) {
  const b = body(req, schemas.createIdeaBody);
  await repo.createIdeaQuery1([req.user.id, b.body]);
  emitAdmin(req);
  return reply(true, 201);
}
