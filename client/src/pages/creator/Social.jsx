import React, { useState } from "react";
import YouTubeLookup from "./YouTubeLookup.jsx";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { api, post } from "../../api/client.js";
const names = {
  facebook: "Facebook",
  instagram: "Instagram",
  tiktok: "TikTok",
  youtube: "YouTube",
};
export const socialCount = (p, m) =>
  p === "youtube"
    ? m?.subscriber_count
    : p === "tiktok"
      ? m?.follower_count
      : m?.followers_count;
export const formatCount = (v) =>
  v == null
    ? "Unavailable"
    : /^\d+$/.test(String(v))
      ? BigInt(v).toLocaleString("en-NP")
      : "Unavailable";
const stamp = (s) =>
  s
    ? new Date(s.replace(" ", "T") + "Z").toLocaleString("en-NP", {
        timeZone: "Asia/Kathmandu",
      })
    : "Never";
function History({ provider }) {
  const q = useQuery({
    queryKey: ["social-history", provider],
    queryFn: () => api(`/social/${provider}/history`),
  });
  return (
    <div className="mt-3 border-t pt-3">
      <h3 className="text-sm font-medium">Recent audience snapshots</h3>
      {q.isPending ? (
        <p>Loading…</p>
      ) : q.error ? (
        <p className="text-red-700">{q.error.message}</p>
      ) : (
        <div className="mt-2 max-h-52 overflow-auto text-sm">
          {q.data.slice(0, 15).map((x, i) => (
            <div key={i} className="flex justify-between border-b py-2">
              <span>{stamp(x.captured_at)}</span>
              <strong>{formatCount(socialCount(provider, x.metrics))}</strong>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
function AccountCard({ item, run, busy }) {
  const { provider: p, configured, account: a } = item,
    m = a?.metrics;
  const [history, setHistory] = useState(false);
  const name =
    m?.page_name || m?.channel_title || m?.display_name || m?.username;
  const profileImage =
    m?.thumbnail_url ||
    m?.profile_picture ||
    m?.profile_picture_url ||
    m?.avatar_url ||
    null;
  const more =
    p === "facebook"
      ? [["Page likes", m?.fan_count]]
      : p === "instagram"
        ? [["Posts", m?.media_count]]
        : p === "tiktok"
          ? [
              ["Following", m?.following_count],
              ["Videos", m?.video_count],
            ]
          : [
              ["Views", m?.view_count],
              ["Videos", m?.video_count],
            ];
  return (
    <article className="panel flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2>{names[p]}</h2>
        <span
          className={`rounded-full px-2 py-1 text-xs ${a?.status === "connected" ? "bg-green-50 text-green-700" : a ? "bg-orange-50 text-orange-700" : "bg-gray-100 text-muted"}`}
        >
          {a?.status === "reconnect"
            ? "Reconnect required"
            : a?.status === "error"
              ? "Sync failed"
              : a
                ? "Connected"
                : configured
                  ? "Not connected"
                  : "Not configured"}
        </span>
      </div>
      {a ? (
        <>
          <div className="flex items-center gap-3">
            {profileImage ? (
              <img
                src={profileImage}
                alt={name || names[p]}
                className="h-12 w-12 rounded-full object-cover"
              />
            ) : (
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gray-100 text-sm font-semibold text-muted"
                aria-hidden="true"
              >
                {name?.trim()?.[0]?.toUpperCase() || names[p][0]}
              </div>
            )}
            <p className="text-sm font-medium">{name || "Connected account"}</p>
          </div>
          <div className="rounded-xl bg-gray-50 p-3">
            <p className="text-xs text-muted">
              {p === "youtube" ? "Subscribers" : "Followers"}
            </p>
            <p className="mt-1 text-2xl font-bold">
              {formatCount(socialCount(p, m))}
            </p>
            <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted">
              {more.map(([k, v]) => (
                <span key={k}>
                  {k}: {formatCount(v)}
                </span>
              ))}
            </div>
          </div>
          <p className="text-xs text-muted">
            Last successful sync: {stamp(a.synced_at)} · Nepal time
          </p>
        </>
      ) : (
        <p className="text-sm text-muted">
          {configured
            ? "Authorize your account to share available audience metrics."
            : "Add the provider credentials and encryption key in server/.env."}
        </p>
      )}
      <div className="mt-auto flex flex-wrap gap-2">
        <button
          disabled={!configured || busy}
          className="btn-primary"
          onClick={() => run(p, "connect")}
        >
          {a ? "Reconnect" : "Connect"}
        </button>
        {a && (
          <>
            <button
              className="btn-light"
              disabled={!configured || busy || a.status === "reconnect"}
              onClick={() => run(p, "refresh")}
            >
              Refresh
            </button>
            <button
              className="btn-light"
              disabled={busy}
              onClick={() => {
                if (
                  window.confirm(
                    "Disconnect this account and delete its stored metrics history?",
                  )
                )
                  run(p, "disconnect");
              }}
            >
              Disconnect
            </button>
            <button className="btn-light" onClick={() => setHistory(!history)}>
              {history ? "Hide history" : "History"}
            </button>
          </>
        )}
      </div>
      {configured && ["facebook", "instagram"].includes(p) && (
        <button
          className="self-start text-left text-xs text-accent underline"
          disabled={busy}
          onClick={() =>
            run(p, "connect", {
              business: true,
            })
          }
        >
          Retry with Meta business access
        </button>
      )}
      {history && a && <History provider={p} />}
    </article>
  );
}
export default function Social() {
  const qc = useQueryClient(),
    q = useQuery({
      queryKey: ["social"],
      queryFn: () => api("/social"),
    }),
    [params, setParams] = useSearchParams(),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  async function run(p, action, body = {}) {
    setBusy(true);
    setError("");
    setNotice("");
    setParams(
      {},
      {
        replace: true,
      },
    );
    try {
      const r = await post(`/social/${p}/${action}`, body);
      if (action === "connect") {
        window.location.assign(r.url);
        return;
      }
      setNotice(
        action === "disconnect"
          ? r.revoked
            ? "Disconnected and provider grant revoked."
            : "Disconnected locally. You can also remove the app authorization in provider settings."
          : "Metrics updated.",
      );
    } catch (e) {
      setError(e.message);
    } finally {
      await qc.invalidateQueries();
      setBusy(false);
    }
  }
  return (
    <>
      <div className="mb-7">
        <p className="eyebrow mb-2">Creator workspace</p>
        <h1>Social connections</h1>
        <p className="mt-2 text-sm text-muted">
          Connect your accounts and keep your creator profile up to date using
          official platform APIs.
        </p>
      </div>
      {params.get("result") && (
        <div className="panel mb-4 text-sm" role="status">
          {params.get("result") === "connected"
            ? `${names[params.get("provider")] || "Account"} connected successfully.`
            : params.get("message") || "Connection unsuccessful."}{" "}
          <button
            className="ml-3 text-accent underline"
            onClick={() =>
              setParams(
                {},
                {
                  replace: true,
                },
              )
            }
          >
            Dismiss
          </button>
        </div>
      )}
      {error && (
        <div
          className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700"
          role="alert"
        >
          {error}
        </div>
      )}
      {notice && (
        <div
          className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-700"
          role="status"
        >
          {notice}
        </div>
      )}
      {q.isPending ? (
        <p>Loading accounts…</p>
      ) : q.error ? (
        <p role="alert" className="text-red-700">
          {q.error.message}
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {q.data.providers.map((item) => (
            <AccountCard
              key={item.provider}
              item={item}
              run={run}
              busy={busy}
            />
          ))}
        </div>
      )}
      <p className="mt-5 text-xs text-muted">
        Facebook requires an authorized Page. Instagram requires a professional
        account linked to a Facebook Page. Available metrics depend on approved
        permissions; follower counts update after successful provider
        synchronization, not continuously.
      </p>
      <YouTubeLookup />
    </>
  );
}
