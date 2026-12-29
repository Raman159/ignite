import React from "react";
import { Link } from "react-router-dom";
import { Users, Megaphone } from "lucide-react";
import { isAdmin } from "../../utils/format.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useData } from "../../hooks/useData.js";
import { QueryState, PageTitle } from "../../components/ui.jsx";
export function Dashboard() {
  const { user } = useAuth(),
    q = useData("/dashboard");
  return (
    <>
      <PageTitle
        eyebrow="Overview"
        title={`Hello, ${user.name.split(" ")[0]}.`}
        description="Here's what's happening across your Ignite workspace."
      />
      <QueryState q={q}>
        {(data) => (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Object.entries(data).map(([k, v]) => (
              <div key={k} className="panel">
                <p className="text-sm capitalize text-muted">
                  {k.replaceAll("_", " ")}
                </p>
                <p className="mt-3 text-4xl font-bold tabular-nums">{v}</p>
                <div className="mt-4 h-1 w-12 rounded-full bg-accent" />
              </div>
            ))}
          </div>
        )}
      </QueryState>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {(isAdmin(user) || user.role === "company") && (
          <Link to="/app/influencers" className="panel hover:border-accent">
            <Users className="mb-4 text-accent" />
            <h2>Influencer directory</h2>
            <p className="mt-2 text-sm text-muted">
              Browse or manage curated influencer records.
            </p>
          </Link>
        )}
        <Link to="/app/creators" className="panel hover:border-accent">
          <Users className="mb-4 text-accent" />
          <h2>Discover UGC creators</h2>
          <p className="mt-2 text-sm text-muted">
            Find the right people for your next project.
          </p>
        </Link>
        <Link to="/app/campaigns" className="panel hover:border-accent">
          <Megaphone className="mb-4 text-accent" />
          <h2>Explore campaigns</h2>
          <p className="mt-2 text-sm text-muted">
            Manage opportunities and collaborations.
          </p>
        </Link>
      </div>
      <div className="mt-4 text-xs text-muted">
        <Link to="/privacy-terms" className="underline">Privacy Policy &amp; Terms of Use</Link>
      </div>
    </>
  );
}
