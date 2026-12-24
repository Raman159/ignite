import { z } from "zod";

const optStr = (max = 255) =>
  z.string().trim().max(max).nullish().transform((v) => v || null);

const optionalNumber = (schema) => z.preprocess(
  (value) => {
    if (typeof value !== "string") return value;
    return value.trim() === "" ? null : Number(value);
  },
  schema.nullish(),
);
const optionalBoolean = z.preprocess(
  (value) => value === 0 ? false : value === 1 ? true : value,
  z.boolean().nullish(),
);
const optionalEnum = (values) =>
  z.preprocess((value) => value === "" ? null : value, z.enum(values).nullish());
const optionalEmail = z.preprocess(
  (value) => value === "" ? null : value,
  z.string().email().max(254).nullish().transform((v) => v || null),
);
const optionalUrl = (schema = z.string()) =>
  z.preprocess(
    (value) => value === "" ? null : value,
    schema.url().max(500).nullish().transform((v) => v || null),
  );
const profileUrl = optionalUrl().refine(
  (v) => v == null || new URL(v).protocol === "https:",
  "Use HTTPS URL",
);
const phoneNumber = z
  .string()
  .trim()
  .max(10, "Phone number must be no more than 10 digits.")
  .regex(/^\d{0,10}$/, "Phone number must contain digits only.")
  .nullish()
  .transform((v) => v || null);
const requiredTrue = (message) =>
  z
    .boolean({ required_error: message, invalid_type_error: message })
    .refine((value) => value, message);

export const socialAccountSchema = z.object({
  provider: z.enum(["facebook", "instagram", "tiktok", "youtube"]),
  handle: optStr(100),
  display_name: optStr(160),
  profile_url: profileUrl,
  account_type: optStr(100),
});

const socialAccountsSchema = z.array(socialAccountSchema).max(4).superRefine((accounts, ctx) => {
  const seen = new Set();
  for (const [index, account] of accounts.entries()) {
    if (seen.has(account.provider))
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [index, "provider"],
        message: "Only one profile per platform is allowed.",
      });
    seen.add(account.provider);
  }
});

export const rateCardSchema = z.object({
  service_type: optStr(100),
  platform: optStr(50),
  deliverable_format: optStr(100),
  quantity: optionalNumber(z.number().int().positive()),
  duration_seconds: optionalNumber(z.number().int().positive()),
  pricing_unit: optStr(50),
  currency: z.string().length(3).nullish(),
  pricing_method: optionalEnum(["fixed","negotiable","package"]),
  production_mode: optStr(50),
  production_tier: optStr(50),
  package_price: optionalNumber(z.number().nonnegative()),
  production_fee: optionalNumber(z.number().nonnegative()),
  publishing_fee: optionalNumber(z.number().nonnegative()),
  talent_fee: optionalNumber(z.number().nonnegative()),
  cross_posting: optionalBoolean,
  stories_included: optionalBoolean,
  collaboration_fee: optionalNumber(z.number().nonnegative()),
  permanence: optStr(50),
  rights_package: optStr(100),
  tax_treatment: optStr(50),
  valid_until: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullish(),
  notes: optStr(2000),
}).partial();

export const productionPackageSchema = z.object({
  package_name: optStr(160),
  tier: optStr(50),
  camera_equipment: optStr(500),
  resolution: optStr(50),
  aspect_ratios: z.array(z.string().max(20)).max(10).nullish(),
  audio: optStr(100),
  lighting: optStr(100),
  crew: optStr(100),
  editing: optStr(100),
  scriptwriting: optionalBoolean,
  voiceover: optionalBoolean,
  subtitles: optionalBoolean,
  graphics: optionalBoolean,
  licensed_music: optionalBoolean,
  location: optStr(160),
  props: optionalBoolean,
  talent: optStr(100),
  raw_footage: optionalBoolean,
  delivery_formats: z.array(z.string().max(50)).max(10).nullish(),
  revisions: optionalNumber(z.number().int().nonnegative().max(99)),
  turnaround_days: optionalNumber(z.number().int().positive().max(365)),
  sample_urls: z.array(z.string().url().max(500)).max(10).nullish(),
  addons: z.array(z.string().max(100)).max(20).nullish(),
  quality_review_status: optStr(50),
  notes: optStr(2000),
}).partial();

export const brandRelationshipSchema = z.object({
  brand_name: optStr(160),
  parent_company: optStr(160),
  category: optStr(100),
  status: optionalEnum(["current","past","pending"]),
  exclusivity: optionalEnum(["yes","no","uncertain"]),
  restrictions: optStr(2000),
  territories: z.array(z.string().max(100)).max(20).nullish(),
  notes: optStr(2000),
}).partial();

export const portfolioWorkSchema = z.object({
  title: optStr(160),
  client_name: optStr(160),
  work_url: optionalUrl(),
  creator_role: optStr(100),
  disclosure_permitted: optionalBoolean,
  notes: optStr(2000),
}).partial();

export const ventureSchema = z.object({
  venture_type: z.enum(["business","podcast","show","other"]).default("other"),
  name: optStr(160),
  description: optStr(2000),
  url: optionalUrl(),
}).partial();

export const rightsTermsSchema = z.object({
  organic_reposting: optionalEnum(["yes","no","ask"]),
  paid_advertising: optionalEnum(["yes","no","ask"]),
  creator_handle_ads: optionalEnum(["yes","no","ask"]),
  usage_duration: optStr(100),
  usage_territory: optStr(160),
  usage_channels: z.array(z.string().max(100)).max(20).nullish(),
  editing_permitted: optionalEnum(["yes","no","minor_only"]),
  ai_likeness: optionalEnum(["yes","no","ask"]),
  raw_footage_rights: optionalEnum(["yes","no","ask"]),
  exclusivity_pricing: optionalNumber(z.number().nonnegative()),
  exclusivity_currency: z.string().length(3).nullish(),
  revision_terms: optStr(2000),
  reshoot_terms: optStr(2000),
  cancellation_policy: optStr(2000),
  payment_terms: optStr(2000),
  advance_percentage: optionalNumber(z.number().int().min(0).max(100)),
  tax_registered: optionalBoolean,
  tax_number: optStr(50),
  currency: z.string().length(3).nullish(),
  travel_policy: optStr(2000),
  barter_accepted: optionalBoolean,
  barter_preferences: optStr(2000),
  pr_gifting_accepted: optionalBoolean,
  pr_gifting_preferences: optStr(2000),
}).partial();

export const availabilitySchema = z.object({
  availability_status: optionalEnum(["available","unavailable","limited"]),
  notice_period_days: optionalNumber(z.number().int().nonnegative().max(365)),
  monthly_capacity: optionalNumber(z.number().int().nonnegative().max(999)),
  available_days: z.array(z.string().max(20)).max(7).nullish(),
  timezone: optStr(60),
  travel_willing: optionalBoolean,
  remote_production: optionalBoolean,
  preferred_industries: z.array(z.string().max(100)).max(30).nullish(),
  excluded_industries: z.array(z.string().max(100)).max(30).nullish(),
  campaign_preferences: optStr(2000),
}).partial();

export const blackoutPeriodSchema = z.object({
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reason: optStr(255),
});

export const profileSchema = z.object({
  name: z.string().trim().min(1).max(160).optional(),
  display_name: optStr(160),
  legal_name: optStr(160),
  gender: optionalEnum(["m","f","other"]),
  bio: optStr(3000),
  email: optionalEmail,
  phone: phoneNumber,
  whatsapp: phoneNumber,
  contact_preference: optionalEnum(["email","phone","whatsapp"]),
  country: optStr(100),
  province: optStr(80),
  district: optStr(80),
  city: optStr(80),
  location: optStr(160),
  languages: z.array(z.string().max(50)).max(20).nullish(),
  niches: z.array(z.string().max(100)).max(20).nullish(),
  creator_types: z.array(z.string().max(100)).max(10).nullish(),
  category: optStr(100),
  categories: z.array(z.string().trim().min(1).max(100)).max(20).nullish(),
  age_confirmed: z.boolean().optional(),
  representation: optionalEnum(["self","manager","agency"]),
  manager_name: optStr(160),
  manager_email: optionalEmail,
  manager_phone: phoneNumber,
  agency_name: optStr(160),
  pr_package_available: z.boolean().optional(),
  pr_package_location: optStr(160),
  pr_dispatch_requested: z.boolean().optional(),
  pr_delivery_address: optStr(2000),
  pr_delivery_notes: optStr(2000),
  tiktok_work_url: optionalUrl(),
  instagram_reels_url: optionalUrl(),
  work_url: optionalUrl(),
  profile_image_provider: z.enum(["facebook","instagram","tiktok","youtube"]).nullish(),
  terms_accepted: z.boolean().optional(),
  privacy_accepted: z.boolean().optional(),
  marketing_consent: z.boolean().optional(),
  public_profile_permission: z.boolean().optional(),
  portfolio_display_permission: z.boolean().optional(),
  advertising_disclosure_agreed: z.boolean().optional(),
}).partial();

export const submissionSchema = z.object({
  profile: profileSchema.optional(),
  social_accounts: socialAccountsSchema.optional(),
  rate_cards: z.array(rateCardSchema).max(50).optional(),
  production_packages: z.array(productionPackageSchema).max(20).optional(),
  brand_relationships: z.array(brandRelationshipSchema).max(50).optional(),
  portfolio_works: z.array(portfolioWorkSchema).max(50).optional(),
  ventures: z.array(ventureSchema).max(20).optional(),
  rights_terms: rightsTermsSchema.optional(),
  availability: availabilitySchema.optional(),
  blackout_periods: z.array(blackoutPeriodSchema).max(50).optional(),
});

const registrationProfileSchema = profileSchema.extend({
  display_name: z.string().trim().min(1, "Display name is required.").max(160),
  email: z.string().trim().email("A valid email is required.").max(254),
  city: z.string().trim().min(1, "City is required.").max(80),
  age_confirmed: requiredTrue("Age confirmation is required."),
  terms_accepted: requiredTrue("Terms acceptance is required."),
  privacy_accepted: requiredTrue("Privacy acceptance is required."),
  pr_package_available: z.boolean({ required_error: "Please answer whether a PR package is available." }),
});

export const registrationSubmissionSchema = submissionSchema.extend({
  profile: registrationProfileSchema,
}).superRefine((body, ctx) => {
  const profile = body.profile;
  if (!profile.pr_package_available) return;
  if (!profile.pr_package_location?.trim())
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["profile", "pr_package_location"],
      message: "PR package location is required when a package is available.",
    });
  if (typeof profile.pr_dispatch_requested !== "boolean")
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["profile", "pr_dispatch_requested"],
      message: "Please answer whether you are requesting PR dispatch.",
    });
  if (profile.pr_dispatch_requested && !profile.pr_delivery_address?.trim())
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["profile", "pr_delivery_address"],
      message: "Delivery address is required when requesting PR dispatch.",
    });
});

export const libraryQuerySchema = z.object({
  q: z.string().max(100).default(""),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  reviewStatus: z.enum(["draft","submitted","in_review","verified","needs_update","suspended"]).optional(),
});

export const reviewStatusSchema = z.object({
  review_status: z.enum(["draft","submitted","in_review","verified","needs_update","suspended"]),
});
