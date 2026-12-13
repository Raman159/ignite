import { ok, wrap } from '../../shared/http.js';
import * as service from './industries.service.js';
export const listIndustries = wrap(async (req, res) => {
  const result = await service.listIndustries(req);
  return ok(res, result.data, result.status);
});
