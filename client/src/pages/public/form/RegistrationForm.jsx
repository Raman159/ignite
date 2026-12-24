import React, { useEffect, useRef, useState } from "react";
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

const DRAFT_KEY = (token) => `ignite_form_draft_${token}`;

function loadDraft(token) {
  try { return JSON.parse(localStorage.getItem(DRAFT_KEY(token)) || "null"); } catch { return null; }
}
function saveDraft(token, state) {
  try { localStorage.setItem(DRAFT_KEY(token), JSON.stringify(state)); } catch {}
}
function clearDraft(token) {
  try { localStorage.removeItem(DRAFT_KEY(token)); } catch {}
}

const emptyState = () => ({
  profile: {},
  social_accounts: [],
  rate_cards: [],
  production_packages: [],
  brand_relationships: [],
  portfolio_works: [],
  ventures: [],
  rights_terms: {},
  availability: {},
  blackout_periods: [],
});

export function RegistrationForm() {
  const { token } = useParams();
  const [tokenStatus, setTokenStatus] = useState("loading"); // loading | valid | invalid
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState(() => loadDraft(token) || emptyState());
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [socialAccountFailures, setSocialAccountFailures] = useState([]);
  const formRef = useRef(null);

  useEffect(() => {
    fetch(`${API_ORIGIN}/api/v1/public/form/register/${token}`)
      .then((r) => r.json())
      .then((j) => {
        if (j.data) setTokenStatus("valid");
        else setTokenStatus("invalid");
      })
      .catch(() => setTokenStatus("invalid"));
  }, [token]);

  useEffect(() => {
    if (tokenStatus === "valid") saveDraft(token, formData);
  }, [formData, token, tokenStatus]);

  function patch(key, val) {
    setFormData((prev) => ({ ...prev, [key]: val }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const body = {
        profile: formData.profile,
        social_accounts: formData.social_accounts.map(({ provider, profile_url }) => ({
          provider,
          profile_url,
        })),
        rate_cards: formData.rate_cards,
        production_packages: formData.production_packages,
        brand_relationships: formData.brand_relationships,
        portfolio_works: formData.portfolio_works,
        ventures: formData.ventures,
        rights_terms: formData.rights_terms,
        availability: formData.availability,
        blackout_periods: formData.blackout_periods,
      };
      const res = await fetch(`${API_ORIGIN}/api/v1/public/form/register/${token}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Ignite-Request": "1",
        },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Submission failed.");
      setSocialAccountFailures(json.data?.social_account_failures || []);
      clearDraft(token);
      setSubmitted(true);
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (tokenStatus === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-muted">Verifying link…</p>
      </div>
    );
  }

  if (tokenStatus === "invalid") {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="max-w-md text-center">
          <h1 className="mb-2 text-xl font-bold">Link unavailable</h1>
          <p className="text-sm text-muted">This registration link is invalid, expired, or has already been used.</p>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="max-w-md text-center">
          <div className="mb-4 text-5xl">🎉</div>
          <h1 className="mb-2 text-2xl font-bold">Registration complete!</h1>
          <p className="text-sm text-muted">Your profile has been submitted and is under review. You will be contacted once it has been verified.</p>
          {socialAccountFailures.length > 0 && (
            <p className="mt-3 text-sm text-amber-700">
              Your social profile links were saved, but follower details could not be fetched for every account. They can be refreshed later.
            </p>
          )}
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
          onChange={({ brands, portfolio, ventures }) => {
            setFormData((prev) => ({ ...prev, brand_relationships: brands, portfolio_works: portfolio, ventures }));
          }}
        />
      );
      case 6: return <SectionRights data={formData.rights_terms} onChange={(v) => patch("rights_terms", v)} />;
      case 7: return (
        <SectionAvailability
          availability={formData.availability}
          blackouts={formData.blackout_periods}
          onChange={({ availability, blackouts }) => {
            setFormData((prev) => ({ ...prev, availability, blackout_periods: blackouts }));
          }}
        />
      );
      default: return null;
    }
  }

  return (
    <FormShell
      step={step}
      title="Influencer Registration"
      subtitle="Complete all sections to register as an influencer on Ignite."
    >
      <form ref={formRef} onSubmit={handleSubmit}>
        <div className="panel mb-6">
          {renderSection()}
        </div>

        {error && (
          <div role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>
        )}

        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            className="btn-light"
            disabled={step === 1}
            onClick={() => setStep((s) => s - 1)}
          >
            Previous
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              className="btn-light text-xs"
              onClick={() => saveDraft(token, formData)}
            >
              Save draft
            </button>
            {isLastStep ? (
              <button
                type="submit"
                className="btn-primary"
                disabled={submitting}
              >
                {submitting ? "Submitting…" : "Submit Registration"}
              </button>
            ) : (
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  if (formRef.current?.reportValidity())
                    setStep((s) => s + 1);
                }}
              >
                Next
              </button>
            )}
          </div>
        </div>
      </form>
    </FormShell>
  );
}
