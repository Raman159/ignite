import React, { useState } from "react";
import {
  ExternalLink,
  Search,
  ChevronDown,
  ChevronUp,
  Facebook,
  Globe,
  Instagram,
  Music2,
  Youtube,
} from "lucide-react";
import { useData } from "../../hooks/useData.js";
import { api } from "../../api/client.js";
import {
  PageTitle, QueryState, Pagination, Empty, Field,
} from "../../components/ui.jsx";
import { REVIEW_STATUSES } from "../../data/onboarding-form.js";

const cap = (s) => s ? s.charAt(0).toUpperCase() + s.slice(1) : "";

function SocialPlatformIcon({ provider, size = 16 }) {
  const normalized = String(provider || "").trim().toLowerCase();
  const Icon =
    normalized === "facebook" ? Facebook :
    normalized === "instagram" ? Instagram :
    normalized === "tiktok" ? Music2 :
    normalized === "youtube" ? Youtube :
    Globe;

  return <Icon size={size} aria-hidden="true" />;
}

function ReviewBadge({ status }) {
  const colors = {
    draft: "bg-gray-100 text-gray-600",
    submitted: "bg-blue-100 text-blue-700",
    in_review: "bg-yellow-100 text-yellow-700",
    verified: "bg-green-100 text-green-700",
    needs_update: "bg-orange-100 text-orange-700",
    suspended: "bg-red-100 text-red-700",
  };
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${colors[status] || "bg-gray-100 text-gray-600"}`}>
      {REVIEW_STATUSES.find((r) => r.value === status)?.label || status || "—"}
    </span>
  );
}

function Section({ title, children, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b last:border-0">
      <button
        type="button"
        className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold hover:bg-gray-50"
        onClick={() => setOpen((o) => !o)}
      >
        {title}
        {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </button>
      {open && <div className="px-4 pb-4">{children}</div>}
    </div>
  );
}

function InfoRow({ label, value }) {
  if (value == null || value === "" || value === false) return null;
  return (
    <div className="grid grid-cols-2 gap-2 py-1 text-sm">
      <span className="text-muted">{label}</span>
      <span className="font-medium">{String(value)}</span>
    </div>
  );
}

function SocialAccountsList({ accounts }) {
  if (!accounts?.length) return <p className="text-sm text-muted">No social accounts.</p>;
  return (
    <div className="grid gap-3">
      {accounts.map((a, i) => (
        <div key={i} className="rounded-xl border p-3 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-gray-700"
              title={cap(a.provider)}
              aria-label={cap(a.provider)}
            >
              <SocialPlatformIcon provider={a.provider} />
            </span>
            {a.profile_url && (
              <a
                href={a.profile_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-accent hover:underline"
              >
                View Profile <ExternalLink size={13} />
              </a>
            )}
          </div>
          {a.display_name && <p>{a.display_name}</p>}
          {a.followers != null && (
            <p className="text-muted">
              {Number(a.followers).toLocaleString()} followers
            </p>
          )}
        </div>
      ))}
    </div>
  );
}

function RateCardsList({ rateCards }) {
  if (!rateCards?.length) return <p className="text-sm text-muted">No rate cards.</p>;
  return (
    <div className="grid gap-3">
      {rateCards.map((rc, i) => (
        <div key={i} className="rounded-xl border p-3 text-sm">
          <p className="font-semibold">{rc.service_type || "Service"} {rc.platform ? `· ${cap(rc.platform)}` : ""}</p>
          {rc.pricing_method && <p className="text-muted capitalize">{rc.pricing_method}</p>}
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
            {rc.package_price != null && <span>Package: {rc.currency} {rc.package_price}</span>}
            {rc.production_fee != null && <span>Production: {rc.currency} {rc.production_fee}</span>}
            {rc.publishing_fee != null && <span>Publishing: {rc.currency} {rc.publishing_fee}</span>}
            {rc.talent_fee != null && <span>Talent: {rc.currency} {rc.talent_fee}</span>}
          </div>
          {rc.notes && <p className="mt-1 text-xs text-muted">{rc.notes}</p>}
        </div>
      ))}
    </div>
  );
}

function PackagesList({ packages }) {
  if (!packages?.length) return <p className="text-sm text-muted">No production packages.</p>;
  return (
    <div className="grid gap-3">
      {packages.map((pkg, i) => (
        <div key={i} className="rounded-xl border p-3 text-sm">
          <p className="font-semibold">{pkg.package_name || "Package"} {pkg.tier ? `· ${pkg.tier}` : ""}</p>
          {pkg.camera_equipment && <p className="text-muted">{pkg.camera_equipment}</p>}
          <div className="mt-1 flex flex-wrap gap-2 text-xs">
            {pkg.resolution && <span className="rounded bg-gray-100 px-2 py-0.5">{pkg.resolution}</span>}
            {pkg.revisions != null && <span className="rounded bg-gray-100 px-2 py-0.5">{pkg.revisions} revisions</span>}
            {pkg.turnaround_days != null && <span className="rounded bg-gray-100 px-2 py-0.5">{pkg.turnaround_days}d turnaround</span>}
          </div>
          {pkg.sample_urls?.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {pkg.sample_urls.map((url, j) => (
                <a key={j} href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-accent hover:underline">
                  Sample {j + 1} <ExternalLink size={11} />
                </a>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function BrandList({ brands }) {
  if (!brands?.length) return <p className="text-sm text-muted">No brand relationships.</p>;
  return (
    <div className="grid gap-3">
      {brands.map((b, i) => (
        <div key={i} className="rounded-xl border p-3 text-sm">
          <div className="flex items-center justify-between">
            <p className="font-semibold">{b.brand_name || "Brand"}</p>
            {b.status && <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs capitalize">{b.status}</span>}
          </div>
          {b.parent_company && <p className="text-muted">{b.parent_company}</p>}
          {b.exclusivity && <p className="text-xs text-muted">Exclusivity: {b.exclusivity}</p>}
          {b.restrictions && <p className="mt-1 text-xs text-muted">{b.restrictions}</p>}
        </div>
      ))}
    </div>
  );
}

function PortfolioList({ portfolio }) {
  if (!portfolio?.length) return <p className="text-sm text-muted">No portfolio works.</p>;
  return (
    <div className="grid gap-3">
      {portfolio.map((w, i) => (
        <div key={i} className="rounded-xl border p-3 text-sm">
          <div className="flex items-center justify-between gap-2">
            <p className="font-semibold">{w.title || "Work"}</p>
            {w.work_url && (
              <a href={w.work_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline text-xs">
                View <ExternalLink size={11} />
              </a>
            )}
          </div>
          {w.client_name && <p className="text-muted">{w.client_name}</p>}
          {w.creator_role && <p className="text-xs text-muted">Role: {w.creator_role}</p>}
        </div>
      ))}
    </div>
  );
}

function InfluencerDetail({ influencerId, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingStatus, setUpdatingStatus] = useState(false);

  React.useEffect(() => {
    setLoading(true);
    api(`/admin/library/${influencerId}`)
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [influencerId]);

  async function changeReviewStatus(status) {
    setUpdatingStatus(true);
    try {
      await api(`/admin/library/${influencerId}/review-status`, {
        method: "PATCH",
        body: { review_status: status },
      });
      setData((prev) => ({
        ...prev,
        onboarding: { ...(prev.onboarding || {}), review_status: status },
      }));
    } catch (e) {
      setError(e.message);
    } finally {
      setUpdatingStatus(false);
    }
  }

  if (loading) return <div className="p-8 text-center text-sm text-muted">Loading…</div>;
  if (error) return <div className="p-8 text-center text-sm text-red-600">{error}</div>;
  if (!data) return null;

  const { profile, onboarding, accounts, rateCards, packages, brands, portfolio, ventures, rights, availability, blackouts, consent } = data;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-end bg-black/40 overflow-hidden">
      <aside className="flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl overflow-y-auto">
        <header className="sticky top-0 z-10 flex items-center justify-between border-b bg-white px-5 py-4">
          <div>
            <h2 className="font-bold">{profile?.name}</h2>
            {onboarding?.review_status && <ReviewBadge status={onboarding.review_status} />}
          </div>
          <div className="flex items-center gap-2">
            <select
              className="text-sm"
              value={onboarding?.review_status || ""}
              disabled={updatingStatus}
              onChange={(e) => changeReviewStatus(e.target.value)}
            >
              <option value="">Set status…</option>
              {REVIEW_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
            <button type="button" className="btn-light" onClick={onClose}>Close</button>
          </div>
        </header>

        <div className="divide-y">
          <Section title="Profile" defaultOpen>
            <div className="grid gap-1">
              <InfoRow label="Display Name" value={onboarding?.display_name} />
              <InfoRow label="Legal Name" value={onboarding?.legal_name} />
              <InfoRow label="Email" value={onboarding?.email} />
              <InfoRow label="Phone" value={onboarding?.phone} />
              <InfoRow label="WhatsApp" value={onboarding?.whatsapp} />
              <InfoRow label="Contact Preference" value={onboarding?.contact_preference} />
              <InfoRow label="Country" value={onboarding?.country} />
              <InfoRow label="Province" value={onboarding?.province} />
              <InfoRow label="District" value={onboarding?.district} />
              <InfoRow label="City" value={onboarding?.city} />
              <InfoRow label="Gender" value={profile?.gender} />
              <InfoRow label="Bio" value={profile?.bio} />
              <InfoRow label="Creator Types" value={(onboarding?.creator_types || []).join(", ")} />
              <InfoRow label="Niches" value={(onboarding?.niches || []).join(", ")} />
              <InfoRow label="Languages" value={(onboarding?.languages || []).join(", ")} />
              <InfoRow label="Categories" value={(profile?.categories || []).join(", ")} />
              <InfoRow label="Representation" value={onboarding?.representation} />
              {onboarding?.manager_name && <InfoRow label="Manager" value={onboarding.manager_name} />}
              {onboarding?.agency_name && <InfoRow label="Agency" value={onboarding.agency_name} />}
              <InfoRow label="PR Package" value={profile?.pr_package_available ? "Available" : "Not available"} />
              {profile?.pr_package_location && <InfoRow label="PR Location" value={profile.pr_package_location} />}
              <InfoRow label="Submitted" value={onboarding?.submitted_at} />
            </div>
          </Section>

          <Section title={`Social Accounts (${accounts?.length || 0})`}>
            <SocialAccountsList accounts={accounts} />
          </Section>

          <Section title={`Services & Rates (${rateCards?.length || 0})`}>
            <RateCardsList rateCards={rateCards} />
          </Section>

          <Section title={`Production Packages (${packages?.length || 0})`}>
            <PackagesList packages={packages} />
          </Section>

          <Section title={`Brand & Portfolio`}>
            <div className="grid gap-4">
              <div>
                <p className="mb-2 text-sm font-semibold">Brand Partnerships ({brands?.length || 0})</p>
                <BrandList brands={brands} />
              </div>
              <div>
                <p className="mb-2 text-sm font-semibold">Portfolio Works ({portfolio?.length || 0})</p>
                <PortfolioList portfolio={portfolio} />
              </div>
              {ventures?.length > 0 && (
                <div>
                  <p className="mb-2 text-sm font-semibold">Ventures ({ventures.length})</p>
                  <div className="grid gap-2">
                    {ventures.map((v, i) => (
                      <div key={i} className="rounded-xl border p-3 text-sm">
                        <p className="font-semibold">{v.name} <span className="text-xs text-muted capitalize">({v.venture_type})</span></p>
                        {v.url && <a href={v.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-accent hover:underline">Visit <ExternalLink size={11} /></a>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </Section>

          <Section title="Rights & Terms">
            {rights ? (
              <div className="grid gap-1">
                <InfoRow label="Organic Reposting" value={rights.organic_reposting} />
                <InfoRow label="Paid Advertising" value={rights.paid_advertising} />
                <InfoRow label="Creator Handle Ads" value={rights.creator_handle_ads} />
                <InfoRow label="Editing Permitted" value={rights.editing_permitted} />
                <InfoRow label="AI Likeness" value={rights.ai_likeness} />
                <InfoRow label="Raw Footage" value={rights.raw_footage_rights} />
                <InfoRow label="Usage Duration" value={rights.usage_duration} />
                <InfoRow label="Usage Territory" value={rights.usage_territory} />
                <InfoRow label="Currency" value={rights.currency} />
                <InfoRow label="Tax Registered" value={rights.tax_registered ? "Yes" : "No"} />
                {rights.tax_number && <InfoRow label="Tax Number" value={rights.tax_number} />}
                <InfoRow label="Payment Terms" value={rights.payment_terms} />
                <InfoRow label="Cancellation Policy" value={rights.cancellation_policy} />
                <InfoRow label="Barter Accepted" value={rights.barter_accepted ? "Yes" : "No"} />
                <InfoRow label="PR Gifting" value={rights.pr_gifting_accepted ? "Yes" : "No"} />
              </div>
            ) : <p className="text-sm text-muted">No rights & terms submitted.</p>}
          </Section>

          <Section title="Availability">
            {availability ? (
              <div className="grid gap-1">
                <InfoRow label="Status" value={availability.availability_status} />
                <InfoRow label="Next Available" value={availability.next_available_date} />
                <InfoRow label="Notice Period" value={availability.notice_period_days ? `${availability.notice_period_days} days` : null} />
                <InfoRow label="Monthly Capacity" value={availability.monthly_capacity} />
                <InfoRow label="Timezone" value={availability.timezone} />
                <InfoRow label="Travel Willing" value={availability.travel_willing ? "Yes" : "No"} />
                <InfoRow label="Remote Production" value={availability.remote_production ? "Yes" : "No"} />
                <InfoRow label="Available Days" value={(availability.available_days || []).join(", ")} />
                <InfoRow label="Preferred Industries" value={(availability.preferred_industries || []).join(", ")} />
                <InfoRow label="Excluded Industries" value={(availability.excluded_industries || []).join(", ")} />
                {blackouts?.length > 0 && (
                  <div className="mt-2">
                    <p className="text-sm font-medium">Blackout Periods</p>
                    {blackouts.map((bp, i) => (
                      <p key={i} className="text-sm text-muted">{bp.start_date} – {bp.end_date}{bp.reason ? ` (${bp.reason})` : ""}</p>
                    ))}
                  </div>
                )}
              </div>
            ) : <p className="text-sm text-muted">No availability submitted.</p>}
          </Section>

          <Section title={`Consent Records (${consent?.length || 0})`}>
            {consent?.length ? (
              <div className="grid gap-2">
                {consent.map((c, i) => (
                  <div key={i} className="text-sm">
                    <span className="font-medium capitalize">{c.event_type.replace(/_/g, " ")}</span>
                    <span className="ml-2 text-muted">{c.created_at}</span>
                  </div>
                ))}
              </div>
            ) : <p className="text-sm text-muted">No consent records.</p>}
          </Section>
        </div>
      </aside>
    </div>
  );
}

export function InfluencerLibrary() {
  const [search, setSearch] = useState("");
  const [reviewStatus, setReviewStatus] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);

  const params = new URLSearchParams({ q: search, page: String(page) });
  if (reviewStatus) params.set("reviewStatus", reviewStatus);
  const data = useData(`/admin/library?${params.toString()}`);

  return (
    <>
      <PageTitle
        title="Influencer Library"
        description="Complete onboarding data for all registered influencers."
      />

      <div className="panel mb-4 grid gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              className="w-full !pl-9"
              placeholder="Search name, email…"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
          <select
            className="sm:w-48"
            value={reviewStatus}
            onChange={(e) => { setReviewStatus(e.target.value); setPage(1); }}
            aria-label="Filter by review status"
          >
            <option value="">All statuses</option>
            {REVIEW_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
      </div>

      <QueryState q={data}>
        {(result) =>
          !result.items.length ? (
            <Empty>No influencers found in the library.</Empty>
          ) : (
            <>
              <div className="panel overflow-visible p-0">
                <table className="w-full border-collapse text-left text-sm">
                  <thead className="sticky top-[72px] z-30">
                    <tr className="border-b bg-gray-50 text-xs uppercase tracking-wide text-muted">
                      <th className="bg-gray-50 px-4 py-3">Influencer</th>
                      <th className="bg-gray-50 px-4 py-3">Email</th>
                      <th className="bg-gray-50 px-4 py-3">Social Accounts</th>
                      <th className="bg-gray-50 px-4 py-3">Status</th>
                      <th className="bg-gray-50 px-4 py-3">Submitted</th>
                      <th className="bg-gray-50 px-4 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.items.map((inf) => (
                      <tr key={inf.id} className="border-b last:border-0 hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <p className="font-semibold">{inf.name}</p>
                          {inf.display_name && inf.display_name !== inf.name && (
                            <p className="text-xs text-muted">{inf.display_name}</p>
                          )}
                          {inf.location && <p className="text-xs text-muted">{inf.location}</p>}
                        </td>
                        <td className="px-4 py-3 text-muted">{inf.email || "—"}</td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            {(inf.accounts || []).map((a) => (
                              <span key={a.provider} className="inline-flex items-center">
                                {a.profile_url ? (
                                  <a
                                    href={a.profile_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-accent-soft text-accent transition-colors hover:bg-accent hover:text-white"
                                    title={cap(a.provider)}
                                    aria-label={`View ${cap(a.provider)} profile`}
                                  >
                                    <SocialPlatformIcon provider={a.provider} size={15} />
                                  </a>
                                ) : (
                                  <span
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-muted"
                                    title={cap(a.provider)}
                                    aria-label={cap(a.provider)}
                                  >
                                    <SocialPlatformIcon provider={a.provider} size={15} />
                                  </span>
                                )}
                              </span>
                            ))}
                            {!inf.accounts?.length && <span className="text-muted">—</span>}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <ReviewBadge status={inf.review_status} />
                        </td>
                        <td className="px-4 py-3 text-xs text-muted">
                          {inf.submitted_at ? new Date(inf.submitted_at).toLocaleDateString() : "—"}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            className="btn-light !min-h-8 !px-3 !py-1"
                            onClick={() => setSelected(inf.id)}
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination page={page} setPage={setPage} total={result.total} size={20} />
            </>
          )
        }
      </QueryState>

      {selected && (
        <InfluencerDetail influencerId={selected} onClose={() => setSelected(null)} />
      )}
    </>
  );
}