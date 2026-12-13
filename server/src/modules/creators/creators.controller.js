import { ok, wrap } from "../../shared/http.js";
import * as service from "./creators.service.js";
export const listCreators = wrap(async (req, res) => {
  const result = await service.listCreators(req);
  return ok(res, result.data, result.status);
});
