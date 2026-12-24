import crypto from "node:crypto";
import { rows, one } from "../../config/database.js";

// ── Token helpers ──────────────────────────────────────────────────────────────

export function generateToken() {
  return crypto.randomBytes(32).toString("hex");
}

export function hashToken(raw) {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

export async function createFormToken(type, influencerId, createdBy) {
  const raw = generateToken();
  const hash = hashToken(raw);
  const expires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const expiresStr = expires.toISOString().slice(0, 19).replace("T", " ");
  await rows(
    `INSERT INTO influencer_form_tokens
      (token_hash, token_type, influencer_id, status, expires_at, created_by)
     VALUES (?, ?, ?, 'active', ?, ?)`,
    [hash, type, influencerId ?? null, expiresStr, createdBy],
  );
  return raw;
}

export const getActiveToken = (hash) =>
  one(
    `SELECT * FROM influencer_form_tokens
     WHERE token_hash = ? AND status = 'active' AND expires_at > UTC_TIMESTAMP()`,
    [hash],
  );

export const invalidateToken = (hash, db) =>
  rows(
    `UPDATE influencer_form_tokens
     SET status = 'submitted', submitted_at = UTC_TIMESTAMP()
     WHERE token_hash = ?`,
    [hash],
    db,
  );

// ── Onboarding profile ─────────────────────────────────────────────────────────

export const getOnboarding = (influencerId) =>
  one("SELECT * FROM influencer_onboarding WHERE influencer_id = ?", [influencerId]);

export const upsertOnboarding = (influencerId, v, db) => {
  const cols = [
    "display_name","legal_name","email","phone","whatsapp","contact_preference",
    "country","province","district","city","languages","niches","creator_types",
    "age_confirmed","representation","manager_name","manager_email","manager_phone",
    "agency_name","pr_dispatch_requested","pr_delivery_address","pr_delivery_notes",
    "terms_accepted","terms_accepted_at","privacy_accepted","marketing_consent",
    "public_profile_permission","portfolio_display_permission",
    "advertising_disclosure_agreed","review_status","submitted_at",
  ];
  const jsonCols = new Set(["languages","niches","creator_types"]);
  const vals = cols.map((c) =>
    jsonCols.has(c) && v[c] != null ? JSON.stringify(v[c]) : (v[c] ?? null),
  );
  const updates = cols.map((c) => `${c}=VALUES(${c})`).join(",");
  return rows(
    `INSERT INTO influencer_onboarding (influencer_id,${cols.join(",")})
     VALUES (?,${cols.map(() => "?").join(",")})
     ON DUPLICATE KEY UPDATE ${updates}`,
    [influencerId, ...vals],
    db,
  );
};

// ── Rate cards ─────────────────────────────────────────────────────────────────

export const getRateCards = (influencerId) =>
  rows("SELECT * FROM influencer_rate_cards WHERE influencer_id = ? ORDER BY id", [influencerId]);

export const deleteRateCards = (influencerId, db) =>
  rows("DELETE FROM influencer_rate_cards WHERE influencer_id = ?", [influencerId], db);

export const insertRateCard = (influencerId, v, db) =>
  rows(
    `INSERT INTO influencer_rate_cards
      (influencer_id,service_type,platform,deliverable_format,quantity,duration_seconds,
       pricing_unit,currency,pricing_method,production_mode,production_tier,package_price,
       production_fee,publishing_fee,talent_fee,cross_posting,stories_included,
       collaboration_fee,permanence,rights_package,tax_treatment,valid_until,notes)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [
      influencerId, v.service_type??null, v.platform??null, v.deliverable_format??null,
      v.quantity??null, v.duration_seconds??null, v.pricing_unit??null, v.currency??null,
      v.pricing_method??null, v.production_mode??null, v.production_tier??null,
      v.package_price??null, v.production_fee??null, v.publishing_fee??null,
      v.talent_fee??null, v.cross_posting??null, v.stories_included??null,
      v.collaboration_fee??null, v.permanence??null, v.rights_package??null,
      v.tax_treatment??null, v.valid_until??null, v.notes??null,
    ],
    db,
  );

// ── Production packages ────────────────────────────────────────────────────────

export const getProductionPackages = (influencerId) =>
  rows("SELECT * FROM influencer_production_packages WHERE influencer_id = ? ORDER BY id", [influencerId]);

export const deleteProductionPackages = (influencerId, db) =>
  rows("DELETE FROM influencer_production_packages WHERE influencer_id = ?", [influencerId], db);

export const insertProductionPackage = (influencerId, v, db) =>
  rows(
    `INSERT INTO influencer_production_packages
      (influencer_id,package_name,tier,camera_equipment,resolution,aspect_ratios,audio,
       lighting,crew,editing,scriptwriting,voiceover,subtitles,graphics,licensed_music,
       location,props,talent,raw_footage,delivery_formats,revisions,turnaround_days,
       sample_urls,addons,quality_review_status,notes)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [
      influencerId, v.package_name??null, v.tier??null, v.camera_equipment??null,
      v.resolution??null,
      v.aspect_ratios != null ? JSON.stringify(v.aspect_ratios) : null,
      v.audio??null, v.lighting??null, v.crew??null, v.editing??null,
      v.scriptwriting??null, v.voiceover??null, v.subtitles??null, v.graphics??null,
      v.licensed_music??null, v.location??null, v.props??null, v.talent??null,
      v.raw_footage??null,
      v.delivery_formats != null ? JSON.stringify(v.delivery_formats) : null,
      v.revisions??null, v.turnaround_days??null,
      v.sample_urls != null ? JSON.stringify(v.sample_urls) : null,
      v.addons != null ? JSON.stringify(v.addons) : null,
      v.quality_review_status??null, v.notes??null,
    ],
    db,
  );

// ── Brand relationships ────────────────────────────────────────────────────────

export const getBrandRelationships = (influencerId) =>
  rows("SELECT * FROM influencer_brand_relationships WHERE influencer_id = ? ORDER BY id", [influencerId]);

export const deleteBrandRelationships = (influencerId, db) =>
  rows("DELETE FROM influencer_brand_relationships WHERE influencer_id = ?", [influencerId], db);

export const insertBrandRelationship = (influencerId, v, db) =>
  rows(
    `INSERT INTO influencer_brand_relationships
      (influencer_id,brand_name,parent_company,category,status,exclusivity,restrictions,territories,notes)
     VALUES (?,?,?,?,?,?,?,?,?)`,
    [
      influencerId, v.brand_name??null, v.parent_company??null, v.category??null,
      v.status??null, v.exclusivity??null, v.restrictions??null,
      v.territories != null ? JSON.stringify(v.territories) : null, v.notes??null,
    ],
    db,
  );

// ── Portfolio works ────────────────────────────────────────────────────────────

export const getPortfolioWorks = (influencerId) =>
  rows("SELECT * FROM influencer_portfolio_works WHERE influencer_id = ? ORDER BY id", [influencerId]);

export const deletePortfolioWorks = (influencerId, db) =>
  rows("DELETE FROM influencer_portfolio_works WHERE influencer_id = ?", [influencerId], db);

export const insertPortfolioWork = (influencerId, v, db) =>
  rows(
    `INSERT INTO influencer_portfolio_works
      (influencer_id,title,client_name,work_url,creator_role,disclosure_permitted,notes)
     VALUES (?,?,?,?,?,?,?)`,
    [influencerId, v.title??null, v.client_name??null, v.work_url??null,
     v.creator_role??null, v.disclosure_permitted??null, v.notes??null],
    db,
  );

// ── Ventures ───────────────────────────────────────────────────────────────────

export const getVentures = (influencerId) =>
  rows("SELECT * FROM influencer_ventures WHERE influencer_id = ? ORDER BY id", [influencerId]);

export const deleteVentures = (influencerId, db) =>
  rows("DELETE FROM influencer_ventures WHERE influencer_id = ?", [influencerId], db);

export const insertVenture = (influencerId, v, db) =>
  rows(
    `INSERT INTO influencer_ventures (influencer_id,venture_type,name,description,url)
     VALUES (?,?,?,?,?)`,
    [influencerId, v.venture_type??"other", v.name??null, v.description??null, v.url??null],
    db,
  );

// ── Rights & terms ─────────────────────────────────────────────────────────────

export const getRightsTerms = (influencerId) =>
  one("SELECT * FROM influencer_rights_terms WHERE influencer_id = ?", [influencerId]);

export const upsertRightsTerms = (influencerId, v, db) => {
  const cols = [
    "organic_reposting","paid_advertising","creator_handle_ads","usage_duration",
    "usage_territory","usage_channels","editing_permitted","ai_likeness",
    "raw_footage_rights","exclusivity_pricing","exclusivity_currency","revision_terms",
    "reshoot_terms","cancellation_policy","payment_terms","advance_percentage",
    "tax_registered","tax_number","currency","travel_policy","barter_accepted",
    "barter_preferences","pr_gifting_accepted","pr_gifting_preferences",
  ];
  const jsonCols = new Set(["usage_channels"]);
  const vals = cols.map((c) =>
    jsonCols.has(c) && v[c] != null ? JSON.stringify(v[c]) : (v[c] ?? null),
  );
  const updates = cols.map((c) => `${c}=VALUES(${c})`).join(",");
  return rows(
    `INSERT INTO influencer_rights_terms (influencer_id,${cols.join(",")})
     VALUES (?,${cols.map(() => "?").join(",")})
     ON DUPLICATE KEY UPDATE ${updates}`,
    [influencerId, ...vals],
    db,
  );
};

// ── Availability ───────────────────────────────────────────────────────────────

export const getAvailability = (influencerId) =>
  one("SELECT * FROM influencer_availability WHERE influencer_id = ?", [influencerId]);

export const upsertAvailability = (influencerId, v, db) => {
  const cols = [
    "availability_status","next_available_date","notice_period_days","monthly_capacity",
    "available_days","timezone","travel_willing","remote_production",
    "preferred_industries","excluded_industries","campaign_preferences",
  ];
  const jsonCols = new Set(["available_days","preferred_industries","excluded_industries"]);
  const vals = cols.map((c) =>
    jsonCols.has(c) && v[c] != null ? JSON.stringify(v[c]) : (v[c] ?? null),
  );
  const updates = cols.map((c) => `${c}=VALUES(${c})`).join(",");
  return rows(
    `INSERT INTO influencer_availability (influencer_id,${cols.join(",")})
     VALUES (?,${cols.map(() => "?").join(",")})
     ON DUPLICATE KEY UPDATE ${updates}`,
    [influencerId, ...vals],
    db,
  );
};

// ── Blackout periods ───────────────────────────────────────────────────────────

export const getBlackoutPeriods = (influencerId) =>
  rows("SELECT * FROM influencer_blackout_periods WHERE influencer_id = ? ORDER BY start_date", [influencerId]);

export const deleteBlackoutPeriods = (influencerId, db) =>
  rows("DELETE FROM influencer_blackout_periods WHERE influencer_id = ?", [influencerId], db);

export const insertBlackoutPeriod = (influencerId, v, db) =>
  rows(
    "INSERT INTO influencer_blackout_periods (influencer_id,start_date,end_date,reason) VALUES (?,?,?,?)",
    [influencerId, v.start_date, v.end_date, v.reason??null],
    db,
  );

// ── Consent events ─────────────────────────────────────────────────────────────

export const insertConsentEvent = (influencerId, type, details, ip, ua, db) =>
  rows(
    `INSERT INTO influencer_consent_events
      (influencer_id,event_type,consent_version,ip_address,user_agent,details)
     VALUES (?,?,?,?,?,?)`,
    [influencerId, type, "1.0", ip??null, ua??null,
     details ? JSON.stringify(details) : null],
    db,
  );

export const getConsentEvents = (influencerId) =>
  rows(
    "SELECT * FROM influencer_consent_events WHERE influencer_id = ? ORDER BY created_at DESC",
    [influencerId],
  );

// ── Full library fetch ─────────────────────────────────────────────────────────

export async function getLibraryProfile(influencerId) {
  const [profile, onboarding, accounts, rateCards, packages, brands, portfolio,
         ventures, rights, availability, blackouts, consent] = await Promise.all([
    one("SELECT * FROM influencers WHERE id = ?", [influencerId]),
    getOnboarding(influencerId),
    rows(
      "SELECT * FROM influencer_social_accounts WHERE influencer_id = ? ORDER BY provider",
      [influencerId],
    ),
    getRateCards(influencerId),
    getProductionPackages(influencerId),
    getBrandRelationships(influencerId),
    getPortfolioWorks(influencerId),
    getVentures(influencerId),
    getRightsTerms(influencerId),
    getAvailability(influencerId),
    getBlackoutPeriods(influencerId),
    getConsentEvents(influencerId),
  ]);
  if (!profile) return null;
  return {
    profile, onboarding: onboarding ?? null, accounts,
    rateCards, packages, brands, portfolio, ventures,
    rights: rights ?? null, availability: availability ?? null,
    blackouts, consent,
  };
}

export async function listLibrary({ q, page, reviewStatus }) {
  const like = `%${q ?? ""}%`;
  const conditions = [
    "(i.name LIKE ? OR COALESCE(io.email,'') LIKE ? OR COALESCE(io.display_name,'') LIKE ?)",
  ];
  const args = [like, like, like];
  if (reviewStatus) {
    conditions.push("io.review_status = ?");
    args.push(reviewStatus);
  }
  const where = `WHERE i.active = 1 AND ${conditions.join(" AND ")}`;
  const pageSize = 20;
  const offset = (page - 1) * pageSize;
  const items = await rows(
    `SELECT i.id, i.name, i.gender, i.categories, i.location, i.pr_package_available,
            io.display_name, io.email, io.review_status, io.submitted_at,
            io.public_profile_permission, io.terms_accepted,
            i.created_at, i.updated_at
     FROM influencers i
     LEFT JOIN influencer_onboarding io ON io.influencer_id = i.id
     ${where}
     ORDER BY i.name, i.id
     LIMIT ? OFFSET ?`,
    [...args, pageSize, offset],
  );
  const total = await one(
    `SELECT COUNT(*) total FROM influencers i
     LEFT JOIN influencer_onboarding io ON io.influencer_id = i.id
     ${where}`,
    args,
  );
  if (items.length) {
    const ids = items.map((x) => x.id);
    const accounts = await rows(
      `SELECT influencer_id, provider, handle, display_name, profile_url, followers
       FROM influencer_social_accounts
       WHERE influencer_id IN (${ids.map(() => "?").join(",")})
       ORDER BY provider`,
      ids,
    );
    for (const item of items)
      item.accounts = accounts.filter((a) => String(a.influencer_id) === String(item.id));
  }
  return { items, total: Number(total.total), page };
}

// ── Duplicate detection ────────────────────────────────────────────────────────

export async function findExistingInfluencer(email, name) {
  if (email) {
    const byEmail = await one(
      `SELECT i.id FROM influencers i
       JOIN influencer_onboarding io ON io.influencer_id = i.id
       WHERE io.email = ? LIMIT 1`,
      [email],
    );
    if (byEmail) return byEmail.id;
  }
  if (name) {
    const byName = await rows(
      "SELECT id FROM influencers WHERE name = ? AND active = 1 LIMIT 2",
      [name],
    );
    if (byName.length === 1) return byName[0].id;
  }
  return null;
}
