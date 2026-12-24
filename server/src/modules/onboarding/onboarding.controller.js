import { ok, wrap, id, fail } from "../../shared/http.js";
import * as schema from "./onboarding.schema.js";
import * as service from "./onboarding.service.js";

function baseUrl(req) {
  const origin = req.headers.origin || `${req.protocol}://${req.get("host")}`;
  return `${origin}/form`;
}

// Admin: generate registration link
export const createRegistrationLink = wrap(async (req, res) => {
  const result = await service.generateRegistrationLink(req.user.id, baseUrl(req));
  ok(res, result, 201);
});

// Admin: generate edit link for existing influencer
export const createEditLink = wrap(async (req, res) => {
  const result = await service.generateEditLink(
    id.parse(req.params.id),
    req.user.id,
    baseUrl(req),
  );
  ok(res, result, 201);
});

// Public: get token info (registration)
export const getRegistrationForm = wrap(async (req, res) => {
  const token = await service.getTokenInfo(req.params.token);
  if (token.token_type !== "registration")
    fail(400, "This is not a registration link.");
  ok(res, { type: token.token_type, influencer_id: token.influencer_id ?? null });
});

// Public: get token info + prefill data (edit)
export const getEditForm = wrap(async (req, res) => {
  const data = await service.getEditFormData(req.params.token);
  ok(res, data);
});

// Public: submit registration
export const submitRegistration = wrap(async (req, res) => {
  const body = schema.registrationSubmissionSchema.parse(req.body);
  const ip = req.ip;
  const ua = req.headers["user-agent"] ?? null;
  const result = await service.submitRegistration(req.params.token, body, ip, ua);
  ok(res, result, 201);
});

// Public: submit edit
export const submitEdit = wrap(async (req, res) => {
  const body = schema.submissionSchema.parse(req.body);
  const ip = req.ip;
  const ua = req.headers["user-agent"] ?? null;
  const result = await service.submitEdit(req.params.token, body, ip, ua);
  ok(res, result);
});

// Admin: library list
export const listLibrary = wrap(async (req, res) => {
  const q = schema.libraryQuerySchema.parse(req.query);
  ok(res, await service.listLibrary(q));
});

// Admin: library profile detail
export const getLibraryProfile = wrap(async (req, res) => {
  ok(res, await service.getLibraryProfile(id.parse(req.params.id)));
});

// Admin: update review status
export const updateReviewStatus = wrap(async (req, res) => {
  const { review_status } = schema.reviewStatusSchema.parse(req.body);
  ok(res, await service.updateReviewStatus(id.parse(req.params.id), review_status, req.user.id));
});
