import { ok, wrap } from '../../shared/http.js';
import * as service from './ideas.service.js';
export const listIdeas = wrap(async (req, res) => {
  const result = await service.listIdeas(req);
  return ok(res, result.data, result.status);
});
export const createIdea = wrap(async (req, res) => {
  const result = await service.createIdea(req);
  return ok(res, result.data, result.status);
});
