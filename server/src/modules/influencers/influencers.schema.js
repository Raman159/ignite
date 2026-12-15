import { z } from "zod";
import { id } from "../../shared/http.js";
export const provider = z.enum(["facebook", "instagram", "tiktok", "youtube"]);
const optionalText = (max) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => v || null);
const handle = z
  .string()
  .trim()
  .regex(/^@?[A-Za-z0-9_.-]{1,100}$/)
  .nullish()
  .transform((v) => (v ? v.replace(/^@/, "").toLowerCase() : null));
const profileUrl = z
  .string()
  .url()
  .max(500)
  .refine((v) => {
    const u = new URL(v);
    return u.protocol === "https:" && !u.username && !u.password;
  }, "Use a valid HTTPS URL")
  .nullish()
  .transform((v) => v || null);
const followers = z
  .union([
    z.string().regex(/^\d{1,19}$/),
    z.number().int().nonnegative().safe(),
  ])
  .nullish()
  .transform((v) => (v == null ? null : String(v)));
export const account = z
  .object({ provider, handle, profile_url: profileUrl, followers })
  .refine((v) => v.handle || v.profile_url, {
    message: "Provide a handle or profile URL",
  });
const fields = {
  name: z.string().trim().min(1).max(160),
  bio: optionalText(3000),
  category: optionalText(100),
  location: optionalText(160),
};
export const create = z.object({ ...fields, account: account.optional() });
export const update = z
  .object({ ...fields, active: z.boolean() })
  .partial()
  .refine((v) => Object.keys(v).length > 0);
export const lookup = z.object({
  provider,
  identifier: z
    .string()
    .trim()
    .min(1)
    .max(500)
    .refine(
      (v) =>
        /^@?[A-Za-z0-9_.-]{1,100}$/.test(v) ||
        /^https?:\/\//.test(v),
      "Provide a handle or a URL"
    ),
  influencerId: id.optional(),
});
export const query = z.object({
  q: z.string().max(100).default(""),
  platform: provider.optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
});

export const autoRefreshToggle = z.object({
  enabled: z.boolean(),
});

export const apifyLookup = z.object({
  identifier: z.string().trim().min(1).max(500).refine(
    (v) => /^https?:\/\//.test(v),
    "Provide a full profile URL"
  ),
  influencerId: id.optional(),
});
