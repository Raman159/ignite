import { z } from "zod";
import { text } from "../../shared/http.js";
const nullable = z.string().trim().max(160).optional().default("");
export const createIdeaBody = z.object({
  body: text(4000),
});
