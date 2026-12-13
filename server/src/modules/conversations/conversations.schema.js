import { z } from "zod";
import { id, text } from "../../shared/http.js";
const nullable = z.string().trim().max(160).optional().default("");
export const createConversationBody = z.object({
  creatorId: id,
});
export const sendMessageBody = z.object({
  body: text(4000),
  clientId: z.string().uuid(),
});
export const markMessagesReadBody = z.object({
  throughId: id,
});
