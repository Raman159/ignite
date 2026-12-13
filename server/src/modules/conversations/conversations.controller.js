import { ok, wrap } from "../../shared/http.js";
import * as service from "./conversations.service.js";
export const listConversations = wrap(async (req, res) => {
  const result = await service.listConversations(req);
  return ok(res, result.data, result.status);
});
export const createConversation = wrap(async (req, res) => {
  const result = await service.createConversation(req);
  return ok(res, result.data, result.status);
});
export const listMessages = wrap(async (req, res) => {
  const result = await service.listMessages(req);
  return ok(res, result.data, result.status);
});
export const sendMessage = wrap(async (req, res) => {
  const result = await service.sendMessage(req);
  return ok(res, result.data, result.status);
});
export const markMessagesRead = wrap(async (req, res) => {
  const result = await service.markMessagesRead(req);
  return ok(res, result.data, result.status);
});
