/**
 * Centralized onboarding form definition.
 * All sections, fields, options, and conditional logic live here.
 * The form components read from this config — never duplicate field definitions.
 */

export const CREATOR_TYPES = [
  "UGC Creator", "Lifestyle Influencer", "Nano Influencer", "Micro Influencer",
  "Macro Influencer", "Mega Influencer", "Brand Ambassador", "Content Creator",
  "Blogger", "Vlogger", "Podcaster", "Photographer",
];

export const LANGUAGES = [
  "English", "Nepali", "Hindi", "Maithili", "Bhojpuri", "Tharu", "Tamang",
  "Newari", "Magar", "Rai", "Limbu", "Gurung", "Sherpa", "Urdu", "Other",
];

export const NICHES = [
  "Arts", "Beauty", "Business & Finance", "Education", "Entertainment",
  "Fashion", "Fitness & Health", "Food", "Gaming", "Lifestyle", "Music",
  "Parenting & Family", "Photography", "Sports", "Technology", "Travel",
  "Content Creator", "Comedy", "DIY & Crafts", "Pets", "Automotive",
  "Real Estate", "Finance & Investing", "Mental Health", "Sustainability",
];

export const COUNTRIES = [
  "Nepal", "India", "Bangladesh", "Pakistan", "Sri Lanka", "United States",
  "United Kingdom", "Australia", "Canada", "Germany", "France", "UAE",
  "Singapore", "Japan", "South Korea", "Other",
];

export const PLATFORMS = ["facebook", "instagram", "tiktok", "youtube"];

export const ACCOUNT_TYPES = [
  "Personal", "Business", "Creator", "Brand", "Public Figure",
];

export const SERVICE_TYPES = [
  "Sponsored Post", "Story", "Reel / Short Video", "Long-form Video",
  "Live Stream", "UGC Video", "UGC Photo", "Blog Post", "Podcast Mention",
  "Product Review", "Unboxing", "Tutorial", "Brand Ambassador",
  "Event Coverage", "Affiliate", "Other",
];

export const CURRENCIES = ["NPR", "USD", "EUR", "GBP", "AUD", "INR", "AED", "SGD"];

export const PRODUCTION_TIERS = ["Basic", "Standard", "Premium", "Luxury"];

export const RIGHTS_OPTIONS = ["yes", "no", "ask"];

export const REVIEW_STATUSES = [
  { value: "draft", label: "Draft" },
  { value: "submitted", label: "Submitted" },
  { value: "in_review", label: "In Review" },
  { value: "verified", label: "Verified" },
  { value: "needs_update", label: "Needs Update" },
  { value: "suspended", label: "Suspended" },
];

export const DAYS_OF_WEEK = [
  "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday",
];

export const TIMEZONES = [
  "Asia/Kathmandu", "Asia/Kolkata", "Asia/Dhaka", "Asia/Karachi",
  "Asia/Dubai", "Asia/Singapore", "Asia/Tokyo", "Europe/London",
  "Europe/Paris", "America/New_York", "America/Los_Angeles",
  "Australia/Sydney", "UTC",
];

/** Sections used for multi-step navigation */
export const FORM_SECTIONS = [
  { id: "profile", label: "Profile", step: 1 },
  { id: "social", label: "Social Accounts", step: 2 },
  { id: "rates", label: "Services & Rates", step: 3 },
  { id: "production", label: "Production Packages", step: 4 },
  { id: "brand", label: "Brand & Portfolio", step: 5 },
  { id: "rights", label: "Rights & Terms", step: 6 },
  { id: "availability", label: "Availability", step: 7 },
];

/** Conditional visibility rules */
export function showManagerFields(representation) {
  return representation === "manager" || representation === "agency";
}

export function showAgencyName(representation) {
  return representation === "agency";
}

export function showPrDelivery(prDispatchRequested) {
  return Boolean(prDispatchRequested);
}

export function showExclusivityRestrictions(exclusivity) {
  return exclusivity === "yes" || exclusivity === "uncertain";
}

export function showAdvancePercentage(paymentTerms) {
  return typeof paymentTerms === "string" &&
    paymentTerms.toLowerCase().includes("advance");
}
