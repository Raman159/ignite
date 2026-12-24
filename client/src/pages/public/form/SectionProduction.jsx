import React from "react";
import { Plus, Trash2 } from "lucide-react";
import { Field } from "../../../components/ui.jsx";
import { PRODUCTION_TIERS } from "../../../data/onboarding-form.js";

function PackageRow({ pkg, onChange, onRemove }) {
  const set = (key, val) => onChange({ ...pkg, [key]: val });
  const toggleArr = (key, val) => {
    const arr = pkg[key] || [];
    set(key, arr.includes(val) ? arr.filter((v) => v !== val) : [...arr, val]);
  };
  return (
    <div className="rounded-xl border p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="font-medium">{pkg.package_name || "Package"}</p>
        <button type="button" className="btn-icon text-red-600" onClick={onRemove} aria-label="Remove">
          <Trash2 size={16} />
        </button>
      </div>
      <div className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Package Name">
            <input value={pkg.package_name || ""} onChange={(e) => set("package_name", e.target.value)} maxLength={160} />
          </Field>
          <Field label="Tier">
            <select value={pkg.tier || ""} onChange={(e) => set("tier", e.target.value)}>
              <option value="">Select…</option>
              {PRODUCTION_TIERS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Camera / Equipment">
            <input value={pkg.camera_equipment || ""} onChange={(e) => set("camera_equipment", e.target.value)} maxLength={500} />
          </Field>
          <Field label="Resolution">
            <input value={pkg.resolution || ""} onChange={(e) => set("resolution", e.target.value)} placeholder="e.g. 4K, 1080p" maxLength={50} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Audio">
            <input value={pkg.audio || ""} onChange={(e) => set("audio", e.target.value)} maxLength={100} />
          </Field>
          <Field label="Lighting">
            <input value={pkg.lighting || ""} onChange={(e) => set("lighting", e.target.value)} maxLength={100} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Crew">
            <input value={pkg.crew || ""} onChange={(e) => set("crew", e.target.value)} maxLength={100} />
          </Field>
          <Field label="Editing">
            <input value={pkg.editing || ""} onChange={(e) => set("editing", e.target.value)} maxLength={100} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Revisions">
            <input type="number" min="0" max="99" value={pkg.revisions ?? ""} onChange={(e) => set("revisions", e.target.value ? Number(e.target.value) : null)} />
          </Field>
          <Field label="Turnaround (days)">
            <input type="number" min="1" max="365" value={pkg.turnaround_days ?? ""} onChange={(e) => set("turnaround_days", e.target.value ? Number(e.target.value) : null)} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Location">
            <input value={pkg.location || ""} onChange={(e) => set("location", e.target.value)} maxLength={160} />
          </Field>
          <Field label="Talent">
            <input value={pkg.talent || ""} onChange={(e) => set("talent", e.target.value)} maxLength={100} />
          </Field>
        </div>
        <div>
          <p className="mb-2 text-sm font-medium">Included features</p>
          <div className="flex flex-wrap gap-3">
            {[
              ["scriptwriting","Scriptwriting"],["voiceover","Voiceover"],
              ["subtitles","Subtitles"],["graphics","Graphics"],
              ["licensed_music","Licensed Music"],["props","Props"],
              ["raw_footage","Raw Footage"],
            ].map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={Boolean(pkg[key])} onChange={(e) => set(key, e.target.checked)} />
                {label}
              </label>
            ))}
          </div>
        </div>
        <Field label="Sample URLs (one per line)">
          <textarea
            rows={2}
            className="resize-none"
            value={(pkg.sample_urls || []).join("\n")}
            onChange={(e) => set("sample_urls", e.target.value.split("\n").map((s) => s.trim()).filter(Boolean))}
            placeholder="https://..."
          />
        </Field>
        <Field label="Notes">
          <textarea rows={2} className="resize-none" value={pkg.notes || ""} onChange={(e) => set("notes", e.target.value)} maxLength={2000} />
        </Field>
      </div>
    </div>
  );
}

export function SectionProduction({ data = [], onChange }) {
  const add = () => onChange([...data, {}]);
  const update = (i, val) => onChange(data.map((p, idx) => idx === i ? val : p));
  const remove = (i) => onChange(data.filter((_, idx) => idx !== i));
  return (
    <div className="grid gap-5">
      <p className="text-sm text-muted">Describe your production capabilities and packages.</p>
      {data.map((pkg, i) => (
        <PackageRow key={i} pkg={pkg} onChange={(v) => update(i, v)} onRemove={() => remove(i)} />
      ))}
      <button type="button" className="btn-light justify-self-start" onClick={add}>
        <Plus size={16} /> Add Production Package
      </button>
    </div>
  );
}
