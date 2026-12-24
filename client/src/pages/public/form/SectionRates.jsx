import React from "react";
import { Plus, Trash2 } from "lucide-react";
import { Field } from "../../../components/ui.jsx";
import { SERVICE_TYPES, PLATFORMS, CURRENCIES, PRODUCTION_TIERS } from "../../../data/onboarding-form.js";

function RateCardRow({ rc, onChange, onRemove }) {
  const set = (key, val) => onChange({ ...rc, [key]: val });
  return (
    <div className="rounded-xl border p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="font-medium">{rc.service_type || "Service"}</p>
        <button type="button" className="btn-icon text-red-600" onClick={onRemove} aria-label="Remove">
          <Trash2 size={16} />
        </button>
      </div>
      <div className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Service Type">
            <select value={rc.service_type || ""} onChange={(e) => set("service_type", e.target.value)}>
              <option value="">Select…</option>
              {SERVICE_TYPES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="Platform">
            <select value={rc.platform || ""} onChange={(e) => set("platform", e.target.value)}>
              <option value="">Select…</option>
              {PLATFORMS.map((p) => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
            </select>
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Deliverable Format">
            <input value={rc.deliverable_format || ""} onChange={(e) => set("deliverable_format", e.target.value)} maxLength={100} />
          </Field>
          <Field label="Quantity">
            <input type="number" min="1" value={rc.quantity || ""} onChange={(e) => set("quantity", e.target.value ? Number(e.target.value) : null)} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Pricing Method">
            <select value={rc.pricing_method || ""} onChange={(e) => set("pricing_method", e.target.value)}>
              <option value="">Select…</option>
              <option value="fixed">Fixed</option>
              <option value="negotiable">Negotiable</option>
              <option value="package">Package</option>
            </select>
          </Field>
          <Field label="Currency">
            <select value={rc.currency || ""} onChange={(e) => set("currency", e.target.value)}>
              <option value="">Select…</option>
              {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Production Tier">
            <select value={rc.production_tier || ""} onChange={(e) => set("production_tier", e.target.value)}>
              <option value="">Select…</option>
              {PRODUCTION_TIERS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </Field>
          <Field label="Production Mode">
            <input value={rc.production_mode || ""} onChange={(e) => set("production_mode", e.target.value)} maxLength={50} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Package Price">
            <input type="number" min="0" step="0.01" value={rc.package_price ?? ""} onChange={(e) => set("package_price", e.target.value ? Number(e.target.value) : null)} />
          </Field>
          <Field label="Production Fee">
            <input type="number" min="0" step="0.01" value={rc.production_fee ?? ""} onChange={(e) => set("production_fee", e.target.value ? Number(e.target.value) : null)} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Publishing Fee">
            <input type="number" min="0" step="0.01" value={rc.publishing_fee ?? ""} onChange={(e) => set("publishing_fee", e.target.value ? Number(e.target.value) : null)} />
          </Field>
          <Field label="Talent Fee">
            <input type="number" min="0" step="0.01" value={rc.talent_fee ?? ""} onChange={(e) => set("talent_fee", e.target.value ? Number(e.target.value) : null)} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Rights Package">
            <input value={rc.rights_package || ""} onChange={(e) => set("rights_package", e.target.value)} maxLength={100} />
          </Field>
          <Field label="Tax Treatment">
            <input value={rc.tax_treatment || ""} onChange={(e) => set("tax_treatment", e.target.value)} maxLength={50} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Valid Until">
            <input type="date" value={rc.valid_until || ""} onChange={(e) => set("valid_until", e.target.value)} />
          </Field>
          <div className="flex items-center gap-4 pt-6">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={Boolean(rc.cross_posting)} onChange={(e) => set("cross_posting", e.target.checked)} />
              Cross-posting
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={Boolean(rc.stories_included)} onChange={(e) => set("stories_included", e.target.checked)} />
              Stories
            </label>
          </div>
        </div>
        <Field label="Notes">
          <textarea rows={2} className="resize-none" value={rc.notes || ""} onChange={(e) => set("notes", e.target.value)} maxLength={2000} />
        </Field>
      </div>
    </div>
  );
}

export function SectionRates({ data = [], onChange }) {
  const add = () => onChange([...data, {}]);
  const update = (i, val) => onChange(data.map((r, idx) => idx === i ? val : r));
  const remove = (i) => onChange(data.filter((_, idx) => idx !== i));
  return (
    <div className="grid gap-5">
      <p className="text-sm text-muted">Add your services and rates. You can add multiple entries.</p>
      {data.map((rc, i) => (
        <RateCardRow key={i} rc={rc} onChange={(v) => update(i, v)} onRemove={() => remove(i)} />
      ))}
      <button type="button" className="btn-light justify-self-start" onClick={add}>
        <Plus size={16} /> Add Service / Rate
      </button>
    </div>
  );
}
