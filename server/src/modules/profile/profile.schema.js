import { z } from "zod";
import { text } from "../../shared/http.js";
const nullable = z.string().trim().max(160).optional().default("");
export const updateProfileBody = z.object({
  name: text(160),
  phone: z.string().trim().max(30).default(""),
  bio: z.string().trim().max(3000).default(""),
  province: nullable,
  district: nullable,
  gender: z.enum(["m", "f", "other", "male", "female", "others"])
    .transform((value) =>
      value === "male" ? "m" : value === "female" ? "f" : value === "others" ? "other" : value,
    )
    .default("other"),
  industries: z.array(z.number().int().positive()).max(20).default([]),
});
