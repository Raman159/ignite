import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { post } from "../../api/client.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAction } from "../../hooks/useAction.js";
import { ErrorBox, Field } from "../../components/ui.jsx";
import { Logo } from "../../components/Logo.jsx";
export function AuthPage({ mode }) {
  const nav = useNavigate(),
    [params] = useSearchParams(),
    a = useAction(),
    { refresh } = useAuth();
  const [message, setMessage] = useState(""),
    [link, setLink] = useState("");
  const register = mode === "register",
    reset = mode === "reset-password",
    verify = mode === "verify-email",
    forgot = mode === "forgot-password";
  const title = register
    ? "Create your account"
    : reset
      ? "Set a new password"
      : verify
        ? "Verify your email"
        : forgot
          ? "Reset your password"
          : "Welcome back";
  async function submit(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    await a.run(async () => {
      if (verify) {
        await post("/auth/verify", {
          token: params.get("token"),
        });
        await refresh();
        setMessage("Email verified. You can now continue.");
        return;
      }
      if (reset) {
        await post("/auth/reset", {
          token: params.get("token"),
          password: f.password,
        });
        setMessage("Password changed. Sign in with your new password.");
        return;
      }
      if (forgot) {
        await post("/auth/forgot", f);
        setMessage("If the email exists, reset instructions have been sent.");
        return;
      }
      const r = await post(register ? "/auth/register" : "/auth/login", f);
      await refresh();
      if (r.devLink) {
        setLink(r.devLink);
        setMessage(
          "Development mode: use the link below to verify your email.",
        );
      } else nav("/app");
    });
  }
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col bg-ink p-8 text-white lg:p-14">
        <Logo />
        <div className="my-auto py-10">
          <p className="eyebrow text-white/50">Ignite by Ads Digital</p>
          <h1 className="mt-4 text-5xl leading-tight lg:text-6xl">
            Good connections.
            <br />
            <span className="text-accent">Great work.</span>
          </h1>
          <p className="mt-5 max-w-md text-white/60">
            The workspace for companies and UGC creators to collaborate with
            confidence.
          </p>
        </div>
      </div>
      <div className="grid place-items-center p-6">
        <div className="w-full max-w-md">
          <h1>{title}</h1>
          <p className="mb-7 mt-2 text-sm text-muted">
            {register
              ? "Choose the account that fits you."
              : "Continue to your Ignite workspace."}
          </p>
          <form onSubmit={submit} className="grid gap-4">
            <ErrorBox error={a.error} />
            {message && (
              <p className="rounded-xl bg-green-50 p-3 text-sm text-green-800">
                {message}
              </p>
            )}
            {link && (
              <a className="link" href={link}>
                Verify email (development only)
              </a>
            )}
            {register && (
              <>
                <Field label="Account type">
                  <select
                    name="role"
                    defaultValue={
                      params.get("role") === "ugc_creator"
                        ? "ugc_creator"
                        : "company"
                    }
                  >
                    <option value="company">Company</option>
                    <option value="ugc_creator">UGC Creator</option>
                  </select>
                </Field>
                <Field label="Name or company">
                  <input name="name" required maxLength={160} />
                </Field>
              </>
            )}
            {!verify && !reset && (
              <Field label="Email address">
                <input
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                />
              </Field>
            )}
            {!verify && !forgot && (
              <Field label="Password">
                <input
                  name="password"
                  type="password"
                  required
                  minLength={register || reset ? 8 : undefined}
                  autoComplete={
                    register || reset ? "new-password" : "current-password"
                  }
                />
              </Field>
            )}
            <button
              disabled={a.busy || Boolean(message && !link)}
              className="btn-primary"
            >
              {verify
                ? "Verify email"
                : forgot
                  ? "Send reset link"
                  : reset
                    ? "Save password"
                    : register
                      ? "Create account"
                      : "Sign in"}
            </button>
            {link && (
              <Link to="/app" className="btn-light">
                Continue to workspace
              </Link>
            )}
          </form>
          <div className="mt-5 flex flex-wrap gap-4 text-sm">
            <Link className="link" to="/login">
              Sign in
            </Link>
            <Link className="link" to="/register">
              Create account
            </Link>
            <Link className="link" to="/forgot-password">
              Forgot password?
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
