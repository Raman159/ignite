import { z } from "zod";
import { text } from "../../shared/http.js";
const nullable = z.string().trim().max(160).optional().default("");
export const createCampaignBody = z.object({
  title: text(160),
  description: text(6000),
  budget: z.coerce.number().min(0).max(9999999999.99),
  deadline: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine((s) => {
      const d = new Date(s);
      return (
        !isNaN(d) &&
        d.toISOString().slice(0, 10) === s &&
        s >= new Date().toISOString().slice(0, 10)
      );
    }, "Choose a valid future or current date"),
});
export const updateCampaignBody = z.object({
  status: z.enum(["published", "in_progress", "completed", "cancelled"]),
});
export const applyToCampaignBody = z.object({
  pitch: text(4000),
});
export const answerApplicationBody = z.object({
  status: z.enum(["accepted", "declined"]),
});
