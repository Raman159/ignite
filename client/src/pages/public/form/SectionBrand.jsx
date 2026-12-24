import React from "react";
import { Plus, Trash2 } from "lucide-react";
import { Field } from "../../../components/ui.jsx";
import { showExclusivityRestrictions } from "../../../data/onboarding-form.js";

function BrandRow({ brand, onChange, onRemove }) {
  const set = (key, val) => onChange({ ...brand, [key]: val });
  return (
    <div className="rounded-xl border p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="font-medium">{brand.brand_name || "Brand"}</p>
        <button type="button" className="btn-icon text-red-600" onClick={onRemove} aria-label="Remove"><Trash2 size={16} /></button>
      </div>
      <div className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Brand Name"><input value={brand.brand_name || ""} onChange={(e) => set("brand_name", e.target.value)} maxLength={160} /></Field>
          <Field label="Parent Company"><input value={brand.parent_company || ""} onChange={(e) => set("parent_company", e.target.value)} maxLength={160} /></Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Category"><input value={brand.category || ""} onChange={(e) => set("category", e.target.value)} maxLength={100} /></Field>
          <Field label="Status">
            <select value={brand.status || ""} onChange={(e) => set("status", e.target.value)}>
              <option value="">Select…</option>
              <option value="current">Current</option>
              <option value="past">Past</option>
              <option value="pending">Pending</option>
            </select>
          </Field>
        </div>
        <Field label="Exclusivity">
          <select value={brand.exclusivity || ""} onChange={(e) => set("exclusivity", e.target.value)}>
            <option value="">Select…</option>
            <option value="yes">Yes</option>
            <option value="no">No</option>
            <option value="uncertain">Uncertain</option>
          </select>
        </Field>
        {showExclusivityRestrictions(brand.exclusivity) && (
          <Field label="Restrictions">
            <textarea rows={2} className="resize-none" value={brand.restrictions || ""} onChange={(e) => set("restrictions", e.target.value)} maxLength={2000} />
          </Field>
        )}
        <Field label="Notes"><textarea rows={2} className="resize-none" value={brand.notes || ""} onChange={(e) => set("notes", e.target.value)} maxLength={2000} /></Field>
      </div>
    </div>
  );
}

function PortfolioRow({ work, onChange, onRemove }) {
  const set = (key, val) => onChange({ ...work, [key]: val });
  return (
    <div className="rounded-xl border p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="font-medium">{work.title || "Portfolio Work"}</p>
        <button type="button" className="btn-icon text-red-600" onClick={onRemove} aria-label="Remove"><Trash2 size={16} /></button>
      </div>
      <div className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Title"><input value={work.title || ""} onChange={(e) => set("title", e.target.value)} maxLength={160} /></Field>
          <Field label="Client Name"><input value={work.client_name || ""} onChange={(e) => set("client_name", e.target.value)} maxLength={160} /></Field>
        </div>
        <Field label="Work URL"><input type="url" value={work.work_url || ""} onChange={(e) => set("work_url", e.target.value)} placeholder="https://..." maxLength={500} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Your Role"><input value={work.creator_role || ""} onChange={(e) => set("creator_role", e.target.value)} maxLength={100} /></Field>
          <div className="flex items-center gap-2 pt-6">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={Boolean(work.disclosure_permitted)} onChange={(e) => set("disclosure_permitted", e.target.checked)} />
              Disclosure permitted
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}

function VentureRow({ venture, onChange, onRemove }) {
  const set = (key, val) => onChange({ ...venture, [key]: val });
  return (
    <div className="rounded-xl border p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="font-medium">{venture.name || "Venture"}</p>
        <button type="button" className="btn-icon text-red-600" onClick={onRemove} aria-label="Remove"><Trash2 size={16} /></button>
      </div>
      <div className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Type">
            <select value={venture.venture_type || "other"} onChange={(e) => set("venture_type", e.target.value)}>
              <option value="business">Business</option>
              <option value="podcast">Podcast</option>
              <option value="show">Show</option>
              <option value="other">Other</option>
            </select>
          </Field>
          <Field label="Name"><input value={venture.name || ""} onChange={(e) => set("name", e.target.value)} maxLength={160} /></Field>
        </div>
        <Field label="URL"><input type="url" value={venture.url || ""} onChange={(e) => set("url", e.target.value)} placeholder="https://..." maxLength={500} /></Field>
        <Field label="Description"><textarea rows={2} className="resize-none" value={venture.description || ""} onChange={(e) => set("description", e.target.value)} maxLength={2000} /></Field>
      </div>
    </div>
  );
}

export function SectionBrand({ brands = [], portfolio = [], ventures = [], onChange }) {
  const addBrand = () => onChange({ brands: [...brands, {}], portfolio, ventures });
  const addPortfolio = () => onChange({ brands, portfolio: [...portfolio, {}], ventures });
  const addVenture = () => onChange({ brands, portfolio, ventures: [...ventures, {}] });

  return (
    <div className="grid gap-8">
      <section className="grid gap-4">
        <h3 className="font-semibold">Brand Partnerships</h3>
        {brands.map((b, i) => (
          <BrandRow key={i} brand={b}
            onChange={(v) => onChange({ brands: brands.map((x, idx) => idx === i ? v : x), portfolio, ventures })}
            onRemove={() => onChange({ brands: brands.filter((_, idx) => idx !== i), portfolio, ventures })}
          />
        ))}
        <button type="button" className="btn-light justify-self-start" onClick={addBrand}><Plus size={16} /> Add Brand</button>
      </section>

      <section className="grid gap-4">
        <h3 className="font-semibold">Portfolio Works</h3>
        {portfolio.map((w, i) => (
          <PortfolioRow key={i} work={w}
            onChange={(v) => onChange({ brands, portfolio: portfolio.map((x, idx) => idx === i ? v : x), ventures })}
            onRemove={() => onChange({ brands, portfolio: portfolio.filter((_, idx) => idx !== i), ventures })}
          />
        ))}
        <button type="button" className="btn-light justify-self-start" onClick={addPortfolio}><Plus size={16} /> Add Portfolio Work</button>
      </section>

      <section className="grid gap-4">
        <h3 className="font-semibold">Ventures (Businesses, Podcasts, Shows)</h3>
        {ventures.map((v, i) => (
          <VentureRow key={i} venture={v}
            onChange={(val) => onChange({ brands, portfolio, ventures: ventures.map((x, idx) => idx === i ? val : x) })}
            onRemove={() => onChange({ brands, portfolio, ventures: ventures.filter((_, idx) => idx !== i) })}
          />
        ))}
        <button type="button" className="btn-light justify-self-start" onClick={addVenture}><Plus size={16} /> Add Venture</button>
      </section>
    </div>
  );
}
