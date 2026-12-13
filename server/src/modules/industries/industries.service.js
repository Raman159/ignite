import { z } from "zod";
import { id } from "../../shared/http.js";
import * as repo from "./industries.repository.js";
const body = (req, schema) => schema.parse(req.body);
const param = (req) => id.parse(req.params.id);
const pageSchema = z.coerce.number().int().min(1).max(10000).default(1);
const page = (req) => pageSchema.parse(req.query.page);
const reply = (data, status = 200) => ({
  data,
  status,
});
export async function listIndustries(req) {
  return reply(await repo.listIndustriesQuery1());
}
