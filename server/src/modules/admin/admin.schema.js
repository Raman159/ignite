import { z } from "zod";
const nullable = z.string().trim().max(160).optional().default("");
export const updateUserBody = z.object({
  approved: z.boolean(),
  active: z.boolean(),
});
