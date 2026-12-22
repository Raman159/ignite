import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import { post } from "../../api/client.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useData } from "../../hooks/useData.js";
import { useAction } from "../../hooks/useAction.js";
import {
  ErrorBox,
  Empty,
  QueryState,
  PageTitle,
  Pagination,
} from "../../components/ui.jsx";
import { formatCount } from "../../utils/format.js";
export function Creators() {
  const { user } = useAuth(),
    nav = useNavigate(),
    a = useAction(),
    [search, setSearch] = useState(""),
    [industry, setIndustry] = useState(""),
    [platform, setPlatform] = useState(""),
    [sort, setSort] = useState("name"),
    [page, setPage] = useState(1),
    [quote, setQuote] = useState(null);
  const q = useData(
      `/creators?q=${encodeURIComponent(search)}&industry=${industry}&platform=${platform}&sort=${sort}&page=${page}`,
    ),
    industries = useData("/industries");
  return (
    <>
      <PageTitle
        title="Discover UGC creators"
        description="Connect with verified UGC creators across Nepal."
      />
      <div className="panel mb-5 flex flex-wrap gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 text-muted" size={18} />
          <input
            className="pl-10"
            placeholder="Search name, location or bio"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <select
          className="w-full sm:w-48"
          value={industry}
          onChange={(e) => {
            setIndustry(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All industries</option>
          {industries.data?.map((i) => (
            <option key={i.id} value={i.id}>
              {i.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Platform"
          className="w-full sm:w-40"
          value={platform}
          onChange={(e) => {
            setPlatform(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All platforms</option>
          {["facebook", "instagram", "tiktok", "youtube"].map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <select
          aria-label="Sort"
          className="w-full sm:w-40"
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            setPage(1);
          }}
        >
          <option value="name">Name</option>
          <option value="followers">Audience size</option>
        </select>
      </div>
      <ErrorBox error={a.error} />
      {quote && (
        <form
          className="panel mb-4 grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const message = new FormData(e.currentTarget).get("message");
            a.run(async () => {
              await post("/quotes", {
                creatorId: String(quote.id),
                message,
              });
              setQuote(null);
              nav("/app/quotes");
            });
          }}
        >
          <h2>Request a quote from {quote.name}</h2>
          <textarea
            name="message"
            placeholder="Describe your project"
            required
          />
          <div className="flex gap-2">
            <button className="btn-primary" disabled={a.busy}>
              Send request
            </button>
            <button
              type="button"
              className="btn-light"
              onClick={() => setQuote(null)}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
      <QueryState q={q}>
        {(d) => (
          <>
            {!d.items.length ? (
              <Empty>No matching verified UGC creators.</Empty>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {d.items.map((c) => (
                  <div key={c.id} className="panel flex flex-col">
                    <div className="mb-4 flex items-center gap-3">
                      <div className="grid h-12 w-12 place-items-center rounded-2xl bg-orange-100 text-xl font-bold text-accent">
                        {c.name[0]}
                      </div>
                      <div>
                        <h2>{c.name}</h2>
                        <span className="text-xs text-green-700">
                          Verified creator
                        </span>
                      </div>
                    </div>
                    <p className="text-sm text-muted">
                      {[c.district, c.province].filter(Boolean).join(", ") ||
                        "Nepal"}
                    </p>
                    <p className="my-3 text-sm">
                      {c.bio || "No bio provided."}
                    </p>
                    <p className="mb-4 text-xs text-muted">
                      {c.industries || "No industries selected"}
                    </p>
                    {!!c.social?.length && (
                      <div className="mb-4 flex flex-wrap gap-2">
                        {c.social.map((a) => (
                          <span
                            className="rounded-lg bg-gray-100 px-2 py-1 text-xs capitalize"
                            key={a.provider}
                          >
                            {a.provider}: {formatCount(a.followers)}
                          </span>
                        ))}
                      </div>
                    )}
                    {!!c.social_links?.length && (
                      <div className="mb-4 flex flex-wrap gap-2">
                        {c.social_links.map((link) => (
                          <a
                            className="rounded-lg bg-orange-50 px-2 py-1 text-xs capitalize text-accent underline"
                            href={link.url}
                            key={link.provider}
                            rel="noreferrer"
                            target="_blank"
                          >
                            {link.provider}
                          </a>
                        ))}
                      </div>
                    )}
                    {user.role === "company" && (
                      <div className="mt-auto flex gap-2">
                        <button
                          className="btn-light flex-1"
                          disabled={a.busy}
                          onClick={() =>
                            a.run(async () => {
                              const r = await post("/conversations", {
                                creatorId: String(c.id),
                              });
                              nav("/app/messages?conversation=" + r.id);
                            })
                          }
                        >
                          Message
                        </button>
                        <button
                          className="btn-primary flex-1"
                          onClick={() => setQuote(c)}
                        >
                          Get quote
                        </button>
                      </div>
                    )}
                  </div>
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
