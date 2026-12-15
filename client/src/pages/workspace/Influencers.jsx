import React, { useState } from "react";
import { api, post, patch } from "../../api/client.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { isAdmin } from "../../utils/format.js";
import { useAction } from "../../hooks/useAction.js";
import { useData } from "../../hooks/useData.js";
import {
  PageTitle,
  Field,
  ErrorBox,
  QueryState,
  Pagination,
  Empty,
} from "../../components/ui.jsx";
const platforms = ["facebook", "instagram", "tiktok", "youtube"];
const ProviderSelect = ({ optional = false, value }) => (
  <select
    name="provider"
    defaultValue={value || platforms[0]}
    required={!optional}
  >
    {optional && <option value="">No social account</option>}
    {platforms.map((p) => (
      <option key={p} value={p}>
        {p}
      </option>
    ))}
  </select>
);
const formValues = (e) => Object.fromEntries(new FormData(e.currentTarget));
const profileFields = (f) => ({
  name: f.name,
  bio: f.bio || null,
  category: f.category || null,
  location: f.location || null,
});
const accountFields = (f) => ({
  provider: f.provider,
  handle: f.handle || null,
  profile_url: f.profile_url || null,
  followers: f.followers || null,
});
function ProfileFields({ item = {} }) {
  return (
    <>
      <Field label="Name">
        <input name="name" defaultValue={item.name} required maxLength={160} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Category">
          <input
            name="category"
            defaultValue={item.category || ""}
            maxLength={100}
          />
        </Field>
        <Field label="Location">
          <input
            name="location"
            defaultValue={item.location || ""}
            maxLength={160}
          />
        </Field>
      </div>
      <Field label="Biography">
        <textarea name="bio" defaultValue={item.bio || ""} maxLength={3000} />
      </Field>
    </>
  );
}
function AccountFields({ optional = false, item = {}, prefix = "" }) {
  const name = (field) => (prefix ? `${prefix}_${field}` : field);
  return (
    <>
      <Field label="Platform">
        <select
          name={name("provider")}
          required={!optional}
          defaultValue={item.provider || (optional ? "" : "facebook")}
        >
          {optional && <option value="">No social account</option>}
          {platforms.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Username / handle">
          <input
            name={name("handle")}
            defaultValue={item.handle || ""}
            placeholder="@username"
            maxLength={101}
          />
        </Field>
        <Field label="Followers / subscribers">
          <input
            name={name("followers")}
            defaultValue={item.followers ?? ""}
            inputMode="numeric"
            pattern="[0-9]{1,19}"
            placeholder="Unknown if blank"
          />
        </Field>
      </div>
      <Field label="Public profile URL (HTTPS)">
        <input
          name={name("profile_url")}
          type="url"
          defaultValue={item.profile_url || ""}
          maxLength={500}
        />
      </Field>
    </>
  );
}
export function Influencers() {
  const { user } = useAuth(),
    admin = isAdmin(user),
    a = useAction();
  const [q, setQ] = useState(""),
    [platform, setPlatform] = useState(""),
    [page, setPage] = useState(1),
    [mode, setMode] = useState(null),
    [target, setTarget] = useState(null),
    [account, setAccount] = useState(null),
    [platformRows, setPlatformRows] = useState([0]),
    [notice, setNotice] = useState("");
  const data = useData(
    `/influencers?q=${encodeURIComponent(q)}&page=${page}${platform ? "&platform=" + platform : ""}`,
  );
  function open(m, t = null, acc = null) {
    setMode(m);
    setTarget(t);
    setAccount(acc);
    if (m === "create") setPlatformRows([0]);
    setNotice("");
  }
  function refreshAccount(influencer, socialAccount) {
    const identifier =
      socialAccount.provider === "youtube"
        ? socialAccount.external_id ||
          socialAccount.handle ||
          socialAccount.profile_url
        : socialAccount.handle ||
          socialAccount.profile_url ||
          socialAccount.external_id;
    if (!identifier) return;
    a.run(async () => {
      const result = await post("/admin/influencers/import", {
        provider: socialAccount.provider,
        identifier,
        influencerId: String(influencer.id),
      });
      setNotice("Account data refreshed.");
      return result;
    });
  }
  function submit(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const f = Object.fromEntries(form);
    const accounts = mode === "create"
      ? platformRows
          .map((row) => ({
            provider: form.get(`platform_${row}_provider`) || null,
            handle: form.get(`platform_${row}_handle`) || null,
            profile_url: form.get(`platform_${row}_profile_url`) || null,
            followers: form.get(`platform_${row}_followers`) || null,
          }))
          .filter((x) => x.handle || x.profile_url)
      : [];
    a.run(async () => {
      if (mode === "create")
        await post("/admin/influencers", {
          ...profileFields(f),
          accounts,
        });
      else if (mode === "edit")
        await patch(`/admin/influencers/${target.id}`, profileFields(f));
      else if (mode === "account")
        await post(
          `/admin/influencers/${target.id}/accounts`,
          accountFields(f),
        );
      else if (mode === "import")
        await post("/admin/influencers/import", {
          provider: f.provider,
          identifier: f.identifier,
          ...(target ? { influencerId: String(target.id) } : {}),
        });
      setNotice("Saved successfully.");
      setMode(null);
      setTarget(null);
      setAccount(null);
    });
  }
  return (
    <>
      <PageTitle
        title={admin ? "Manage influencers" : "Influencer directory"}
        description={
          admin
            ? "Add public influencer records manually or import authorized social API data. Influencers do not have Ignite logins."
            : "Browse the influencer directory curated by Ignite administrators."
        }
        action={
          admin && (
            <div className="flex gap-2">
              <button className="btn-light" onClick={() => open("import")}>
                Fetch via API
              </button>
              <button className="btn-primary" onClick={() => open("create")}>
                Add influencer
              </button>
            </div>
          )
        }
      />
      <ErrorBox error={a.error} />
      {notice && (
        <p
          role="status"
          className="my-3 rounded-xl bg-green-50 p-3 text-sm text-green-800"
        >
          {notice}
        </p>
      )}
      {mode && admin && (
        <form
          key={`${mode}-${target?.id}-${account?.id}`}
          className="panel my-4 grid gap-3"
          onSubmit={submit}
        >
          <h2>
            {mode === "create"
              ? "Add influencer"
              : mode === "edit"
                ? "Edit " + target.name
                : mode === "account"
                  ? "Social account for " + target.name
                  : target
                    ? "Fetch social account for " + target.name
                    : "Import influencer from API"}
          </h2>
          {(mode === "create" || mode === "edit") && (
            <ProfileFields item={target || {}} />
          )}
          {mode === "create" && (
            <div className="grid gap-3">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-medium">Platform details</h3>
                <button
                  type="button"
                  className="btn-light"
                  onClick={() =>
                    setPlatformRows((rows) => [
                      ...rows,
                      Math.max(...rows, -1) + 1,
                    ])
                  }
                >
                  Add platform
                </button>
              </div>
              {platformRows.map((row, index) => (
                <div className="grid gap-3 rounded-xl border p-3" key={row}>
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium">Platform {index + 1}</p>
                    {platformRows.length > 1 && (
                      <button
                        type="button"
                        className="text-sm text-muted hover:text-red-700"
                        onClick={() =>
                          setPlatformRows((rows) =>
                            rows.filter((value) => value !== row),
                          )
                        }
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <AccountFields
                    prefix={`platform_${row}`}
                    item={{}}
                  />
                </div>
              ))}
            </div>
          )}
          {mode === "account" && (
            <AccountFields item={account || {}} />
          )}
          {mode === "import" && (
            <>
              <ProviderSelect value={account?.provider} />
              <Field label="Username, handle or supported channel/Page ID">
                <input
                  name="identifier"
                  required
                  defaultValue={account?.handle || account?.external_id || ""}
                  maxLength={101}
                />
              </Field>
              <p className="text-sm text-muted">
                YouTube supports public channel lookup. Meta requires approved
                access. TikTok requires the specific user's consent. No
                statistics are invented if unavailable.
              </p>
            </>
          )}
          <div className="flex gap-2">
            <button className="btn-primary" disabled={a.busy}>
              {mode === "import" ? "Fetch and save" : "Save"}
            </button>
            <button
              className="btn-light"
              type="button"
              onClick={() => setMode(null)}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
      <div className="panel my-4 flex flex-wrap gap-3">
        <input
          className="flex-1"
          placeholder="Search name, category, location or handle"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
        />
        <select
          className="sm:w-44"
          value={platform}
          onChange={(e) => {
            setPlatform(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All platforms</option>
          {platforms.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>
      <QueryState q={data}>
        {(d) => (
          <>
            {!d.items.length ? (
              <Empty>No influencers found.</Empty>
            ) : (
              <div className="grid gap-4 lg:grid-cols-2">
                {d.items.map((i) => (
                  <article className="panel" key={i.id}>
                    <div className="flex justify-between gap-3">
                      <div>
                        <h2>{i.name}</h2>
                        <p className="text-sm text-muted">
                          {[i.category, i.location]
                            .filter(Boolean)
                            .join(" · ") || "No category or location"}
                        </p>
                      </div>
                      {!i.active && (
                        <span className="text-sm text-muted">Archived</span>
                      )}
                    </div>
                    {i.bio && (
                      <p className="my-3 text-sm whitespace-pre-wrap">
                        {i.bio}
                      </p>
                    )}
                    <div className="my-4 grid gap-2">
                      {i.accounts.map((s) => (
                        <div className="rounded-xl border p-3" key={s.id}>
                          <div className="flex flex-wrap justify-between gap-2">
                            <div className="flex items-center gap-2">
                              {s.profile_image_url ? (
                                <img
                                  src={s.profile_image_url}
                                  alt={`${s.provider} profile`}
                                  className="h-10 w-10 rounded-full object-cover"
                                  referrerPolicy="no-referrer"
                                  onError={(event) => {
                                    event.currentTarget.style.display = "none";
                                  }}
                                />
                              ) : (
                                <div
                                  className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-sm font-semibold text-muted"
                                  aria-hidden="true"
                                >
                                  {s.provider[0]?.toUpperCase()}
                                </div>
                              )}
                              <span className="font-semibold capitalize">
                                {s.provider}
                              </span>
                            </div>
                            <span className="text-sm">
                              {s.followers == null
                                ? "Audience unavailable"
                                : new Intl.NumberFormat().format(
                                    BigInt(s.followers),
                                  ) + " followers / subscribers"}
                            </span>
                          </div>
                          <div className="mt-1 text-sm text-muted">
                            {s.handle ? "@" + s.handle : ""} ·{" "}
                            {s.source === "api"
                              ? "API snapshot"
                              : "Manual entry"}
                            {s.fetched_at ? " · " + s.fetched_at + " UTC" : ""}
                          </div>
                          {s.profile_url &&
                            /^https:\/\//i.test(s.profile_url) && (
                              <a
                                className="link text-sm"
                                href={s.profile_url}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                Open profile
                              </a>
                            )}
                          {admin && (
                            <div className="mt-2 flex flex-wrap gap-2">
                              {s.source === "manual" && (
                                <button
                                  className="btn-light"
                                  onClick={() => open("account", i, s)}
                                >
                                  Edit social
                                </button>
                              )}
                              <button
                                className="btn-light"
                                disabled={a.busy}
                                onClick={() => refreshAccount(i, s)}
                              >
                                {a.busy ? "Refreshing…" : "Fetch / refresh"}
                              </button>
                              <button
                                className="btn-light"
                                disabled={a.busy}
                                onClick={() => {
                                  if (
                                    confirm(
                                      "Remove this social account from the directory?",
                                    )
                                  )
                                    a.run(() =>
                                      api(
                                        `/admin/influencers/${i.id}/accounts/${s.id}`,
                                        { method: "DELETE" },
                                      ),
                                    );
                                }}
                              >
                                Remove
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                      {!i.accounts.length && (
                        <p className="text-sm text-muted">
                          No social profiles yet.
                        </p>
                      )}
                    </div>
                    {admin && (
                      <div className="flex flex-wrap gap-2">
                        <button
                          className="btn-light"
                          onClick={() => open("edit", i)}
                        >
                          Edit profile
                        </button>
                        <button
                          className="btn-light"
                          onClick={() => open("account", i)}
                        >
                          Add social account
                        </button>
                        <button
                          className="btn-light"
                          onClick={() => open("import", i)}
                        >
                          Import account
                        </button>
                        <button
                          className="btn-light"
                          disabled={a.busy}
                          onClick={() =>
                            a.run(() =>
                              patch(`/admin/influencers/${i.id}`, {
                                active: !i.active,
                              }),
                            )
                          }
                        >
                          {i.active ? "Archive" : "Restore"}
                        </button>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
            <Pagination
              page={page}
              setPage={setPage}
              total={d.total}
              size={15}
            />
          </>
        )}
      </QueryState>
    </>
  );
}