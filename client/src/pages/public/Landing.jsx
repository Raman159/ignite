import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Users,
  MessageCircle,
  Megaphone,
  ArrowRight,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { Logo } from "../../components/Logo.jsx";
export function Landing() {
  const { user } = useAuth();
  return (
    <div className="min-h-screen bg-canvas">
      <header className="mx-auto flex max-w-7xl items-center justify-between p-6">
        <Logo />
        <div className="flex gap-3">
          <Link className="btn-light" to="/login">
            Sign in
          </Link>
          <Link className="btn-primary" to={user ? "/app" : "/register"}>
            Get started <ArrowUpRight size={16} />
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-6 pb-16 pt-16 md:pt-24">
        <div className="grid items-center gap-12 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <p className="eyebrow text-accent">
              Built for Nepal's creative economy
            </p>
            <h1 className="mt-5 text-5xl leading-[1.04] sm:text-7xl">
              Make influence <span className="text-accent">matter.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-muted">
              Browse influencers, discover UGC creators and build meaningful
              brand collaborations and manage every conversation in one
              connected workspace.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/register?role=company" className="btn-primary">
                I'm a company <ArrowRight size={17} />
              </Link>
              <Link to="/register?role=ugc_creator" className="btn-light">
                I'm a UGC creator
              </Link>
            </div>
          </div>
          <div className="rounded-[2rem] border border-gray-200 bg-white p-8 shadow-sm">
            <p className="eyebrow">
              Your next collaboration starts here
            </p>
            {[
              [Users, "Discover", "Find creators who fit your brand."],
              [
                Megaphone,
                "Collaborate",
                "Create campaigns and manage applications.",
              ],
              [
                MessageCircle,
                "Connect",
                "Keep conversations moving in real time.",
              ],
            ].map(([Icon, t, d]) => (
              <div
                key={t}
                className="mt-5 flex gap-4 rounded-2xl border border-gray-200 bg-gray-50 p-5"
              >
                <Icon className="text-accent shrink-0" />
                <div>
                  <h2>{t}</h2>
                  <p className="mt-1 text-sm text-muted">{d}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
      <footer className="border-t px-6 py-8 text-center text-sm text-muted">
        Ignite · Ads Digital Pvt. Ltd. · Nepal
      </footer>
    </div>
  );
}