import React from "react";
import { Field } from "../../../components/ui.jsx";
import { CURRENCIES, RIGHTS_OPTIONS, showAdvancePercentage } from "../../../data/onboarding-form.js";

const rightsLabel = { yes: "Yes", no: "No", ask: "Ask / Negotiate" };

function RightsSelect({ label, value, onChange }) {
  return (
    <Field label={label}>
      <select value={value || ""} onChange={(e) => onChange(e.target.value)}>
        <option value="">Not specified</option>
        {RIGHTS_OPTIONS.map((o) => <option key={o} value={o}>{rightsLabel[o]}</option>)}
      </select>
    </Field>
  );
}

export function SectionRights({ data = {}, onChange }) {
  const set = (key, val) => onChange({ ...data, [key]: val });
  return (
    <div className="grid gap-6">
      <section className="grid gap-4">
        <h3 className="font-semibold">Usage Rights</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <RightsSelect label="Organic Reposting" value={data.organic_reposting} onChange={(v) => set("organic_reposting", v)} />
          <RightsSelect label="Paid Advertising" value={data.paid_advertising} onChange={(v) => set("paid_advertising", v)} />
          <RightsSelect label="Creator Handle Ads" value={data.creator_handle_ads} onChange={(v) => set("creator_handle_ads", v)} />
          <RightsSelect label="Editing Permitted" value={data.editing_permitted} onChange={(v) => set("editing_permitted", v)} />
          <RightsSelect label="AI / Synthetic Likeness" value={data.ai_likeness} onChange={(v) => set("ai_likeness", v)} />
          <RightsSelect label="Raw Footage Rights" value={data.raw_footage_rights} onChange={(v) => set("raw_footage_rights", v)} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Usage Duration">
            <input value={data.usage_duration || ""} onChange={(e) => set("usage_duration", e.target.value)} placeholder="e.g. 12 months" maxLength={100} />
          </Field>
          <Field label="Usage Territory">
            <input value={data.usage_territory || ""} onChange={(e) => set("usage_territory", e.target.value)} placeholder="e.g. Nepal, Global" maxLength={160} />
          </Field>
        </div>
      </section>

      <section className="grid gap-4">
        <h3 className="font-semibold">Exclusivity Pricing</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Exclusivity Price">
            <input type="number" min="0" step="0.01" value={data.exclusivity_pricing ?? ""} onChange={(e) => set("exclusivity_pricing", e.target.value ? Number(e.target.value) : null)} />
          </Field>
          <Field label="Currency">
            <select value={data.exclusivity_currency || ""} onChange={(e) => set("exclusivity_currency", e.target.value)}>
              <option value="">Select…</option>
              {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>
        </div>
      </section>

      <section className="grid gap-4">
        <h3 className="font-semibold">Commercial Terms</h3>
        <Field label="Revision Terms">
          <textarea rows={2} className="resize-none" value={data.revision_terms || ""} onChange={(e) => set("revision_terms", e.target.value)} maxLength={2000} />
        </Field>
        <Field label="Reshoot Terms">
          <textarea rows={2} className="resize-none" value={data.reshoot_terms || ""} onChange={(e) => set("reshoot_terms", e.target.value)} maxLength={2000} />
        </Field>
        <Field label="Cancellation Policy">
          <textarea rows={2} className="resize-none" value={data.cancellation_policy || ""} onChange={(e) => set("cancellation_policy", e.target.value)} maxLength={2000} />
        </Field>
        <Field label="Payment Terms">
          <textarea rows={2} className="resize-none" value={data.payment_terms || ""} onChange={(e) => set("payment_terms", e.target.value)} maxLength={2000} />
        </Field>
        {showAdvancePercentage(data.payment_terms) && (
          <Field label="Advance Percentage (%)">
            <input type="number" min="0" max="100" value={data.advance_percentage ?? ""} onChange={(e) => set("advance_percentage", e.target.value ? Number(e.target.value) : null)} />
          </Field>
        )}
      </section>

      <section className="grid gap-4">
        <h3 className="font-semibold">Tax & Currency</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex items-center gap-2 pt-2">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={Boolean(data.tax_registered)} onChange={(e) => set("tax_registered", e.target.checked)} />
              Tax registered
            </label>
          </div>
          {data.tax_registered && (
            <Field label="Tax Number">
              <input value={data.tax_number || ""} onChange={(e) => set("tax_number", e.target.value)} maxLength={50} />
            </Field>
          )}
        </div>
        <Field label="Preferred Currency">
          <select value={data.currency || ""} onChange={(e) => set("currency", e.target.value)}>
            <option value="">Select…</option>
            {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </Field>
      </section>

      <section className="grid gap-4">
        <h3 className="font-semibold">Other Preferences</h3>
        <Field label="Travel Policy">
          <textarea rows={2} className="resize-none" value={data.travel_policy || ""} onChange={(e) => set("travel_policy", e.target.value)} maxLength={2000} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={Boolean(data.barter_accepted)} onChange={(e) => set("barter_accepted", e.target.checked)} />
              Barter accepted
            </label>
            {data.barter_accepted && (
              <div className="mt-2">
                <Field label="Barter Preferences">
                  <textarea rows={2} className="resize-none" value={data.barter_preferences || ""} onChange={(e) => set("barter_preferences", e.target.value)} maxLength={2000} />
                </Field>
              </div>
            )}
          </div>
          <div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={Boolean(data.pr_gifting_accepted)} onChange={(e) => set("pr_gifting_accepted", e.target.checked)} />
              PR gifting accepted
            </label>
            {data.pr_gifting_accepted && (
              <div className="mt-2">
                <Field label="PR Gifting Preferences">
                  <textarea rows={2} className="resize-none" value={data.pr_gifting_preferences || ""} onChange={(e) => set("pr_gifting_preferences", e.target.value)} maxLength={2000} />
                </Field>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
