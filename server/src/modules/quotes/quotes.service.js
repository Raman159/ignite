import { z } from "zod";
import { transaction } from "../../config/database.js";
import { id, fail } from "../../shared/http.js";
import { notify, emitUser } from "../../socket/index.js";
import { ensureCreator } from "../creators/eligibility.js";
import * as repo from "./quotes.repository.js";
import * as schemas from "./quotes.schema.js";
const body = (req, schema) => schema.parse(req.body);
const param = (req) => id.parse(req.params.id);
const pageSchema = z.coerce.number().int().min(1).max(10000).default(1);
const page = (req) => pageSchema.parse(req.query.page);
const reply = (data, status = 200) => ({
  data,
  status,
});
export async function listQuotes(req) {
  return reply(await repo.listQuotesQuery1([req.user.id, req.user.id]));
}
export async function createQuote(req) {
  const b = body(req, schemas.createQuoteBody);
  const qid = await transaction(async (db) => {
    await ensureCreator(b.creatorId, db);
    const r = await repo.createQuoteQuery1(
      [req.user.id, b.creatorId, b.message],
      db,
    );
    await notify(
      db,
      b.creatorId,
      "quote",
      "New quote request from " + req.user.name,
      r.insertId,
    );
    return String(r.insertId);
  });
  emitUser(req, b.creatorId, "quote:changed", {
    id: qid,
  });
  emitUser(req, b.creatorId, "notification:new", {});
  return reply(
    {
      id: qid,
    },
    201,
  );
}
export async function answerQuote(req) {
  const { status } = body(req, schemas.answerQuoteBody);
  const q = await transaction(async (db) => {
    const q = await repo.answerQuoteQuery1([param(req), req.user.id], db);
    if (!q) fail(404, "Quote not found.");
    if (q.status !== "pending") fail(409, "Quote already answered.");
    await repo.answerQuoteQuery2([status, q.id], db);
    await notify(
      db,
      q.brand_id,
      "quote",
      "Quote " + status + " by " + req.user.name,
      q.id,
    );
    return q;
  });
  emitUser(req, q.brand_id, "quote:changed", {
    id: q.id,
  });
  emitUser(req, q.brand_id, "notification:new", {});
  return reply(true);
}
