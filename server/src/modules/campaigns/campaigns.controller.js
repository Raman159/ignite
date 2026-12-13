import { ok, wrap } from "../../shared/http.js";
import * as service from "./campaigns.service.js";
export const listCampaigns = wrap(async (req, res) => {
  const result = await service.listCampaigns(req);
  return ok(res, result.data, result.status);
});
export const createCampaign = wrap(async (req, res) => {
  const result = await service.createCampaign(req);
  return ok(res, result.data, result.status);
});
export const updateCampaign = wrap(async (req, res) => {
  const result = await service.updateCampaign(req);
  return ok(res, result.data, result.status);
});
export const applyToCampaign = wrap(async (req, res) => {
  const result = await service.applyToCampaign(req);
  return ok(res, result.data, result.status);
});
export const listApplications = wrap(async (req, res) => {
  const result = await service.listApplications(req);
  return ok(res, result.data, result.status);
});
export const answerApplication = wrap(async (req, res) => {
  const result = await service.answerApplication(req);
  return ok(res, result.data, result.status);
});
