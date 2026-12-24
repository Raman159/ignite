import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { API_ORIGIN } from "../../../api/client.js";
import { FORM_SECTIONS } from "../../../data/onboarding-form.js";
import { FormShell } from "./FormShell.jsx";
import { SectionProfile } from "./SectionProfile.jsx";
import { SectionSocial } from "./SectionSocial.jsx";
import { SectionRates } from "./SectionRates.jsx";
import { SectionProduction } from "./SectionProduction.jsx";
import { SectionBrand } from "./SectionBrand.jsx";
import { SectionRights } from "./SectionRights.jsx";
import { SectionAvailability } from "./SectionAvailability.jsx";

function prefillProfile(profile, onboarding) {
  return {
    name: profile?.name || "",
    display_name: onboarding?.display_name || profile?.name || "",
    legal_name: onboarding?.legal_name || "",
    gender: profile?.gender || "",
    bio: profile?.bio || "",
    email: onboarding?.email || "",
    phone: onboarding?.phone || "",
    whatsapp: onboarding?.whatsapp || "",
    contact_preference: onboarding?.contact_preference || "",
    country: onboarding?.country || "",
    province: onboarding?.province || "",
    district: onboarding?.district || "",
    city: onboarding?.city || "",
    location: profile?.location || "",
    languages: onboarding?.languages || [],
    niches: onboarding?.niches || [],
    creator_types: onboarding?.creator_types || [],
    categories: profile?.categories || [],
    age_confirmed: Boolean(onboarding?.age_confirmed),
    representation: onboarding?.representation || "self",
    manager_name: onboarding?.manager_name || "",
    manager_email: onboarding?.manager_email || "",
    manager_phone: onboarding?.manager_phone || "",
    agency_name: onboarding?.agency_name || "",
    pr_package_available: Boolean(profile?.pr_package_available),
    pr_package_location: profile?.pr_package_location || "",
    pr_dispatch_requested: Boolean(onboarding?.pr_dispatch_requested),
    pr_delivery_address: onboarding?.pr_delivery_address || "",
    pr_delivery_notes: onboarding?.pr_delivery_notes || "",
    tiktok_work_url: profile?.tiktok_work_url || "",
    instagram_reels_url: profile?.instagram_reels_url || "",
    work_url: profile?.work_url || "",
    terms_accepted: Boolean(onboarding?.terms_accepted),
    privacy_accepted: Boolean(onboarding?.privacy_accepted),
    marketing_consent: Boolean(onboarding?.marketing_consent),
    public_profile_permission: Boolean(onboarding?.public_profile_permission),
    portfolio_display_permission: Boolean(onboarding?.portfolio_display_permission),
    advertising_disclosure_agreed: Boolean(onboarding?.advertising_disclosure_agreed),
  };
}

function prefillSocial(accounts) {
  return (accounts || []).map((a) => ({
    provider: a.provider || "",
    profile_url: a.profile_url || "",
    handle: a.handle || "",
    display_name: a.display_name || "",
    followers: a.followers || "",
    account_type: "",
  }));
}

export function EditForm() {
  const { token } = useParams();
  const [status, setStatus] = useState("loading");
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`${API_ORIGIN}/api/v1/public/form/edit/${token}`)
      .then((r) => r.json())
      .then((j) => {
        if (!j.data) { setStatus("invalid"); return; }
        const d = j.data;
        setFormData({
          profile: prefillProfile(d.profile, d.onboarding),
          social_accounts: prefillSocial(d.accounts),
          rate_cards: d.rateCards || [],
          production_packages: d.packages || [],
          brand_relationships: d.brands || [],
          portfolio_works: d.portfolio || [],
          ventures: d.ventures || [],
          rights_terms: d.rights || {},
          availability: d.availability || {},
          blackout_periods: d.blackouts || [],
        });
        setStatus("valid");
      })
      .catch(() => setStatus("invalid"));
  }, [token]);

  function patch(key, val) {
    setFormData((prev) => ({ ...prev, [key]: val }));
  }

  async function handleSubmit() {
    setSubmitting(true);
    setError("");
    try {
      const body = {
        ...formData,
        social_accounts: formData.social_accounts.map(({ provider, profile_url }) => ({
          provider,
          profile_url,
        })),
      };
      const res = await fetch(`${API_ORIGIN}/api/v1/public/form/edit/${token}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Ignite-Request": "1",
        },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Submission failed.");
      setSubmitted(true);
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (status === "loading") {
    return <div className="flex min-h-screen items-center justify-center"><p className="text-muted">Loading your profile…</p></div>;
  }
  if (status === "invalid") {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="max-w-md text-center">
          <h1 className="mb-2 text-xl font-bold">Link unavailable</h1>
          <p className="text-sm text-muted">This edit link is invalid, expired, or has already been used.</p>
        </div>
      </div>
    );
  }
  if (submitted) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="max-w-md text-center">
          <div className="mb-4 text-5xl">✅</div>
          <h1 className="mb-2 text-2xl font-bold">Profile updated!</h1>
          <p className="text-sm text-muted">Your changes have been saved and are under review.</p>
        </div>
      </div>
    );
  }

  const isLastStep = step === FORM_SECTIONS.length;

  function renderSection() {
    switch (step) {
      case 1: return <SectionProfile data={formData.profile} onChange={(v) => patch("profile", v)} />;
      case 2: return <SectionSocial data={formData.social_accounts} onChange={(v) => patch("social_accounts", v)} />;
      case 3: return <SectionRates data={formData.rate_cards} onChange={(v) => patch("rate_cards", v)} />;
      case 4: return <SectionProduction data={formData.production_packages} onChange={(v) => patch("production_packages", v)} />;
      case 5: return (
        <SectionBrand
          brands={formData.brand_relationships}
          portfolio={formData.portfolio_works}
          ventures={formData.ventures}
          onChange={({ brands, portfolio, ventures }) =>
            setFormData((prev) => ({ ...prev, brand_relationships: brands, portfolio_works: portfolio, ventures }))
          }
        />
      );
      case 6: return <SectionRights data={formData.rights_terms} onChange={(v) => patch("rights_terms", v)} />;
      case 7: return (
        <SectionAvailability
          availability={formData.availability}
          blackouts={formData.blackout_periods}
          onChange={({ availability, blackouts }) =>
            setFormData((prev) => ({ ...prev, availability, blackout_periods: blackouts }))
          }
        />
      );
      default: return null;
    }
  }

  return (
    <FormShell step={step} title="Update Your Profile" subtitle="Your existing information is pre-filled. Update any sections and submit.">
      <div className="panel mb-6">{renderSection()}</div>
      {error && <div role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      <div className="flex items-center justify-between gap-3">
        <button type="button" className="btn-light" disabled={step === 1} onClick={() => setStep((s) => s - 1)}>Previous</button>
        {isLastStep ? (
          <button type="button" className="btn-primary" disabled={submitting} onClick={handleSubmit}>
            {submitting ? "Saving…" : "Save Changes"}
          </button>
        ) : (
          <button type="button" className="btn-primary" onClick={() => setStep((s) => s + 1)}>Next</button>
        )}
      </div>
    </FormShell>
  );
}
