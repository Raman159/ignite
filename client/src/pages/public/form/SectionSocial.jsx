import React from "react";
import { Plus, Trash2 } from "lucide-react";
import { Field } from "../../../components/ui.jsx";
import { PLATFORMS } from "../../../data/onboarding-form.js";

const platformPlaceholders = {
  facebook: "https://www.facebook.com/username",
  instagram: "https://www.instagram.com/username/",
  tiktok: "https://www.tiktok.com/@username",
  youtube: "https://www.youtube.com/@channelname",
};

function AccountRow({ acct, onChange, onRemove }) {
  const set = (key, val) => onChange({ ...acct, [key]: val });
  return (
    <div className="rounded-xl border p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="font-medium capitalize">{acct.provider || "Social Account"}</p>
        <button type="button" className="btn-icon text-red-600" onClick={onRemove} aria-label="Remove account">
          <Trash2 size={16} />
        </button>
      </div>
      <div className="grid gap-4">
        <Field label="Platform *">
          <select value={acct.provider || ""} onChange={(e) => set("provider", e.target.value)} required>
            <option value="">Select platform…</option>
            {PLATFORMS.map((p) => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
          </select>
        </Field>
        <Field label="Full Profile URL *">
          <input
            type="url"
            value={acct.profile_url || ""}
            onChange={(e) => set("profile_url", e.target.value)}
            placeholder={platformPlaceholders[acct.provider] || "https://..."}
            maxLength={500}
            required
          />
        </Field>
      </div>
    </div>
  );
}

export function SectionSocial({ data = [], onChange }) {
  const add = () => onChange([...data, { provider: "", profile_url: "" }]);
  const update = (i, val) => onChange(data.map((a, idx) => idx === i ? val : a));
  const remove = (i) => onChange(data.filter((_, idx) => idx !== i));

  return (
    <div className="grid gap-5">
      <p className="text-sm text-muted">
        Add your social media profiles. Provide the full public profile URL for each account.
      </p>
      {data.map((acct, i) => (
        <AccountRow key={i} acct={acct} onChange={(v) => update(i, v)} onRemove={() => remove(i)} />
      ))}
      <button type="button" className="btn-light justify-self-start" onClick={add}>
        <Plus size={16} /> Add Social Account
      </button>
    </div>
  );
}
