import { z } from "zod";
import { transaction } from "../../config/database.js";
import { publicUser } from "../../utils/domain.js";
import { id } from "../../shared/http.js";
import * as repo from "./profile.repository.js";
import * as schemas from "./profile.schema.js";
const body = (req, schema) => schema.parse(req.body);
const param = (req) => id.parse(req.params.id);
const pageSchema = z.coerce.number().int().min(1).max(10000).default(1);
const page = (req) => pageSchema.parse(req.query.page);
const reply = (data, status = 200) => ({
  data,
  status,
});
export async function updateProfile(req) {
  const b = body(req, schemas.updateProfileBody);
  await transaction(async (c) => {
    await repo.updateProfileQuery1(
      [b.name, b.phone, b.gender, b.bio, b.province, b.district, req.user.id],
      c,
    );
    await repo.updateProfileQuery2([req.user.id], c);
    for (const industry of new Set(b.industries))
      await repo.updateProfileQuery3([req.user.id, industry], c);
  });
  return reply(publicUser(await repo.updateProfileQuery4([req.user.id])));
}
export async function profileIndustries(req) {
  return reply(
    (await repo.profileIndustriesQuery1([req.user.id])).map(
      (x) => x.industry_id,
    ),
  );
}
