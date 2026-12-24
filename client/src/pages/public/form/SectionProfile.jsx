import React, { useState } from "react";
import { Field } from "../../../components/ui.jsx";
import {
  CREATOR_TYPES, LANGUAGES, NICHES, COUNTRIES,
  showManagerFields, showAgencyName, showPrDelivery,
} from "../../../data/onboarding-form.js";

function MultiSelect({ label, options, value = [], onChange }) {
  return (
    <div>
      <p className="mb-2 text-sm font-medium">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const active = value.includes(opt);
          return (
            <button
              key={opt}
              type="button"
              onClick={() =>
                onChange(active ? value.filter((v) => v !== opt) : [...value, opt])
              }
              className={`rounded-full border px-3 py-1.5 text-sm transition ${
                active
                  ? "border-accent bg-accent-soft font-medium text-accent"
                  : "bg-white hover:bg-gray-50"
              }`}
            >
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function SectionProfile({ data, onChange }) {
  const set = (key, val) => onChange({ ...data, [key]: val });

  return (
    <div className="grid gap-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Display / Professional Name *">
          <input
            value={data.display_name || ""}
            onChange={(e) => set("display_name", e.target.value)}
            maxLength={160}
            required
          />
        </Field>
        <Field label="Legal Name">
          <input
            value={data.legal_name || ""}
            onChange={(e) => set("legal_name", e.target.value)}
            maxLength={160}
          />
        </Field>
      </div>

      <Field label="Bio">
        <textarea
          rows={3}
          className="resize-none"
          value={data.bio || ""}
          onChange={(e) => set("bio", e.target.value)}
          maxLength={3000}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Email *">
          <input
            type="email"
            value={data.email || ""}
            onChange={(e) => set("email", e.target.value)}
            maxLength={254}
            required
          />
        </Field>
        <Field label="Phone">
          <input
            type="tel"
            inputMode="numeric"
            pattern="[0-9]{1,10}"
            title="Enter up to 10 digits."
            value={data.phone || ""}
            onChange={(e) => set("phone", e.target.value.replace(/\D/g, "").slice(0, 10))}
            maxLength={10}
          />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="WhatsApp">
          <input
            type="tel"
            inputMode="numeric"
            pattern="[0-9]{1,10}"
            title="Enter up to 10 digits."
            value={data.whatsapp || ""}
            onChange={(e) => set("whatsapp", e.target.value.replace(/\D/g, "").slice(0, 10))}
            maxLength={10}
          />
        </Field>
        <Field label="Preferred Contact">
          <select
            value={data.contact_preference || ""}
            onChange={(e) => set("contact_preference", e.target.value)}
          >
            <option value="">Select…</option>
            <option value="email">Email</option>
            <option value="phone">Phone</option>
            <option value="whatsapp">WhatsApp</option>
          </select>
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Country">
          <select
            value={data.country || ""}
            onChange={(e) => set("country", e.target.value)}
          >
            <option value="">Select…</option>
            {COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Province / State">
          <input
            value={data.province || ""}
            onChange={(e) => set("province", e.target.value)}
            maxLength={80}
          />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="District">
          <input
            value={data.district || ""}
            onChange={(e) => set("district", e.target.value)}
            maxLength={80}
          />
        </Field>
        <Field label="City">
          <input
            value={data.city || ""}
            onChange={(e) => set("city", e.target.value)}
            maxLength={80}
            required
          />
        </Field>
      </div>

      <Field label="Gender">
        <select
          value={data.gender || ""}
          onChange={(e) => set("gender", e.target.value)}
        >
          <option value="">Not specified</option>
          <option value="f">Female</option>
          <option value="m">Male</option>
          <option value="other">Other</option>
        </select>
      </Field>

      <MultiSelect
        label="Creator Types"
        options={CREATOR_TYPES}
        value={data.creator_types || []}
        onChange={(v) => set("creator_types", v)}
      />

      <MultiSelect
        label="Niches / Categories"
        options={NICHES}
        value={data.niches || []}
        onChange={(v) => set("niches", v)}
      />

      <MultiSelect
        label="Languages"
        options={LANGUAGES}
        value={data.languages || []}
        onChange={(v) => set("languages", v)}
      />

      <div className="rounded-xl border p-4">
        <p className="mb-3 font-medium">Representation</p>
        <Field label="Represented by">
          <select
            value={data.representation || "self"}
            onChange={(e) => set("representation", e.target.value)}
          >
            <option value="self">Self-represented</option>
            <option value="manager">Manager</option>
            <option value="agency">Agency</option>
          </select>
        </Field>
        {showManagerFields(data.representation) && (
          <div className="mt-4 grid gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Manager Name">
                <input
                  value={data.manager_name || ""}
                  onChange={(e) => set("manager_name", e.target.value)}
                  maxLength={160}
                />
              </Field>
              <Field label="Manager Email">
                <input
                  type="email"
                  value={data.manager_email || ""}
                  onChange={(e) => set("manager_email", e.target.value)}
                  maxLength={254}
                />
              </Field>
            </div>
            <Field label="Manager Phone">
              <input
                type="tel"
                inputMode="numeric"
                pattern="[0-9]{1,10}"
                title="Enter up to 10 digits."
                value={data.manager_phone || ""}
                onChange={(e) => set("manager_phone", e.target.value.replace(/\D/g, "").slice(0, 10))}
                maxLength={10}
              />
            </Field>
            {showAgencyName(data.representation) && (
              <Field label="Agency Name">
                <input
                  value={data.agency_name || ""}
                  onChange={(e) => set("agency_name", e.target.value)}
                  maxLength={160}
                />
              </Field>
            )}
          </div>
        )}
      </div>

      <div className="rounded-xl border p-4">
        <p className="mb-3 font-medium">PR Package</p>
        <Field label="PR package available? *">
          <select
            value={data.pr_package_available === true ? "yes" : data.pr_package_available === false ? "no" : ""}
            onChange={(e) => set("pr_package_available", e.target.value === "" ? undefined : e.target.value === "yes")}
            required
          >
            <option value="">Select…</option>
            <option value="no">No</option>
            <option value="yes">Yes</option>
          </select>
        </Field>
        {data.pr_package_available && (
          <div className="mt-4 grid gap-4">
            <Field label="PR Package Location *">
              <input
                value={data.pr_package_location || ""}
                onChange={(e) => set("pr_package_location", e.target.value)}
                maxLength={160}
                required
              />
            </Field>
            <Field label="Request PR dispatch? *">
              <select
                value={data.pr_dispatch_requested === true ? "yes" : data.pr_dispatch_requested === false ? "no" : ""}
                onChange={(e) => set("pr_dispatch_requested", e.target.value === "" ? undefined : e.target.value === "yes")}
                required
              >
                <option value="">Select…</option>
                <option value="no">No</option>
                <option value="yes">Yes</option>
              </select>
            </Field>
            {showPrDelivery(data.pr_dispatch_requested) && (
              <div className="grid gap-4">
                <Field label="Delivery Address *">
                  <textarea
                    rows={2}
                    className="resize-none"
                    value={data.pr_delivery_address || ""}
                    onChange={(e) => set("pr_delivery_address", e.target.value)}
                    maxLength={2000}
                    required
                  />
                </Field>
                <Field label="Delivery Notes">
                  <input
                    value={data.pr_delivery_notes || ""}
                    onChange={(e) => set("pr_delivery_notes", e.target.value)}
                    maxLength={500}
                  />
                </Field>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="rounded-xl border p-4">
        <p className="mb-3 font-medium">Consent & Permissions</p>
        <div className="grid gap-5">
          <div className="grid gap-3 rounded-lg bg-gray-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Required acknowledgments</p>
            {[
              ["age_confirmed", "I confirm I am 18 years of age or older", true],
              ["terms_accepted", "I accept the Terms and Conditions", true],
              ["privacy_accepted", "I accept the Privacy Policy", true],
            ].map(([key, label, required]) => (
              <label key={key} className="flex items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-gray-300 text-accent focus:ring-accent"
                  checked={Boolean(data[key])}
                  onChange={(e) => set(key, e.target.checked)}
                  required={required}
                />
                <span>{label}{required && <span className="text-red-600"> *</span>}</span>
              </label>
            ))}
          </div>
          <div className="grid gap-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Optional consent and permissions</p>
            {[
              ["marketing_consent", "I agree to receive marketing communications"],
              ["public_profile_permission", "I permit Ignite to display my profile publicly"],
              ["portfolio_display_permission", "I permit Ignite to display my portfolio"],
              ["advertising_disclosure_agreed", "I agree to follow advertising disclosure requirements"],
            ].map(([key, label]) => (
              <label key={key} className="flex items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-gray-300 text-accent focus:ring-accent"
                  checked={Boolean(data[key])}
                  onChange={(e) => set(key, e.target.checked)}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
