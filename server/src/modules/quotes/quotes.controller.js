import { ok, wrap } from "../../shared/http.js";
import * as service from "./quotes.service.js";
export const listQuotes = wrap(async (req, res) => {
  const result = await service.listQuotes(req);
  return ok(res, result.data, result.status);
});
export const createQuote = wrap(async (req, res) => {
  const result = await service.createQuote(req);
  return ok(res, result.data, result.status);
});
export const answerQuote = wrap(async (req, res) => {
  const result = await service.answerQuote(req);
  return ok(res, result.data, result.status);
});
