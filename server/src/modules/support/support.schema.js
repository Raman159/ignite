import { z } from "zod";
import { text } from "../../shared/http.js";
const nullable = z.string().trim().max(160).optional().default("");
export const createSupportBody = z.object({
  subject: text(160),
  message: text(4000),
});
export const updateSupportBody = z.object({
  status: z.enum(["open", "closed"]),
});
