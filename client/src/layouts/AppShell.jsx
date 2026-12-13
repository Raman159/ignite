import React, { useState, useEffect } from "react";
import {
  Routes,
  Route,
  NavLink,
  Navigate,
  useLocation,
} from "react-router-dom";
import {
  ArrowUpRight,
  LayoutDashboard,
  Users,
  MessageCircle,
  FileText,
  Megaphone,
  Bell,
  LifeBuoy,
  Settings,
  LogOut,
  Menu,
  Lightbulb,
  ShieldCheck,
} from "lucide-react";
import { post } from "../api/client.js";
import { isAdmin, eligible } from "../utils/format.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useAction } from "../hooks/useAction.js";
import { ErrorBox, Loading } from "../components/ui.jsx";
import { Logo } from "../components/Logo.jsx";
import { Dashboard } from "../pages/workspace/Dashboard.jsx";
import { Profile } from "../pages/workspace/Profile.jsx";
import { Creators } from "../pages/workspace/Creators.jsx";
import { Messages } from "../pages/workspace/Messages.jsx";
import { Campaigns } from "../pages/workspace/Campaigns.jsx";
import { Quotes } from "../pages/workspace/Quotes.jsx";
import { Notifications } from "../pages/workspace/Notifications.jsx";
import { Support } from "../pages/workspace/Support.jsx";
import { Ideas } from "../pages/workspace/Ideas.jsx";
import { AdminUsers } from "../pages/admin/AdminUsers.jsx";
import Social from "../pages/creator/Social.jsx";
import { Influencers } from "../pages/workspace/Influencers.jsx";
const navItems = [
  ["Overview", "", LayoutDashboard],
  ["Discover UGC creators", "creators", Users],
  ["Influencers", "influencers", Users],
  ["Campaigns", "campaigns", Megaphone],
  ["Messages", "messages", MessageCircle],
  ["Quote requests", "quotes", FileText],
  ["Notifications", "notifications", Bell],
  ["Ideas", "ideas", Lightbulb],
  ["Support", "support", LifeBuoy],
  ["Manage users", "users", ShieldCheck],
  ["Social connections", "social", ArrowUpRight],
  ["Profile", "profile", Settings],
];
export function AppShell() {
  const { user, loading, error, logout, live, refresh } = useAuth(),
    [mobile, setMobile] = useState(false),
    a = useAction(),
    [link, setLink] = useState("");
  const loc = useLocation();
  useEffect(() => setMobile(false), [loc.pathname]);
  if (loading) return <Loading />;
  if (!user)
    return error?.status === 401 ? (
      <Navigate to="/login" replace />
    ) : (
      <div className="p-8">
        <ErrorBox error={error} />
        <button className="btn mt-4" onClick={refresh}>
          Retry
        </button>
      </div>
    );
  const admin = isAdmin(user);
  const approved = eligible(user);
  const menus = navItems.filter(([_, p]) =>
    !approved
      ? p === "profile"
      : p === "social"
        ? user.role === "ugc_creator"
        : p === "users"
          ? admin
          : p === "influencers"
            ? admin || user.role === "company"
            : p === "ideas"
              ? user.role !== "company"
              : p === "messages" || p === "quotes"
                ? !admin
                : true,
  );
  return (
    <div className="min-h-screen lg:flex">
      <aside
        className={`${mobile ? "flex" : "hidden"} fixed inset-y-0 left-0 z-30 w-64 flex-col border-r bg-white p-5 lg:flex`}
      >
        <Logo />
        <p className="eyebrow mb-3 mt-10">
          {user.role.replaceAll("_", " ")} workspace
        </p>
        <nav className="grid gap-1">
          {menus.map(([label, p, Icon]) => (
            <NavLink
              key={p}
              end={!p}
              to={"/app" + (p ? "/" + p : "")}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${isActive ? "bg-orange-50 text-accent" : "text-muted hover:bg-gray-100"}`
              }
            >
              <Icon size={19} />
              {label}
            </NavLink>
          ))}
        </nav>
        <button
          onClick={() => a.run(logout)}
          className="mt-auto flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-muted"
        >
          <LogOut size={18} /> Sign out
        </button>
        <ErrorBox error={a.error} />
      </aside>
      {mobile && (
        <button
          aria-label="Close navigation"
          onClick={() => setMobile(false)}
          className="fixed inset-0 z-20 bg-black/20 lg:hidden"
        />
      )}
      <div className="min-w-0 flex-1 lg:ml-64">
        <header className="sticky top-0 z-10 flex h-[72px] items-center justify-between border-b bg-white px-5 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              aria-label="Menu"
              onClick={() => setMobile(!mobile)}
              className="lg:hidden"
            >
              <Menu />
            </button>
            <span className="text-sm text-muted">Ignite workspace</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-2 text-xs text-muted">
              <span
                className={`h-2 w-2 rounded-full ${live ? "bg-green-500" : "bg-gray-400"}`}
              />
              {live ? "Live" : "Offline"}
            </span>
            <span className="grid h-9 w-9 place-items-center rounded-full bg-orange-100 font-bold text-accent">
              {user.name[0].toUpperCase()}
            </span>
          </div>
        </header>
        <main className="mx-auto max-w-7xl p-5 lg:p-8">
          {!approved && (
            <div className="panel mb-5 border-orange-200">
              <h2>
                {!user.email_verified_at
                  ? "Verify your email"
                  : "Account approval pending"}
              </h2>
              <p className="my-2 text-sm text-muted">
                {!user.email_verified_at
                  ? "Please verify your email before continuing."
                  : "An administrator must approve your account before you can use collaboration features."}
              </p>
              {!user.email_verified_at && (
                <button
                  className="btn-primary"
                  onClick={() =>
                    a.run(async () => {
                      const r = await post("/auth/resend");
                      setLink(r.devLink || "");
                    })
                  }
                >
                  Resend verification
                </button>
              )}
              {link && (
                <a href={link} className="ml-3 link">
                  Open development verification link
                </a>
              )}
              <ErrorBox error={a.error} />
            </div>
          )}
          <Routes>
            <Route index element={approved ? <Dashboard /> : <Profile />} />
            <Route path="profile" element={<Profile />} />
            {approved && (
              <>
                <Route
                  path="influencers"
                  element={
                    admin || user.role === "company" ? (
                      <Influencers />
                    ) : (
                      <Navigate to="/app" />
                    )
                  }
                />
                <Route path="creators" element={<Creators />} />
                <Route
                  path="social"
                  element={
                    user.role === "ugc_creator" ? (
                      <Social />
                    ) : (
                      <Navigate to="/app" />
                    )
                  }
                />
                <Route path="campaigns" element={<Campaigns />} />
                <Route
                  path="messages"
                  element={!admin ? <Messages /> : <Navigate to="/app" />}
                />
                <Route
                  path="quotes"
                  element={!admin ? <Quotes /> : <Navigate to="/app" />}
                />
                <Route path="notifications" element={<Notifications />} />
                <Route
                  path="ideas"
                  element={
                    user.role !== "company" ? <Ideas /> : <Navigate to="/app" />
                  }
                />
                <Route path="support" element={<Support />} />
                <Route
                  path="users"
                  element={admin ? <AdminUsers /> : <Navigate to="/app" />}
                />
              </>
            )}
            <Route path="*" element={<Navigate to="/app" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}
