import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  Archive,
  BriefcaseBusiness,
  Clock3,
  Copy,
  ExternalLink,
  Facebook,
  Instagram,
  LayoutGrid,
  Link as LinkIcon,
  List,
  MoreVertical,
  Music2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
  Youtube,
} from "lucide-react";
import { api, post, patch, resolveMediaUrl, API_ORIGIN } from "../../api/client.js";
import categories from "../../data/influencer-categories.json";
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
const platformIcons = {
  facebook: Facebook,
  instagram: Instagram,
  tiktok: Music2,
  youtube: Youtube,
};

const cap = (value) => value.charAt(0).toUpperCase() + value.slice(1);
const genderLabel = (gender) =>
  ({ m: "Male", f: "Female", other: "Other" })[gender] || "Not specified";

const profileFields = (form) => ({
  name: form.name,
  gender: form.gender || null,
  category: form.categories?.[0] || form.category || null,
  categories: form.categories || [],
  location: form.location || null,
  bio: form.bio || null,
  pr_package_available: form.pr_package_available === "yes",
  pr_package_location: form.pr_package_location || null,
  tiktok_work_url: form.tiktok_work_url || null,
  instagram_reels_url: form.instagram_reels_url || null,
  work_url: form.work_url || null,
  profile_image_provider: form.profile_image_provider || null,
});
const profileLinks = (form) =>
  platforms.map((provider) => ({
    provider,
    profile_url: form[`link_${provider}`] || null,
  }));
const accountFields = (form) => ({
  provider: form.provider,
  handle: null,
  profile_url: form.profile_url || null,
  followers: null,
});

function mergeAccountUpdates(influencer, updates) {
  const relevant = updates.filter(
    (account) => String(account.influencer_id) === String(influencer.id),
  );
  if (!relevant.length) return influencer;
  const byProvider = new Map(relevant.map((account) => [account.provider, account]));
  const existing = influencer.accounts || [];
  const accounts = existing.map(
    (account) => byProvider.get(account.provider) || account,
  );
  const existingProviders = new Set(existing.map((account) => account.provider));
  for (const account of relevant)
    if (!existingProviders.has(account.provider)) accounts.push(account);
  return { ...influencer, accounts };
}

/* ------------------------------------------------------------------ */
/* Edit / create form                                                  */
/* ------------------------------------------------------------------ */

function CategoryPicker({ options, selected, onChange }) {
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const q = query.trim().toLowerCase();
  const matches = options
    .filter((c) => !selected.includes(c) && c.toLowerCase().includes(q))
    .slice(0, 30);

  return (
    <div className="grid gap-2">
      {/* Real form values so FormData.getAll("categories") keeps working */}
      {selected.map((c) => (
        <input key={c} type="hidden" name="categories" value={c} />
      ))}

      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selected.map((c) => (
            <span
              key={c}
              className="inline-flex items-center gap-1 rounded-full bg-accent-soft py-1 pl-3 pr-1.5 text-sm text-accent"
            >
              {c}
              <button
                type="button"
                className="inline-flex h-5 w-5 items-center justify-center rounded-full hover:bg-black/10"
                aria-label={`Remove ${c}`}
                onClick={() => onChange(selected.filter((v) => v !== c))}
              >
                <X size={12} />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="relative">
        <input
          type="search"
          value={query}
          placeholder={selected.length ? "Add another category" : "Search and pick categories"}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 120)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault(); // don't submit the form
              if (matches[0]) {
                onChange([...selected, matches[0]]);
                setQuery("");
              }
            }
          }}
        />
        {focused && (
          <ul
            role="listbox"
            className="absolute z-10 mt-1 max-h-44 w-full overflow-y-auto rounded-xl border bg-white py-1 shadow-xl"
          >
            {matches.length ? (
              matches.map((c) => (
                <li key={c}>
                  <button
                    type="button"
                    role="option"
                    className="w-full px-3 py-2 text-left text-sm hover:bg-gray-50"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      onChange([...selected, c]);
                      setQuery("");
                    }}
                  >
                    {c}
                  </button>
                </li>
              ))
            ) : (
              <li className="px-3 py-2 text-sm text-muted">No matching categories.</li>
            )}
          </ul>
        )}
      </div>
    </div>
  );
}

function ProfileFields({ item = {}, onDeleteAccount, busy = false }) {
  const savedAccounts = Object.fromEntries(
    (item.accounts || []).map((account) => [account.provider, account]),
  );
  const imageAccounts = (item.accounts || []).filter(
    (account) => account.profile_image_url,
  );
  const [tab, setTab] = useState("details");
  const [links, setLinks] = useState(() =>
    Object.fromEntries(platforms.map((p) => [p, savedAccounts[p]?.profile_url || ""])),
  );
  const [selectedCategories, setSelectedCategories] = useState(() =>
    item.categories?.length ? item.categories : item.category ? [item.category] : [],
  );
  const categoryOptions = [...new Set([...categories, ...selectedCategories])];

  const linkCount = platforms.filter((p) => links[p].trim() !== "").length;
  const workCount = ["tiktok_work_url", "instagram_reels_url", "work_url"].filter(
    (key) => item[key],
  ).length;

  const tabs = [
    { id: "details", label: "Details", count: selectedCategories.length },
    { id: "social", label: "Social", count: linkCount },
    { id: "work", label: "Work", count: workCount },
  ];

  async function removeLink(platform) {
    const saved = savedAccounts[platform];
    if (saved && onDeleteAccount) {
      const ok = await onDeleteAccount(saved);
      if (!ok) return;
    }
    setLinks((current) => ({ ...current, [platform]: "" }));
  }

  // Panels are hidden (not unmounted) so every input stays in the form
  // and is still submitted when the user is on another tab.
  const panel = (id) => (tab === id ? "grid content-start gap-4" : "hidden");

  return (
    <>
      <Field label="Name">
        <input name="name" defaultValue={item.name || ""} required maxLength={160} />
      </Field>
      <Field label="Gender">
        <select name="gender" defaultValue={item.gender || ""}>
          <option value="">Not specified</option>
          <option value="m">Male</option>
          <option value="f">Female</option>
          <option value="other">Other</option>
        </select>
      </Field>

      <div role="tablist" aria-label="Profile sections" className="flex gap-1 border-b">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            onClick={() => setTab(t.id)}
            className={`-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-2 text-sm transition ${
              tab === t.id
                ? "border-accent font-semibold text-accent"
                : "border-transparent text-muted hover:text-black"
            }`}
          >
            {t.label}
            {t.count > 0 && (
              <span className="rounded-full bg-gray-100 px-1.5 text-xs text-muted">{t.count}</span>
            )}
          </button>
        ))}
      </div>

      <div className="h-[46vh] max-h-[420px] min-h-[260px] overflow-y-auto pr-1">
        {/* DETAILS */}
        <div role="tabpanel" id="panel-details" aria-labelledby="tab-details" className={panel("details")}>
          <div>
            <p className="mb-2 text-sm font-medium">Categories</p>
            <CategoryPicker
              options={categoryOptions}
              selected={selectedCategories}
              onChange={setSelectedCategories}
            />
          </div>
          <Field label="Location">
            <input name="location" defaultValue={item.location || ""} maxLength={160} />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="PR package available">
              <select
                name="pr_package_available"
                defaultValue={item.pr_package_available ? "yes" : "no"}
              >
                <option value="yes">Yes</option>
                <option value="no">No</option>
              </select>
            </Field>
            <Field label="PR package location">
              <input
                name="pr_package_location"
                defaultValue={item.pr_package_location || ""}
                maxLength={160}
              />
            </Field>
          </div>
          <Field label="Biography">
            <textarea
              name="bio"
              rows={3}
              className="resize-none"
              defaultValue={item.bio || ""}
              maxLength={3000}
            />
          </Field>
        </div>

        {/* SOCIAL */}
        <div role="tabpanel" id="panel-social" aria-labelledby="tab-social" className={panel("social")}>
          <p className="text-xs text-muted">Add public profile URLs only.</p>
          {platforms.map((platform) => {
            const Icon = platformIcons[platform];
            const hasLink = links[platform].trim() !== "";
            return (
              <div className="flex items-center gap-2" key={platform}>
                <span
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent"
                  title={platform}
                >
                  <Icon size={17} aria-hidden="true" />
                </span>
                <input
                  className="flex-1"
                  name={`link_${platform}`}
                  type="url"
                  aria-label={`${cap(platform)} URL`}
                  value={links[platform]}
                  onChange={(event) =>
                    setLinks((current) => ({ ...current, [platform]: event.target.value }))
                  }
                  placeholder={`https://${platform}.com/...`}
                  maxLength={500}
                />
                <button
                  type="button"
                  className={`btn-icon shrink-0 ${
                    hasLink ? "text-red-600" : "cursor-not-allowed bg-gray-200 text-gray-400 opacity-60"
                  }`}
                  disabled={!hasLink || busy}
                  aria-label={`Remove ${platform} link`}
                  title={hasLink ? `Remove ${platform} link` : "No link to remove"}
                  onClick={() => removeLink(platform)}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            );
          })}

          {item.id && (
            <div className="mt-2 border-t pt-4">
              <Field label="Profile picture from">
                <select
                  name="profile_image_provider"
                  defaultValue={item.profile_image_provider || ""}
                >
                  <option value="">Automatic (first available picture)</option>
                  {imageAccounts.map((account) => (
                    <option key={account.provider} value={account.provider}>
                      {cap(account.provider)}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          )}
        </div>

        {/* WORK */}
        <div role="tabpanel" id="panel-work" aria-labelledby="tab-work" className={panel("work")}>
          <Field label="TikTok work">
            <input name="tiktok_work_url" type="url" defaultValue={item.tiktok_work_url || ""} maxLength={500} />
          </Field>
          <Field label="Instagram Reels">
            <input name="instagram_reels_url" type="url" defaultValue={item.instagram_reels_url || ""} maxLength={500} />
          </Field>
          <Field label="Other work">
            <input name="work_url" type="url" defaultValue={item.work_url || ""} maxLength={500} />
          </Field>
        </div>
      </div>
    </>
  );
}

function AccountFields({ item = {} }) {
  return (
    <>
      <Field label="Platform">
        <select name="provider" defaultValue={item.provider || "instagram"} required>
          {platforms.map((platform) => (
            <option value={platform} key={platform}>{platform}</option>
          ))}
        </select>
      </Field>
      <Field label="Profile URL">
        <input
          name="profile_url"
          type="url"
          defaultValue={item.profile_url || ""}
          placeholder="https://..."
          maxLength={500}
          required
        />
      </Field>
    </>
  );
}

function ApifyImportForm({ target, onDone, onCancel }) {
  const [url, setUrl] = useState("");
  const [detected, setDetected] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function detect(value) {
    try {
      const host = new URL(value).hostname.replace(/^www\./, "");
      if (host === "instagram.com") return "instagram";
      if (host === "tiktok.com") return "tiktok";
      if (host === "facebook.com" || host === "fb.com") return "facebook";
      if (host === "youtube.com" || host === "youtu.be") return "youtube";
    } catch {
      return "";
    }
    return "";
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const platform = detected;
      const endpoint = platform === "youtube"
        ? "/admin/influencers/import"
        : "/admin/influencers/apify-import";
      const result = await post(endpoint, {
        ...(platform === "youtube" ? { provider: platform, identifier: url } : { identifier: url }),
        ...(target ? { influencerId: String(target.id) } : {}),
      });
      await onDone(result);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="grid gap-3" onSubmit={submit}>
      <Field label="Public profile URL">
        <input
          type="url"
          value={url}
          onChange={(event) => {
            setUrl(event.target.value);
            setDetected(detect(event.target.value));
          }}
          placeholder="https://www.instagram.com/username"
          required
          maxLength={500}
        />
      </Field>
      {detected && <p className="text-sm text-green-700">Detected platform: {detected}</p>}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div className="flex gap-2">
        <button className="btn-primary" disabled={busy || !detected}>
          {busy ? "Fetching..." : "Fetch profile"}
        </button>
        <button type="button" className="btn-light" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

function ProfileAvatar({ src, alt, initial, size = "h-10 w-10", onClick }) {
  const [failedSrc, setFailedSrc] = useState("");
  const avatar = (
    <span className={`relative inline-flex ${size} shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-100 text-sm font-semibold text-muted`}>
      {initial}
      {src && failedSrc !== src && (
        <img
          src={resolveMediaUrl(src)}
          alt={alt}
          className="absolute inset-0 h-full w-full object-cover"
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(src)}
        />
      )}
    </span>
  );
  return onClick ? (
    <button type="button" className="rounded-full" onClick={onClick} aria-label={`View ${alt} image`}>
      {avatar}
    </button>
  ) : avatar;
}

function Modal({ title, onClose, children, wide = false }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative my-auto max-h-[92vh] w-full overflow-y-auto rounded-2xl bg-white p-5 shadow-xl ${wide ? "max-w-2xl" : "max-w-xl"}`}
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2>{title}</h2>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Close dialog">
            <X size={18} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

/**
 * Dropdown actions menu. Rendered through a portal with fixed positioning so
 * it is not clipped by the table's `overflow-x-auto` wrapper.
 */
function ActionsMenu({ label, items }) {
  const [pos, setPos] = useState(null);
  const buttonRef = useRef(null);
  const menuRef = useRef(null);
  const open = pos !== null;

  function toggle() {
    if (open) {
      setPos(null);
      return;
    }
    const rect = buttonRef.current.getBoundingClientRect();
    const menuHeight = items.length * 40 + 8;
    const flipUp = window.innerHeight - rect.bottom < menuHeight && rect.top > menuHeight;
    setPos({
      top: flipUp ? rect.top - menuHeight - 4 : rect.bottom + 4,
      right: window.innerWidth - rect.right,
    });
  }

  useEffect(() => {
    if (!open) return undefined;
    const close = () => setPos(null);
    const onDown = (event) => {
      if (menuRef.current?.contains(event.target) || buttonRef.current?.contains(event.target)) return;
      close();
    };
    const onKey = (event) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="btn-icon"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        title="Actions"
        onClick={toggle}
      >
        <MoreVertical size={18} />
      </button>
      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            className="fixed z-40 w-60 overflow-hidden rounded-xl border bg-white py-1 shadow-xl"
            style={{ top: pos.top, right: pos.right }}
          >
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  role="menuitem"
                  disabled={item.disabled}
                  className={`flex h-10 w-full items-center gap-3 px-4 text-left text-sm hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 ${item.danger ? "text-red-600" : ""}`}
                  onClick={() => {
                    setPos(null);
                    item.onClick();
                  }}
                >
                  <Icon size={16} aria-hidden="true" />
                  {item.label}
                </button>
              );
            })}
          </div>,
          document.body,
        )}
    </>
  );
}

/**
 * Shows only the first 4 characters of a bio; the full text appears in a popup
 * on hover/focus. Portal + fixed positioning so the table's overflow wrapper
 * doesn't clip it.
 */
function BioPreview({ text }) {
  const [pos, setPos] = useState(null);
  const ref = useRef(null);

  function show() {
    const rect = ref.current.getBoundingClientRect();
    setPos({
      top: rect.bottom + 6,
      left: Math.max(8, Math.min(rect.left, window.innerWidth - 336)),
    });
  }

  return (
    <>
      <span
        ref={ref}
        tabIndex={0}
        className="mt-1 inline-block cursor-help text-xs text-muted"
        onMouseEnter={show}
        onMouseLeave={() => setPos(null)}
        onFocus={show}
        onBlur={() => setPos(null)}
      >
        {text.slice(0, 4)}{text.length > 4 ? "…" : ""}
      </span>
      {pos &&
        createPortal(
          <div
            role="tooltip"
            className="pointer-events-none fixed z-50 w-80 max-w-[90vw] whitespace-pre-wrap rounded-xl border bg-white p-3 text-sm shadow-xl"
            style={{ top: pos.top, left: pos.left }}
          >
            {text}
          </div>,
          document.body,
        )}
    </>
  );
}

function SocialLinks({ accounts = [], onImageClick }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {accounts.map((account) => {
        const Icon = platformIcons[account.provider] || ExternalLink;
        const hasImage = Boolean(account.profile_image_url);
        // With an image: small badge pinned to the image's top-right corner.
        // Without an image: the original standalone icon circle.
        const iconClass = hasImage
          ? "absolute -right-1.5 -top-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-accent-soft text-accent shadow-sm"
          : "inline-flex h-9 w-9 items-center justify-center rounded-full bg-accent-soft text-accent";
        const iconSize = hasImage ? 11 : 17;
        return (
          <div className="relative inline-flex" key={account.id || account.provider}>
            {hasImage && (
              <ProfileAvatar
                src={resolveMediaUrl(account.profile_image_url)}
                alt={`${account.provider} profile`}
                initial={account.provider[0]?.toUpperCase() || "?"}
                size="h-12 w-12"
                onClick={() => onImageClick(account)}
              />
            )}
            {account.profile_url ? (
              <a
                href={account.profile_url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open ${account.provider} profile`}
                title={account.provider}
                className={iconClass}
              >
                <Icon size={iconSize} aria-hidden="true" />
              </a>
            ) : (
              <span
                title={account.provider}
                className={hasImage ? iconClass.replace("bg-accent-soft text-accent", "bg-gray-100 text-muted") : "inline-flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-muted"}
              >
                <Icon size={iconSize} aria-hidden="true" />
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

function videoEmbedSource(video) {
  try {
    const url = new URL(video.video_url);
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    if (video.platform === "tiktok" && host === "tiktok.com") {
      const videoId = url.pathname.match(/\/video\/([A-Za-z0-9_-]+)/)?.[1];
      return videoId ? `https://www.tiktok.com/embed/v2/${videoId}` : null;
    }
    if (
      video.platform === "instagram" &&
      (host === "instagram.com" || host.endsWith(".instagram.com"))
    ) {
      const post = url.pathname.match(/^\/(reel|reels|p)\/([A-Za-z0-9_-]+)/);
      return post
        ? `https://www.instagram.com/${post[1]}/${post[2]}/embed`
        : null;
    }
  } catch {
    return null;
  }
  return null;
}

function ReelsVideos({ influencer }) {
  const [data, setData] = useState({ items: [], failures: [], syncs: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    api(`/influencers/${influencer.id}/videos`)
      .then((result) => {
        if (active) setData(result);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [influencer.id]);

  async function refresh() {
    setRefreshing(true);
    setError("");
    try {
      setData(await post(`/influencers/${influencer.id}/videos/refresh`, {}));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setRefreshing(false);
    }
  }

  const instagramVideos = data.items
    .filter((video) => video.platform === "instagram")
    .slice(0, 4);
  const instagramFailures = data.failures.filter(
    (failure) => failure.platform === "instagram",
  );

  return (
    <section className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">Instagram Reels</h3>
        <button
          type="button"
          className="btn-light !min-h-8 !px-3 !py-1"
          onClick={refresh}
          disabled={loading || refreshing}
          aria-busy={refreshing}
        >
          <RefreshCw size={14} aria-hidden="true" />
          {refreshing ? "Refreshing…" : "Refresh"}
        </button>
      </div>
      {loading && <p className="text-sm text-muted">Loading Instagram Reels…</p>}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {instagramFailures.map((failure) => (
        <p role="status" className="text-sm text-amber-700" key={failure.platform}>
          Could not fetch {failure.platform} videos: {failure.message}
        </p>
      ))}
      {!loading && instagramVideos.length > 0 && (
        <div
          aria-label="Instagram Reels feed"
          className="mx-auto flex w-full max-w-[420px] flex-col gap-4"
        >
          {instagramVideos.map((video) => {
            const embed = videoEmbedSource(video);
            return (
              <article
                className="reel-card relative h-[70vh] max-h-[720px] shrink-0 overflow-hidden rounded-2xl bg-gray-950"
                key={`${video.platform}-${video.video_id}`}
              >
                {embed ? (
                  <iframe
                    className="absolute inset-0 h-full w-full border-0"
                    src={embed}
                    title={`${video.platform} video`}
                    loading="lazy"
                    scrolling="no"
                    allow="autoplay; encrypted-media; picture-in-picture; web-share"
                    allowFullScreen
                  />
                ) : (
                  <a
                    className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-white hover:bg-black/80"
                    href={video.video_url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Open this {video.platform} video
                  </a>
                )}
                <a
                  className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/60 px-3 py-1.5 text-xs font-medium text-white hover:bg-black/80"
                  href={video.video_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open ${video.platform} video in a new tab`}
                >
                  <ExternalLink size={13} aria-hidden="true" />
                  Open
                </a>
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/70 to-transparent px-4 pb-4 pt-20 text-white">
                  <p className="reel-caption mt-1 line-clamp-4 text-sm font-medium">
                    {video.caption || "Caption unavailable"}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-white/80">
                    <span>Views: {formatFollowers(video.views)}</span>
                    <span>Likes: {formatFollowers(video.likes)}</span>
                    {video.published_at && (
                      <time dateTime={video.published_at}>
                        {fetchedDate(video.published_at)}
                      </time>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      {!loading && !error && instagramVideos.length === 0 && (
        <p className="text-sm text-muted">No Instagram Reels found for this influencer.</p>
      )}
    </section>
  );
}

function WorkLinks({ influencer }) {
  const links = [
    ["TikTok", influencer.tiktok_work_url],
    ["Instagram Reels", influencer.instagram_reels_url],
    ["Other work", influencer.work_url],
  ].filter(([, url]) => url);
  function embedSource(label, value) {
    try {
      const url = new URL(value);
      const host = url.hostname.replace(/^www\./, "");
      if (label === "TikTok" && host === "tiktok.com") {
        const videoId = url.pathname.match(/\/video\/(\d+)/)?.[1];
        return videoId ? `https://www.tiktok.com/embed/v2/${videoId}` : null;
      }
      if (label === "Instagram Reels" && host === "instagram.com") {
        const path = url.pathname.match(/^\/(reel|reels|p)\/([A-Za-z0-9_-]+)/);
        return path ? `https://www.instagram.com/${path[1]}/${path[2]}/embed` : null;
      }
    } catch {
      return null;
    }
    return null;
  }
  return (
    <div className="grid gap-5">
      <ReelsVideos influencer={influencer} />
      {links.length > 0 ? (
        <section className="grid gap-3">
          <h3 className="text-sm font-semibold">Saved work samples</h3>
          {links.map(([label, url]) => {
            const embed = embedSource(label, url);
            return (
              <div className="grid gap-2 rounded-xl border p-3" key={label}>
                <div className="flex items-center justify-between text-sm font-semibold">
                  <span>{label}</span>
                  <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${label} work`}>
                    <ExternalLink size={16} aria-hidden="true" />
                  </a>
                </div>
                {embed ? (
                  <iframe
                    className="w-full rounded-lg"
                    style={{ height: label === "TikTok" ? 560 : 480 }}
                    src={embed}
                    title={`${influencer.name} ${label} work`}
                    loading="lazy"
                    allow="encrypted-media; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <a className="link break-all text-sm" href={url} target="_blank" rel="noopener noreferrer">
                    Open work sample
                  </a>
                )}
              </div>
            );
          })}
        </section>
      ) : (
        <p className="text-sm text-muted">No saved work samples have been added.</p>
      )}
    </div>
  );
}

function fetchedDate(value) {
  if (!value) return "";
  const stringValue = String(value);
  const date = new Date(stringValue.includes("T") ? stringValue : `${stringValue.replace(" ", "T")}Z`);
  return Number.isNaN(date.getTime())
    ? ""
    : new Intl.DateTimeFormat("en-NP", { dateStyle: "medium", timeZone: "Asia/Kathmandu" }).format(date);
}

function refreshedDate(value) {
  if (!value) return "";
  const stringValue = String(value);
  const date = new Date(
    stringValue.includes("T") ? stringValue : `${stringValue.replace(" ", "T")}Z`,
  );
  return Number.isNaN(date.getTime())
    ? ""
    : new Intl.DateTimeFormat("en-NP", {
        dateStyle: "medium",
        timeZone: "Asia/Kathmandu",
      }).format(date);
}

function accountPageUrl(account) {
  if (account.profile_url) return account.profile_url;
  const handle = account.handle?.replace(/^@/, "");
  if (account.provider === "youtube") {
    if (account.external_id) return `https://www.youtube.com/channel/${account.external_id}`;
    return handle ? `https://www.youtube.com/@${handle}` : null;
  }
  if (!handle && account.provider === "facebook" && account.external_id)
    return `https://www.facebook.com/${account.external_id}`;
  if (!handle) return null;
  if (account.provider === "facebook") return `https://www.facebook.com/${handle}`;
  if (account.provider === "instagram") return `https://www.instagram.com/${handle}/`;
  if (account.provider === "tiktok") return `https://www.tiktok.com/@${handle}`;
  return null;
}

function formatFollowers(value) {
  if (value == null || value === "") return "—";
  try {
    return new Intl.NumberFormat().format(BigInt(value));
  } catch {
    return String(value);
  }
}

function FollowerCount({ account }) {
  const count = formatFollowers(account.followers);
  const href = accountPageUrl(account);
  if (!href) return <span className="font-semibold">{count} followers</span>;
  return (
    <a className="font-bold text-accent hover:underline" href={href} target="_blank" rel="noopener noreferrer">
      {count}
      <span className="ml-1 font-normal">followers</span>
    </a>
  );
}

/* ------------------------------------------------------------------ */
/* Filters                                                             */
/* ------------------------------------------------------------------ */

const FILTER_STORAGE_KEY = "influencer-directory-filters";
const EMPTY_FILTERS = {
  platforms: [],
  categories: [],
  gender: "",
  location: "",
  prAvailability: "",
  prLocation: "",
  minFollowers: "",
  maxFollowers: "",
  hasWorkSamples: "",
};

function loadFilters() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(FILTER_STORAGE_KEY) || "{}");
    return { ...EMPTY_FILTERS, ...saved };
  } catch {
    return EMPTY_FILTERS;
  }
}

// Each chip carries a `clear` patch that removes just that filter.
function buildChips(f) {
  const chips = [];
  f.platforms.forEach((p) =>
    chips.push({ key: `platform-${p}`, label: cap(p), clear: { platforms: f.platforms.filter((v) => v !== p) } }),
  );
  f.categories.forEach((c) =>
    chips.push({ key: `category-${c}`, label: c, clear: { categories: f.categories.filter((v) => v !== c) } }),
  );
  if (f.gender)
    chips.push({
      key: "gender",
      label: `Gender: ${f.gender === "unknown" ? "Not specified" : genderLabel(f.gender)}`,
      clear: { gender: "" },
    });
  if (f.location) chips.push({ key: "location", label: `Location: ${f.location}`, clear: { location: "" } });
  if (f.prAvailability)
    chips.push({
      key: "prAvailability",
      label: f.prAvailability === "available" ? "PR package: available" : "PR package: not available",
      clear: { prAvailability: "" },
    });
  if (f.prLocation) chips.push({ key: "prLocation", label: `PR location: ${f.prLocation}`, clear: { prLocation: "" } });
  if (f.hasWorkSamples)
    chips.push({
      key: "hasWorkSamples",
      label: f.hasWorkSamples === "yes" ? "Has work samples" : "No work samples",
      clear: { hasWorkSamples: "" },
    });
  if (f.minFollowers !== "" || f.maxFollowers !== "")
    chips.push({
      key: "followers",
      label: `Followers: ${f.minFollowers !== "" ? f.minFollowers : "0"} – ${f.maxFollowers !== "" ? f.maxFollowers : "∞"}`,
      clear: { minFollowers: "", maxFollowers: "" },
    });
  return chips;
}

function FilterSection({ title, children }) {
  return (
    <section className="grid gap-2 border-b pb-4 last:border-0">
      <h3 className="text-sm font-semibold">{title}</h3>
      {children}
    </section>
  );
}

function ToggleChip({ active, onClick, children }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-full border px-3 py-1.5 text-sm transition ${
        active ? "border-accent bg-accent-soft font-medium text-accent" : "bg-white hover:bg-gray-50"
      }`}
    >
      {children}
    </button>
  );
}

function FilterDrawer({ filters, onChange, onReset, onClose, total, activeCount }) {
  const [categoryQuery, setCategoryQuery] = useState("");

  useEffect(() => {
    const onKey = (event) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const toggle = (key, value) =>
    onChange({
      [key]: filters[key].includes(value)
        ? filters[key].filter((v) => v !== value)
        : [...filters[key], value],
    });

  const visibleCategories = categories.filter((c) =>
    c.toLowerCase().includes(categoryQuery.trim().toLowerCase()),
  );

  return createPortal(
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside role="dialog" aria-modal="true" aria-label="Filters" className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <header className="flex items-center justify-between border-b px-5 py-4">
          <h2 className="text-lg font-semibold">
            Filters{activeCount > 0 && <span className="ml-2 text-sm font-normal text-muted">({activeCount} active)</span>}
          </h2>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Close filters">
            <X size={18} />
          </button>
        </header>

        <div className="grid flex-1 content-start gap-5 overflow-y-auto px-5 py-4">
          <FilterSection title="Platforms">
            <div className="flex flex-wrap gap-2">
              {platforms.map((p) => {
                const Icon = platformIcons[p];
                return (
                  <ToggleChip key={p} active={filters.platforms.includes(p)} onClick={() => toggle("platforms", p)}>
                    <span className="inline-flex items-center gap-1.5">
                      <Icon size={14} aria-hidden="true" /> {cap(p)}
                    </span>
                  </ToggleChip>
                );
              })}
            </div>
            <p className="text-xs text-muted">Shows influencers with any selected platform.</p>
          </FilterSection>

          <FilterSection title="Gender">
            <select
              aria-label="Filter influencers by gender"
              value={filters.gender}
              onChange={(e) => onChange({ gender: e.target.value })}
            >
              <option value="">Any gender</option>
              <option value="f">Female</option>
              <option value="m">Male</option>
              <option value="other">Other</option>
              <option value="unknown">Not specified</option>
            </select>
          </FilterSection>

          <FilterSection title="Categories">
            <input
              type="search"
              placeholder="Search categories"
              value={categoryQuery}
              onChange={(e) => setCategoryQuery(e.target.value)}
            />
            <div className="flex max-h-48 flex-wrap gap-2 overflow-y-auto">
              {visibleCategories.map((c) => (
                <ToggleChip key={c} active={filters.categories.includes(c)} onClick={() => toggle("categories", c)}>
                  {c}
                </ToggleChip>
              ))}
              {!visibleCategories.length && <p className="text-sm text-muted">No matching categories.</p>}
            </div>
          </FilterSection>

          <FilterSection title="Location">
            <input
              value={filters.location}
              onChange={(e) => onChange({ location: e.target.value })}
              placeholder="e.g. Kathmandu"
              maxLength={160}
            />
          </FilterSection>

          <FilterSection title="PR package">
            <div className="flex flex-wrap gap-2">
              {[["", "Any"], ["available", "Available"], ["unavailable", "Not available"]].map(([value, label]) => (
                <ToggleChip key={value} active={filters.prAvailability === value} onClick={() => onChange({ prAvailability: value })}>
                  {label}
                </ToggleChip>
              ))}
            </div>
            <input
              value={filters.prLocation}
              onChange={(e) => onChange({ prLocation: e.target.value })}
              placeholder="Package location"
              maxLength={160}
            />
          </FilterSection>

          <FilterSection title="Work samples">
            <div className="flex flex-wrap gap-2">
              {[["", "Any"], ["yes", "Has samples"], ["no", "No samples"]].map(([value, label]) => (
                <ToggleChip key={value} active={filters.hasWorkSamples === value} onClick={() => onChange({ hasWorkSamples: value })}>
                  {label}
                </ToggleChip>
              ))}
            </div>
          </FilterSection>

          <FilterSection title="Total followers">
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number" min="0" step="1" placeholder="Min"
                aria-label="Minimum total followers"
                value={filters.minFollowers}
                onChange={(e) => onChange({ minFollowers: e.target.value })}
              />
              <input
                type="number" min="0" step="1" placeholder="Max"
                aria-label="Maximum total followers"
                value={filters.maxFollowers}
                onChange={(e) => onChange({ maxFollowers: e.target.value })}
              />
            </div>
          </FilterSection>
        </div>

        <footer className="flex items-center justify-between gap-3 border-t px-5 py-4">
          <button type="button" className="btn-light" onClick={onReset} disabled={!activeCount}>
            Clear all
          </button>
          <button type="button" className="btn-primary" onClick={onClose}>
            {typeof total === "number" ? `Show ${total} result${total === 1 ? "" : "s"}` : "Done"}
          </button>
        </footer>
      </aside>
    </div>,
    document.body,
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export function Influencers() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const admin = isAdmin(user);
  const action = useAction();
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("name");
  const [filters, setFilters] = useState(loadFilters);
  const [filterOpen, setFilterOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [archived, setArchived] = useState(false);
  const [view, setView] = useState("table");
  const [mode, setMode] = useState("");
  const [target, setTarget] = useState(null);
  const [account, setAccount] = useState(null);
  const [media, setMedia] = useState(null);
  const [notice, setNotice] = useState("");
  const [refreshFailures, setRefreshFailures] = useState([]);

  const chips = buildChips(filters);
  const activeCount = chips.length;

  useEffect(() => {
    try {
      sessionStorage.setItem(FILTER_STORAGE_KEY, JSON.stringify(filters));
    } catch {
      /* storage unavailable */
    }
  }, [filters]);

  function updateFilters(patchValues) {
    setFilters((current) => ({ ...current, ...patchValues }));
    setPage(1);
  }
  function resetFilters() {
    setFilters(EMPTY_FILTERS);
    setPage(1);
  }

  const params = new URLSearchParams({
    q: search,
    page: String(page),
    sort,
    ...(filters.gender ? { gender: filters.gender } : {}),
    ...(filters.location ? { location: filters.location } : {}),
    ...(filters.prAvailability ? { prAvailability: filters.prAvailability } : {}),
    ...(filters.prLocation ? { prLocation: filters.prLocation } : {}),
    ...(filters.minFollowers !== "" ? { minFollowers: filters.minFollowers } : {}),
    ...(filters.maxFollowers !== "" ? { maxFollowers: filters.maxFollowers } : {}),
    ...(filters.hasWorkSamples ? { hasWorkSamples: filters.hasWorkSamples } : {}),
    ...(admin ? { archived: String(archived) } : {}),
  });
  for (const category of filters.categories) params.append("categories", category);
  for (const platform of filters.platforms) params.append("platforms", platform);
  const query = `/influencers?${params.toString()}`;
  const data = useData(query);
  const isInfluencerListQuery = ({ queryKey }) =>
    typeof queryKey[0] === "string" && queryKey[0].startsWith("/influencers?");

  async function applyAccountUpdates(accounts = []) {
    if (!accounts.length) return;
    await queryClient.cancelQueries({ predicate: isInfluencerListQuery });
    queryClient.setQueriesData(
      { predicate: isInfluencerListQuery },
      (current) => current?.items
        ? {
            ...current,
            items: current.items.map((influencer) =>
              mergeAccountUpdates(influencer, accounts),
            ),
          }
        : current,
    );
    setTarget((current) =>
      current ? mergeAccountUpdates(current, accounts) : current,
    );
    setMedia((current) =>
      current?.influencer
        ? {
            ...current,
            influencer: mergeAccountUpdates(current.influencer, accounts),
          }
        : current,
    );
  }

  useEffect(() => {
    const items = data.data?.items;
    if (!items) return;
    const latestById = new Map(items.map((item) => [String(item.id), item]));
    setTarget((current) =>
      current ? latestById.get(String(current.id)) || current : current,
    );
    setMedia((current) => {
      if (!current?.influencer) return current;
      const latest = latestById.get(String(current.influencer.id));
      if (!latest) return current;
      const source = current.provider
        ? latest.accounts.find((account) => account.provider === current.provider)
            ?.profile_image_url
        : null;
      return {
        ...current,
        influencer: latest,
        ...(source ? { src: source } : {}),
      };
    });
  }, [data.data]);

  function open(nextMode, influencer = null, socialAccount = null) {
    setMode(nextMode);
    setTarget(influencer);
    setAccount(socialAccount);
    setNotice("");
  }

  function closeModal() {
    setMode("");
    setTarget(null);
    setAccount(null);
    setMedia(null);
  }

  function reportRefresh(result, label) {
    setRefreshFailures(result.failures || []);
    setNotice(
      `${label}: ${result.refreshed} account${result.refreshed === 1 ? "" : "s"} refreshed` +
        (result.failed ? `; ${result.failed} failed.` : "."),
    );
  }

  async function refreshProfile(influencer) {
    const result = await post(`/admin/influencers/${influencer.id}/refresh`, {});
    await applyAccountUpdates(result.accounts);
    reportRefresh(result, influencer.name);
    await data.refetch();
  }

  async function refreshAll() {
    const result = await post("/admin/influencers/refresh", {});
    await applyAccountUpdates(result.accounts);
    reportRefresh(result, "All influencers");
    await data.refetch();
  }

  async function toggleProfileAutoRefresh(influencer, enabled) {
    await patch(`/admin/influencers/${influencer.id}/auto-refresh`, { enabled });
    await data.refetch();
    setNotice(`Auto-refresh ${enabled ? "enabled" : "disabled"} for ${influencer.name}'s platforms.`);
  }

  async function submit(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const form = Object.fromEntries(formData);
    form.categories = formData.getAll("categories");
    const saved = await action.run(async () => {
      if (mode === "create")
        return post("/admin/influencers", {
          ...profileFields(form),
          accounts: profileLinks(form),
        });
      if (mode === "edit")
        return patch(`/admin/influencers/${target.id}`, {
          ...profileFields(form),
          accounts: profileLinks(form),
        });
      if (mode === "account")
        return post(`/admin/influencers/${target.id}/accounts`, accountFields(form));
      if (mode === "import")
        return post("/admin/influencers/import", {
          provider: form.provider,
          identifier: form.identifier,
          ...(target ? { influencerId: String(target.id) } : {}),
        });
      return undefined;
    });
    if (saved === undefined) return;
    const updatedAccounts =
      saved.accounts || (saved.account ? [saved.account] : []);
    await applyAccountUpdates(updatedAccounts);
    setRefreshFailures(saved.failures || []);
    setNotice(
      saved.failures?.length
        ? "Saved, but some social profile details could not be fetched."
        : "Saved successfully.",
    );
    closeModal();
    await data.refetch();
  }

  async function deleteInfluencer(influencer) {
    if (!window.confirm(`Permanently delete ${influencer.name}? This cannot be undone.`)) return;
    await action.run(async () => {
      await api(`/admin/influencers/${influencer.id}`, { method: "DELETE" });
      await data.refetch();
      setNotice(`${influencer.name} was deleted.`);
    });
  }

  async function setArchivedStatus(influencer) {
    await patch(`/admin/influencers/${influencer.id}`, { active: archived });
    await data.refetch();
  }

  // Used by the edit-profile form: deletes a saved social link and keeps the
  // open modal's data in sync so the removed account isn't treated as saved.
  async function removeSocialAccount(socialAccount) {
    if (!target) return false;
    if (!window.confirm(`Remove this ${socialAccount.provider} link from the directory?`)) return false;
    const ok = await action.run(async () => {
      await api(`/admin/influencers/${target.id}/accounts/${socialAccount.id}`, { method: "DELETE" });
      await data.refetch();
      setNotice(`${socialAccount.provider} link removed.`);
      return true;
    });
    if (ok) {
      setTarget((current) =>
        current
          ? { ...current, accounts: current.accounts.filter((a) => a.id !== socialAccount.id) }
          : current,
      );
    }
    return Boolean(ok);
  }

  function renderProfileActions(influencer) {
    if (!admin) return null;
    const hasAccounts = influencer.accounts.length > 0;
    const autoRefreshEnabled =
      hasAccounts && influencer.accounts.every((item) => item.auto_refresh_enabled);

    const items = [
      { label: "Edit influencer", icon: Pencil, onClick: () => open("edit", influencer) },
      { label: "Add social link", icon: LinkIcon, onClick: () => open("account", influencer) },
      {
        label: "Generate Edit Form Link",
        icon: Copy,
        disabled: action.busy,
        onClick: async () => {
          try {
            const result = await post(`/admin/influencers/${influencer.id}/edit-link`, {});
            await navigator.clipboard.writeText(result.url);
            setNotice(`Edit link for ${influencer.name} copied to clipboard.`);
          } catch (e) {
            setNotice("Edit link generated but clipboard copy failed.");
          }
        },
      },
      {
        label: "Refresh all platforms",
        icon: RefreshCw,
        disabled: action.busy || !hasAccounts,
        onClick: () => action.run(() => refreshProfile(influencer)),
      },
      {
        label: `Auto-refresh: ${autoRefreshEnabled ? "on (turn off)" : "off (turn on)"}`,
        icon: Clock3,
        disabled: action.busy || !hasAccounts,
        onClick: () => action.run(() => toggleProfileAutoRefresh(influencer, !autoRefreshEnabled)),
      },
      {
        label: archived ? "Restore influencer" : "Archive influencer",
        icon: Archive,
        disabled: action.busy,
        onClick: () => action.run(() => setArchivedStatus(influencer)),
      },
      {
        label: "Delete influencer",
        icon: Trash2,
        danger: true,
        disabled: action.busy,
        onClick: () => deleteInfluencer(influencer),
      },
    ];

    return <ActionsMenu label={`Actions for ${influencer.name}`} items={items} />;
  }

  function renderAvatar(influencer, large = false) {
    const accountWithImage =
      influencer.accounts.find(
        (item) =>
          item.provider === influencer.profile_image_provider &&
          item.profile_image_url,
      ) || influencer.accounts.find((item) => item.profile_image_url);
    const initial = influencer.name[0]?.toUpperCase() || "?";
    const size = large ? "h-14 w-14" : "h-10 w-10";
    return (
      <ProfileAvatar
        src={accountWithImage?.profile_image_url}
        alt={`${influencer.name} profile`}
        initial={initial}
        size={size}
        onClick={accountWithImage
          ? () => setMedia({
              type: "image",
              influencer,
              provider: accountWithImage.provider,
              src: accountWithImage.profile_image_url,
            })
          : undefined}
      />
    );
  }

  return (
    <>
      <PageTitle
        title={admin ? "Manage influencers" : "Influencer directory"}
        description={admin
          ? "Manage influencer profiles, social links and work samples."
          : "Browse the influencer directory curated by Ignite administrators."}
        action={admin && (
          <div className="flex flex-wrap gap-2">
            {!archived && (
              <button type="button" className="btn-light" disabled={action.busy} onClick={() => action.run(refreshAll)}>
                <RefreshCw size={16} className={action.busy ? "animate-spin" : ""} />
                Refresh all
              </button>
            )}
            {admin && (
              <button
                type="button"
                className="btn-light"
                onClick={async () => {
                  try {
                    const result = await post("/admin/influencers/form-link", {});
                    await navigator.clipboard.writeText(result.url);
                    setNotice("Registration link copied to clipboard: " + result.url);
                  } catch (e) {
                    setNotice("Link generated but clipboard copy failed. Check console.");
                    console.info("[form-link]", e);
                  }
                }}
              >
                <Copy size={16} aria-hidden="true" /> Create Form Link
              </button>
            )}
            <button type="button" className="btn-primary" onClick={() => open("create")}>
              <Plus size={18} aria-hidden="true" /> Add influencer
            </button>
          </div>
        )}
      />
      {admin && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2" role="tablist" aria-label="Influencer sections">
            <button type="button" role="tab" aria-selected={!archived} className={!archived ? "btn-primary" : "btn-light"} onClick={() => { setArchived(false); setPage(1); }}>
              Influencers
            </button>
            <button type="button" role="tab" aria-selected={archived} className={archived ? "btn-primary" : "btn-light"} onClick={() => { setArchived(true); setPage(1); }}>
              <Archive size={16} aria-hidden="true" /> Archive
            </button>
          </div>
          <div className="flex gap-2" aria-label="View format">
            <button type="button" className={view === "table" ? "btn-primary" : "btn-light"} aria-pressed={view === "table"} onClick={() => setView("table")}>
              <List size={17} /> Table
            </button>
            <button type="button" className={view === "grid" ? "btn-primary" : "btn-light"} aria-pressed={view === "grid"} onClick={() => setView("grid")}>
              <LayoutGrid size={17} /> Grid
            </button>
          </div>
        </div>
      )}
      {!admin && (
        <div className="mb-4 flex justify-end gap-2" aria-label="View format">
          <button type="button" className={view === "table" ? "btn-primary" : "btn-light"} aria-pressed={view === "table"} onClick={() => setView("table")}>
            <List size={17} /> Table
          </button>
          <button type="button" className={view === "grid" ? "btn-primary" : "btn-light"} aria-pressed={view === "grid"} onClick={() => setView("grid")}>
            <LayoutGrid size={17} /> Grid
          </button>
        </div>
      )}
      <ErrorBox error={action.error} />
      {notice && <p role="status" className="my-3 rounded-xl bg-green-50 p-3 text-sm text-green-800">{notice}</p>}
      {refreshFailures.length > 0 && (
        <div role="alert" className="my-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">
          {refreshFailures.map((failure) => (
            <p key={failure.accountId || failure.provider}>
              {failure.influencer
                ? `${failure.influencer} (${failure.provider})`
                : failure.provider}
              : {failure.message}
            </p>
          ))}
        </div>
      )}

      <div className="panel my-4 grid gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              className="w-full !pl-9"
              placeholder="Search name, category, location or handle"
              value={search}
              onChange={(event) => { setSearch(event.target.value); setPage(1); }}
            />
          </div>
          <select
            aria-label="Sort influencers"
            className="sm:w-52"
            value={sort}
            onChange={(event) => { setSort(event.target.value); setPage(1); }}
          >
            <option value="name">Sort by name</option>
            <option value="followers">Followers: high to low</option>
          </select>
          <button type="button" className="btn-light" onClick={() => setFilterOpen(true)} aria-haspopup="dialog">
            <SlidersHorizontal size={16} aria-hidden="true" />
            Filters
            {activeCount > 0 && (
              <span className="ml-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-xs font-semibold text-white">
                {activeCount}
              </span>
            )}
          </button>
        </div>

        {activeCount > 0 && (
          <div className="flex flex-wrap items-center gap-2" aria-label="Active filters">
            {chips.map((chip) => (
              <span key={chip.key} className="inline-flex items-center gap-1 rounded-full bg-accent-soft py-1 pl-3 pr-1.5 text-sm text-accent">
                {chip.label}
                <button
                  type="button"
                  className="inline-flex h-5 w-5 items-center justify-center rounded-full hover:bg-black/10"
                  aria-label={`Remove filter ${chip.label}`}
                  onClick={() => updateFilters(chip.clear)}
                >
                  <X size={12} />
                </button>
              </span>
            ))}
            <button type="button" className="text-sm font-medium text-muted underline hover:text-black" onClick={resetFilters}>
              Clear all
            </button>
          </div>
        )}
      </div>

      {filterOpen && (
        <FilterDrawer
          filters={filters}
          onChange={updateFilters}
          onReset={resetFilters}
          onClose={() => setFilterOpen(false)}
          total={data.data?.total}
          activeCount={activeCount}
        />
      )}

      <QueryState q={data}>
        {(result) => (
          <>
            {!result.items.length ? (
              <Empty>{archived ? "No archived influencers." : "No influencers found."}</Empty>
            ) : view === "table" ? (
              <div className="panel overflow-visible p-0">
                <table className="w-full min-w-[1100px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b bg-gray-50 text-xs uppercase tracking-wide text-muted">
                      <th className="sticky top-[72px] z-30 w-16 bg-gray-50 px-4 py-3">S.N.</th>
                      <th className="sticky top-[72px] z-30 bg-gray-50 px-4 py-3">Influencer</th>
                      <th className="sticky top-[72px] z-30 bg-gray-50 px-4 py-3">Category / location</th>
                      <th className="sticky top-[72px] z-30 bg-gray-50 px-4 py-3">PR package</th>
                      {platforms.map((provider) => {
                        const Icon = platformIcons[provider];
                        return (
                          <th className="sticky top-[72px] z-30 bg-gray-50 px-4 py-3 text-center" key={provider}>
                            <span className="inline-flex items-center gap-2 normal-case" title={provider}>
                              <Icon size={18} aria-hidden="true" />
                              <span className="sr-only">{provider}</span>
                            </span>
                          </th>
                        );
                      })}
                      <th className="sticky top-[72px] z-30 bg-gray-50 px-4 py-3">Work</th>
                      {admin && <th className="sticky top-[72px] z-30 bg-gray-50 px-4 py-3">Actions</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {result.items.map((influencer, index) => (
                      <tr className="border-b last:border-0" key={influencer.id}>
                        <td className="px-4 py-4 text-muted">
                          {(page - 1) * 15 + index + 1}
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-3">
                            {renderAvatar(influencer)}
                            <div>
                              <p className="font-semibold">{influencer.name}</p>
                              {influencer.bio && <BioPreview text={influencer.bio} />}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <p>
                            {influencer.categories?.join(", ") ||
                              influencer.category ||
                              "—"}
                          </p>
                          <p className="mt-1 text-xs text-muted">{influencer.location || "—"}</p>
                          <p className="mt-1 text-xs text-muted">{genderLabel(influencer.gender)}</p>
                        </td>
                        <td className="px-4 py-4">
                          <p>{influencer.pr_package_available ? "Available" : "Not available"}</p>
                          {influencer.pr_package_location && <p className="mt-1 text-xs text-muted">{influencer.pr_package_location}</p>}
                        </td>
                        {platforms.map((provider) => {
                          const social = influencer.accounts.find((item) => item.provider === provider);
                          const date = refreshedDate(social?.fetched_at);
                          return (
                            <td className="px-4 py-4 text-center" key={provider}>
                              {social ? (
                                <>
                                  {social.display_name && (
                                    <p className="font-semibold">{social.display_name}</p>
                                  )}
                                  {social.handle && (
                                    <p className="text-xs text-muted">@{social.handle}</p>
                                  )}
                                  <FollowerCount account={social} />
                                  {date && (
                                    <p className="mt-1 text-xs text-muted" title={social.scraping_source ? `Source: ${social.scraping_source}` : undefined}>
                                      {date}
                                    </p>
                                  )}
                                </>
                              ) : (
                                <span className="text-muted">—</span>
                              )}
                            </td>
                          );
                        })}
                        <td className="px-4 py-4">
                          <button type="button" className="btn-light !min-h-9 !px-3 !py-1.5" onClick={() => setMedia({ type: "work", influencer })}>
                            <BriefcaseBusiness size={15} />
                          </button>
                        </td>
                        {admin && <td className="px-4 py-4">{renderProfileActions(influencer)}</td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {result.items.map((influencer, index) => (
                  <article className="panel grid content-start gap-4" key={influencer.id}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sm font-semibold text-accent">
                          {(page - 1) * 15 + index + 1}
                        </span>
                        {renderAvatar(influencer, true)}
                        <div>
                          <h2>{influencer.name}</h2>
                          <p className="text-sm text-muted">{[influencer.categories?.join(", ") || influencer.category, influencer.location].filter(Boolean).join(" · ") || "—"}</p>
                        </div>
                      </div>
                      {renderProfileActions(influencer)}
                    </div>
                    {influencer.bio && <BioPreview text={influencer.bio} />}
                    <div className="rounded-xl bg-gray-50 p-3 text-sm">
                      <p className="font-semibold">PR package: {influencer.pr_package_available ? "Available" : "Not available"}</p>
                      {influencer.pr_package_location && <p className="mt-1 text-muted">{influencer.pr_package_location}</p>}
                    </div>
                    <div>
                      <SocialLinks
                        accounts={influencer.accounts}
                        onImageClick={(social) => setMedia({
                          type: "image",
                          influencer,
                          provider: social.provider,
                          src: social.profile_image_url,
                        })}
                      />
                      <div className="mt-3 grid gap-2">
                        {influencer.accounts.map((social) => (
                          <div className="grid gap-1 text-sm" key={social.id}>
                            <div className="flex items-center justify-between gap-3">
                              <span className="capitalize text-muted">{social.provider}</span>
                              <FollowerCount account={social} />
                            </div>
                            <div className="flex min-w-0 items-center gap-2">
                              {social.display_name && (
                                <span
                                  className="min-w-0 flex-1 truncate font-medium"
                                  title={social.display_name}
                                >
                                  {social.display_name}
                                </span>
                              )}
                              {social.handle && (
                                <span
                                  className="max-w-[35%] shrink-0 truncate text-xs text-muted"
                                  title={`@${social.handle}`}
                                >
                                  @{social.handle}
                                </span>
                              )}
                              {social.fetched_at && (
                                <span className="ml-auto shrink-0 whitespace-nowrap text-xs text-muted">
                                  <span title={social.scraping_source ? `Source: ${social.scraping_source}` : undefined}>
                                    Updated {refreshedDate(social.fetched_at)}
                                  </span>
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                    <button type="button" className="btn-light justify-self-start" onClick={() => setMedia({ type: "work", influencer })}>
                      <BriefcaseBusiness size={16} /> View work
                    </button>
                  </article>
                ))}
              </div>
            )}
            <Pagination page={page} setPage={setPage} total={result.total} size={15} />
          </>
        )}
      </QueryState>

      {mode === "apify" && admin && (
        <Modal title={target ? `Import social account for ${target.name}` : "Import influencer from URL"} onClose={closeModal}>
          <ApifyImportForm
            target={target}
            onDone={async (result) => {
              if (result?.account) await applyAccountUpdates([result.account]);
              closeModal();
              await queryClient.invalidateQueries({ queryKey: ["/dashboard"] });
              await data.refetch();
              setNotice("Import complete.");
            }}
            onCancel={closeModal}
          />
        </Modal>
      )}
      {mode && mode !== "apify" && admin && (
        <Modal
          title={mode === "create" ? "Add influencer" : mode === "edit" ? `Edit ${target.name}` : mode === "account" ? `Social account for ${target.name}` : target ? `Fetch social account for ${target.name}` : "Import influencer from API"}
          onClose={closeModal}
          wide={mode === "create" || mode === "edit"}
        >
          <form key={`${mode}-${target?.id}-${account?.id}`} className="grid gap-4" onSubmit={submit}>
            <ErrorBox error={action.error} />
            {(mode === "create" || mode === "edit") && (
              <ProfileFields item={target || {}} onDeleteAccount={removeSocialAccount} busy={action.busy} />
            )}
            {mode === "account" && <AccountFields item={account || {}} />}
            {mode === "import" && (
              <>
                <Field label="Platform">
                  <select name="provider" defaultValue="youtube" required>
                    {platforms.map((item) => <option value={item} key={item}>{item}</option>)}
                  </select>
                </Field>
                <Field label="Username, handle or supported channel/Page ID">
                  <input name="identifier" required maxLength={500} />
                </Field>
                <p className="text-sm text-muted">YouTube supports public channel lookup via API key.</p>
              </>
            )}
            <div className="flex items-center justify-end gap-2 border-t pt-4">
              <button type="button" className="btn-light" onClick={closeModal}>Cancel</button>
              <button className="btn-primary" disabled={action.busy}>
                {mode === "import" ? "Fetch and save" : action.busy ? "Saving…" : "Save changes"}
              </button>
            </div>
          </form>
        </Modal>
      )}
      {media && (
        <Modal
          title={media.type === "image" ? `${media.influencer.name} profile image` : `${media.influencer.name} — Work`}
          onClose={() => setMedia(null)}
        >
          {media.type === "image" ? (
            <img className="mx-auto max-h-[70vh] max-w-full rounded-xl object-contain" src={resolveMediaUrl(media.src)} alt={`${media.influencer.name} profile`} />
          ) : (
            <WorkLinks influencer={media.influencer} />
          )}
        </Modal>
      )}
    </>
  );
}