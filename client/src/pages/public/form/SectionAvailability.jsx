import React from "react";
import { Plus, Trash2 } from "lucide-react";
import { Field } from "../../../components/ui.jsx";
import { DAYS_OF_WEEK, TIMEZONES, NICHES } from "../../../data/onboarding-form.js";

function MultiToggle({ label, options, value = [], onChange }) {
  return (
    <div>
      <p className="mb-2 text-sm font-medium">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const active = value.includes(opt);
          return (
            <button key={opt} type="button"
              onClick={() => onChange(active ? value.filter((v) => v !== opt) : [...value, opt])}
              className={`rounded-full border px-3 py-1.5 text-sm transition ${active ? "border-accent bg-accent-soft font-medium text-accent" : "bg-white hover:bg-gray-50"}`}
            >
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function SectionAvailability({ availability = {}, blackouts = [], onChange }) {
  const set = (key, val) => onChange({ availability: { ...availability, [key]: val }, blackouts });
  const addBlackout = () => onChange({ availability, blackouts: [...blackouts, { start_date: "", end_date: "", reason: "" }] });
  const updateBlackout = (i, val) => onChange({ availability, blackouts: blackouts.map((b, idx) => idx === i ? val : b) });
  const removeBlackout = (i) => onChange({ availability, blackouts: blackouts.filter((_, idx) => idx !== i) });

  return (
    <div className="grid gap-6">
      <section className="grid gap-4">
        <h3 className="font-semibold">Availability Status</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Status">
            <select value={availability.availability_status || ""} onChange={(e) => set("availability_status", e.target.value)}>
              <option value="">Select…</option>
              <option value="available">Available</option>
              <option value="limited">Limited</option>
              <option value="unavailable">Unavailable</option>
            </select>
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Notice Period (days)">
            <input type="number" min="0" max="365" value={availability.notice_period_days ?? ""} onChange={(e) => set("notice_period_days", e.target.value ? Number(e.target.value) : null)} />
          </Field>
          <Field label="Monthly Capacity (projects)">
            <input type="number" min="0" max="999" value={availability.monthly_capacity ?? ""} onChange={(e) => set("monthly_capacity", e.target.value ? Number(e.target.value) : null)} />
          </Field>
        </div>
        <Field label="Timezone">
          <select value={availability.timezone || ""} onChange={(e) => set("timezone", e.target.value)}>
            <option value="">Select…</option>
            {TIMEZONES.map((tz) => <option key={tz} value={tz}>{tz}</option>)}
          </select>
        </Field>
        <MultiToggle
          label="Available Days"
          options={DAYS_OF_WEEK}
          value={availability.available_days || []}
          onChange={(v) => set("available_days", v)}
        />
      </section>

      <section className="grid gap-4">
        <h3 className="font-semibold">Work Preferences</h3>
        <div className="flex flex-wrap gap-4">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={Boolean(availability.travel_willing)} onChange={(e) => set("travel_willing", e.target.checked)} />
            Willing to travel
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={Boolean(availability.remote_production)} onChange={(e) => set("remote_production", e.target.checked)} />
            Remote production available
          </label>
        </div>
        <MultiToggle
          label="Preferred Industries"
          options={NICHES}
          value={availability.preferred_industries || []}
          onChange={(v) => set("preferred_industries", v)}
        />
        <MultiToggle
          label="Excluded Industries"
          options={NICHES}
          value={availability.excluded_industries || []}
          onChange={(v) => set("excluded_industries", v)}
        />
        <Field label="Campaign Preferences">
          <textarea rows={2} className="resize-none" value={availability.campaign_preferences || ""} onChange={(e) => set("campaign_preferences", e.target.value)} maxLength={2000} />
        </Field>
      </section>

      <section className="grid gap-4">
        <h3 className="font-semibold">Unavailable Periods</h3>
        {blackouts.map((bp, i) => (
          <div key={i} className="rounded-xl border p-4">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-medium">Blackout Period {i + 1}</p>
              <button type="button" className="btn-icon text-red-600" onClick={() => removeBlackout(i)} aria-label="Remove"><Trash2 size={16} /></button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Start Date">
                <input type="date" value={bp.start_date || ""} onChange={(e) => updateBlackout(i, { ...bp, start_date: e.target.value })} required />
              </Field>
              <Field label="End Date">
                <input type="date" value={bp.end_date || ""} onChange={(e) => updateBlackout(i, { ...bp, end_date: e.target.value })} required />
              </Field>
            </div>
            <Field label="Comment / reason (optional)">
              <input value={bp.reason || ""} onChange={(e) => updateBlackout(i, { ...bp, reason: e.target.value })} maxLength={255} placeholder="Add a note about this unavailable period" />
            </Field>
          </div>
        ))}
        <button type="button" className="btn-light justify-self-start" onClick={addBlackout}>
          <Plus size={16} /> Add Unavailable Period
        </button>
      </section>
    </div>
  );
}
