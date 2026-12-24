import { transaction } from "../../config/database.js";
import { fail } from "../../shared/http.js";
import * as repo from "./onboarding.repository.js";
import * as influencerRepo from "../influencers/influencers.repository.js";
import { fetchLinkedAccounts } from "../influencers/influencers.service.js";
import { one as dbOne, rows as dbRows } from "../../config/database.js";

// ── Token management ───────────────────────────────────────────────────────────

export async function generateRegistrationLink(createdBy, baseUrl) {
  const raw = await repo.createFormToken("registration", null, createdBy);
  return { url: `${baseUrl}/register/${raw}` };
}

export async function generateEditLink(influencerId, createdBy, baseUrl) {
  const exists = await dbOne("SELECT id FROM influencers WHERE id = ?", [influencerId]);
  if (!exists) fail(404, "Influencer not found.");
  const raw = await repo.createFormToken("edit", influencerId, createdBy);
  return { url: `${baseUrl}/edit/${raw}` };
}

export async function getTokenInfo(raw) {
  const hash = repo.hashToken(raw);
  const token = await repo.getActiveToken(hash);
  if (!token) fail(404, "This link is invalid, expired, or has already been used.");
  return token;
}

export async function getEditFormData(raw) {
  const token = await getTokenInfo(raw);
  if (token.token_type !== "edit" || !token.influencer_id)
    fail(400, "This is not a valid edit link.");
  const data = await repo.getLibraryProfile(token.influencer_id);
  if (!data) fail(404, "Influencer not found.");
  return { token: { type: token.token_type, influencer_id: token.influencer_id }, ...data };
}

// ── Submission ─────────────────────────────────────────────────────────────────

export async function submitRegistration(raw, body, ip, ua) {
  const hash = repo.hashToken(raw);

  // Atomic single-use: fetch and validate token inside transaction
  const influencerId = await transaction(async (db) => {
    // Re-check token inside transaction to prevent race conditions
    const token = await dbOne(
      `SELECT * FROM influencer_form_tokens
       WHERE token_hash = ? AND status = 'active' AND expires_at > UTC_TIMESTAMP()
       FOR UPDATE`,
      [hash],
      db,
    );
    if (!token) fail(409, "This link is invalid, expired, or has already been used.");
    if (token.token_type !== "registration")
      fail(400, "This is not a registration link.");

    // Duplicate detection
    const existingId = await repo.findExistingInfluencer(
      body.profile?.email ?? null,
      body.profile?.name ?? null,
    );

    let infId;
    if (existingId) {
      infId = String(existingId);
    } else {
      // Create core influencer record (reusing existing insertProfile)
      const profileData = buildInfluencerProfile(body.profile ?? {});
      const result = await influencerRepo.insertProfile(profileData, null, db);
      infId = String(result.insertId);
    }

    // Save all sections
    await saveAllSections(infId, body, db);

    // Invalidate token
    await repo.invalidateToken(hash, db);

    // Log consent
    if (body.profile?.terms_accepted) {
      await repo.insertConsentEvent(infId, "terms_accepted", {
        marketing: body.profile.marketing_consent,
        public_profile: body.profile.public_profile_permission,
        portfolio: body.profile.portfolio_display_permission,
      }, ip, ua, db);
    }

    return infId;
  });

  // Save social accounts outside transaction (may call external APIs)
  const socialSync = await saveAndFetchSocialAccounts(influencerId, body.social_accounts ?? []);

  return {
    influencer_id: influencerId,
    social_account_failures: socialSync.failures,
  };
}

export async function submitEdit(raw, body, ip, ua) {
  const hash = repo.hashToken(raw);

  const influencerId = await transaction(async (db) => {
    const token = await dbOne(
      `SELECT * FROM influencer_form_tokens
       WHERE token_hash = ? AND status = 'active' AND expires_at > UTC_TIMESTAMP()
       FOR UPDATE`,
      [hash],
      db,
    );
    if (!token) fail(409, "This link is invalid, expired, or has already been used.");
    if (token.token_type !== "edit" || !token.influencer_id)
      fail(400, "This is not a valid edit link.");

    const infId = String(token.influencer_id);

    // Update core influencer profile fields
    const profileData = buildInfluencerProfile(body.profile ?? {});
    await influencerRepo.updateProfile(infId, profileData, db);

    // Save all sections
    await saveAllSections(infId, body, db);

    // Invalidate token
    await repo.invalidateToken(hash, db);

    // Log consent update
    await repo.insertConsentEvent(infId, "profile_updated", null, ip, ua, db);

    return infId;
  });

  const socialSync = await saveAndFetchSocialAccounts(influencerId, body.social_accounts ?? []);

  return {
    influencer_id: influencerId,
    social_account_failures: socialSync.failures,
  };
}

// ── Library ────────────────────────────────────────────────────────────────────

export const listLibrary = (q) => repo.listLibrary(q);

export async function getLibraryProfile(influencerId) {
  const data = await repo.getLibraryProfile(influencerId);
  if (!data) fail(404, "Influencer not found.");
  return data;
}

export async function updateReviewStatus(influencerId, status, reviewedBy) {
  await dbRows(
    `UPDATE influencer_onboarding
     SET review_status = ?, reviewed_at = UTC_TIMESTAMP(), reviewed_by = ?
     WHERE influencer_id = ?`,
    [status, reviewedBy, influencerId],
  );
  return { influencer_id: influencerId, review_status: status };
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function buildInfluencerProfile(p) {
  return {
    name: p.name || p.display_name || "Unknown",
    gender: p.gender ?? null,
    bio: p.bio ?? null,
    category: p.categories?.[0] ?? p.category ?? null,
    categories: p.categories ?? (p.category ? [p.category] : []),
    location: p.location ?? buildLocation(p),
    pr_package_available: p.pr_package_available ?? false,
    pr_package_location: p.pr_package_location ?? null,
    tiktok_work_url: p.tiktok_work_url ?? null,
    instagram_reels_url: p.instagram_reels_url ?? null,
    work_url: p.work_url ?? null,
    profile_image_provider: p.profile_image_provider ?? null,
  };
}

function buildLocation(p) {
  return [p.city, p.district, p.province, p.country].filter(Boolean).join(", ") || null;
}

async function saveAllSections(infId, body, db) {
  const now = new Date().toISOString().slice(0, 19).replace("T", " ");

  // Section 1 – extended profile / onboarding
  const p = body.profile ?? {};
  await repo.upsertOnboarding(infId, {
    display_name: p.display_name ?? p.name ?? null,
    legal_name: p.legal_name ?? null,
    email: p.email ?? null,
    phone: p.phone ?? null,
    whatsapp: p.whatsapp ?? null,
    contact_preference: p.contact_preference ?? null,
    country: p.country ?? null,
    province: p.province ?? null,
    district: p.district ?? null,
    city: p.city ?? null,
    languages: p.languages ?? null,
    niches: p.niches ?? null,
    creator_types: p.creator_types ?? null,
    age_confirmed: p.age_confirmed ? 1 : 0,
    representation: p.representation ?? null,
    manager_name: p.manager_name ?? null,
    manager_email: p.manager_email ?? null,
    manager_phone: p.manager_phone ?? null,
    agency_name: p.agency_name ?? null,
    pr_dispatch_requested: p.pr_dispatch_requested ? 1 : 0,
    pr_delivery_address: p.pr_delivery_address ?? null,
    pr_delivery_notes: p.pr_delivery_notes ?? null,
    terms_accepted: p.terms_accepted ? 1 : 0,
    terms_accepted_at: p.terms_accepted ? now : null,
    privacy_accepted: p.privacy_accepted ? 1 : 0,
    marketing_consent: p.marketing_consent ? 1 : 0,
    public_profile_permission: p.public_profile_permission ? 1 : 0,
    portfolio_display_permission: p.portfolio_display_permission ? 1 : 0,
    advertising_disclosure_agreed: p.advertising_disclosure_agreed ? 1 : 0,
    review_status: "submitted",
    submitted_at: now,
  }, db);

  // Section 3 – rate cards (replace all)
  await repo.deleteRateCards(infId, db);
  for (const rc of body.rate_cards ?? [])
    await repo.insertRateCard(infId, rc, db);

  // Section 4 – production packages (replace all)
  await repo.deleteProductionPackages(infId, db);
  for (const pkg of body.production_packages ?? [])
    await repo.insertProductionPackage(infId, pkg, db);

  // Section 5 – brand relationships (replace all)
  await repo.deleteBrandRelationships(infId, db);
  for (const br of body.brand_relationships ?? [])
    await repo.insertBrandRelationship(infId, br, db);

  await repo.deletePortfolioWorks(infId, db);
  for (const pw of body.portfolio_works ?? [])
    await repo.insertPortfolioWork(infId, pw, db);

  await repo.deleteVentures(infId, db);
  for (const v of body.ventures ?? [])
    await repo.insertVenture(infId, v, db);

  // Section 6 – rights & terms
  if (body.rights_terms)
    await repo.upsertRightsTerms(infId, body.rights_terms, db);

  // Section 7 – availability
  if (body.availability)
    await repo.upsertAvailability(infId, body.availability, db);

  await repo.deleteBlackoutPeriods(infId, db);
  for (const bp of body.blackout_periods ?? [])
    await repo.insertBlackoutPeriod(infId, bp, db);
}

async function saveSocialAccounts(influencerId, socialAccounts) {
  if (!socialAccounts.length) return;
  for (const acct of socialAccounts) {
    if (!acct.provider || !acct.profile_url) continue;
    try {
      await transaction(async (db) => {
        const existing = await influencerRepo.getAccount(influencerId, acct.provider, db);
        const accountData = {
          provider: acct.provider,
          handle: acct.handle ?? null,
          display_name: acct.display_name ?? null,
          profile_url: acct.profile_url ?? null,
          profile_image_url: null,
          followers: null,
          source: "manual",
          external_id: null,
        };
        if (existing) {
          await influencerRepo.updateAccount(existing.id, accountData, db);
        } else {
          await influencerRepo.insertAccount(influencerId, accountData, db);
        }
      });
    } catch {
      console.warn("[onboarding] social account save failed", { influencerId, provider: acct.provider });
    }
  }
}

async function saveAndFetchSocialAccounts(influencerId, socialAccounts) {
  await saveSocialAccounts(influencerId, socialAccounts);
  const links = socialAccounts.filter((account) => account.provider && account.profile_url);
  try {
    return await fetchLinkedAccounts(influencerId, links);
  } catch (error) {
    console.error("[onboarding] social profile enrichment failed", {
      influencerId,
      errorName: error?.name || "Error",
    });
    return {
      accounts: [],
      failures: links.map(({ provider }) => ({
        provider,
        message: "The profile URL was saved, but current account statistics could not be fetched.",
      })),
    };
  }
}
