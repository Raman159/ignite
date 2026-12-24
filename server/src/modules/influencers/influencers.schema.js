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
const categories = z
  .array(z.string().trim().min(1).max(100))
  .max(20)
  .superRefine((values, ctx) => {
    if (new Set(values).size !== values.length)
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Categories must be unique.",
      });
  });
const platforms = z
  .array(provider)
  .max(4)
  .superRefine((values, ctx) => {
    if (new Set(values).size !== values.length)
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Platforms must be unique.",
      });
  });
const handle = z
  .string()
  .trim()
  .regex(/^@?[A-Za-z0-9_.-]{1,100}$/)
  .nullish()
  .transform((v) => (v ? v.replace(/^@/, "").toLowerCase() : null));
const httpsUrl = z
  .string()
  .url()
  .max(500)
  .refine((v) => {
    const u = new URL(v);
    return u.protocol === "https:" && !u.username && !u.password;
  }, "Use a valid HTTPS URL");
const profileUrl = httpsUrl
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
  gender: z.enum(["m", "f", "other"]).nullable().optional(),
  bio: optionalText(3000),
  category: optionalText(100),
  categories: categories.optional(),
  location: optionalText(160),
  pr_package_available: z.boolean().optional(),
  pr_package_location: optionalText(160),
  tiktok_work_url: profileUrl,
  instagram_reels_url: profileUrl,
  work_url: profileUrl,
  profile_image_provider: provider.nullable().optional(),
};
export const links = z.array(
  z.object({ provider, profile_url: httpsUrl.nullable() }).strict(),
).max(4).superRefine((values, ctx) => {
  const seen = new Set();
  for (const [index, value] of values.entries()) {
    if (seen.has(value.provider))
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [index, "provider"],
        message: "Only one URL per platform is allowed.",
      });
    seen.add(value.provider);
  }
});
export const create = z.object({
  ...fields,
  account: account.optional(),
  accounts: links.optional(),
});
export const update = z
  .object({
    ...fields,
    active: z.boolean(),
    accounts: links.optional(),
  })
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
export const query = z
  .object({
  q: z.string().max(100).default(""),
  platform: provider.optional(),
  platforms: z.preprocess(
    (value) =>
      value === undefined ? undefined : Array.isArray(value) ? value : [value],
    platforms.optional(),
  ),
  categories: z.preprocess(
    (value) =>
      value === undefined ? undefined : Array.isArray(value) ? value : [value],
    categories.optional(),
  ),
  location: z.string().trim().max(160).optional(),
  gender: z.enum(["m", "f", "other", "unknown"]).optional(),
  prAvailability: z.enum(["available", "unavailable"]).optional(),
  prLocation: z.string().trim().max(160).optional(),
  minFollowers: z.coerce
    .number()
    .int()
    .min(0)
    .max(Number.MAX_SAFE_INTEGER)
    .optional(),
  maxFollowers: z.coerce
    .number()
    .int()
    .min(0)
    .max(Number.MAX_SAFE_INTEGER)
    .optional(),
  hasWorkSamples: z.enum(["yes", "no"]).optional(),
  sort: z.enum(["name", "followers"]).default("name"),
  archived: z.enum(["true", "false"]).optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
})
  .superRefine((value, ctx) => {
    if (
      value.minFollowers !== undefined &&
      value.maxFollowers !== undefined &&
      value.minFollowers > value.maxFollowers
    )
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["maxFollowers"],
        message: "Maximum followers must be greater than or equal to minimum followers.",
      });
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
