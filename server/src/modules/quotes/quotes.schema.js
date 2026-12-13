import { z } from "zod";
import { id, text } from "../../shared/http.js";
const nullable = z.string().trim().max(160).optional().default("");
export const createQuoteBody = z.object({
  creatorId: id,
  message: text(4000),
});
export const answerQuoteBody = z.object({
  status: z.enum(["accepted", "declined"]),
});
