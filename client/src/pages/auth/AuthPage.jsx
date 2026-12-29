import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { post } from "../../api/client.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAction } from "../../hooks/useAction.js";
import { ErrorBox, Field } from "../../components/ui.jsx";
import { Logo } from "../../components/Logo.jsx";

const AUTH_STYLES = String.raw`
@font-face{font-family:"Bagel Fat One";src:url(/assets/fonts/bagel-fat-one-latin-400-normal.woff2) format("woff2");font-display:swap}
@font-face{font-family:"Instrument Sans";src:url(/assets/fonts/instrument-sans-latin-wght-normal.woff2) format("woff2");font-weight:400 700;font-display:swap}
.auth-theme{
  --cream:#F3EFE4;--paper:#FFFCF3;--blue:#1F3FD0;--navy:#141868;--pink:#FF5A96;--yellow:#FFD83B;
  min-height:100vh;background:var(--cream);color:var(--navy);font-family:"Instrument Sans",system-ui,sans-serif;
}
.auth-theme *{box-sizing:border-box}
.auth-showcase{position:relative;overflow:hidden;background:var(--cream);border-right:2px solid var(--blue);padding:clamp(28px,4vw,56px)}
.auth-brand a{color:var(--blue)!important;font-family:"Instrument Sans",system-ui,sans-serif}
.auth-brand a>span:first-child{background:var(--yellow)!important;color:var(--blue)!important;border:2px solid var(--blue);border-radius:50%!important;box-shadow:3px 3px 0 var(--pink)}
.auth-brand a>span:last-child{color:var(--pink)!important}
.auth-copy{max-width:580px;margin:auto 0}
.auth-eyebrow{color:var(--blue);font-size:14px;font-weight:700;letter-spacing:.16em;text-transform:uppercase}
.auth-headline{margin:18px 0 22px;color:var(--blue)!important;font-family:"Bagel Fat One",system-ui,sans-serif!important;font-size:clamp(54px,5.8vw,86px)!important;line-height:.96!important;font-weight:400!important;letter-spacing:-.01em;text-shadow:.055em .045em 0 var(--pink)}
.auth-headline span{display:block;color:var(--blue);position:relative;width:max-content}
.auth-headline span::after{content:"";position:absolute;left:-2%;right:-2%;bottom:-.08em;height:.12em;background:var(--yellow);border-radius:999px;transform:rotate(-2deg)}
.auth-lede{max-width:470px;font-size:18px;line-height:1.55;color:#3d4078}
.auth-doodle{position:absolute;width:90px;height:90px;right:7%;top:18%;color:var(--blue);opacity:.95}
.auth-doodle::after{inset:18px;background:var(--pink)}
.auth-form-side{display:grid;place-items:center;background:var(--paper);padding:clamp(28px,5vw,72px)}
.auth-card{width:min(100%,470px)}
.auth-card h1{color:var(--blue)!important;font-family:"Bagel Fat One",system-ui,sans-serif!important;font-size:52px!important;line-height:1!important;font-weight:400!important}
.auth-card>p{color:#55598a!important}
.auth-card form{gap:18px}
.auth-card .field{gap:7px;color:var(--navy);font-weight:700}
.auth-card input,.auth-card select{height:48px;border:2px solid var(--blue)!important;border-radius:12px!important;background:var(--paper)!important;color:var(--navy)!important;box-shadow:3px 3px 0 #d9d2bc;font-family:"Instrument Sans",system-ui,sans-serif}
.auth-card input:focus,.auth-card select:focus{border-color:var(--pink)!important;box-shadow:3px 3px 0 var(--yellow);outline:none}
.auth-card .btn-primary{height:52px;border:2px solid var(--blue);border-radius:0;background:var(--blue)!important;color:var(--paper)!important;font-size:16px;box-shadow:5px 6px 0 var(--pink)}
.auth-card .btn-primary:hover:not(:disabled){background:var(--navy)!important}
.auth-card .btn-primary:active:not(:disabled){transform:translate(5px,6px)!important;box-shadow:none}
.auth-card .btn-light{border:2px solid var(--blue);border-radius:0;background:var(--yellow)!important;color:var(--navy)!important;box-shadow:5px 6px 0 var(--blue)}
.auth-card .link{color:var(--blue)!important;text-decoration:underline;text-decoration-color:var(--pink);text-decoration-thickness:3px;text-underline-offset:5px}
@media(max-width:1023px){
  .auth-theme{grid-template-columns:1fr}
  .auth-showcase{min-height:310px;border-right:0;border-bottom:2px solid var(--blue);padding:28px}
  .auth-copy{margin-top:54px}
  .auth-headline{font-size:48px!important}
  .auth-doodle{width:64px;height:64px;right:8%;top:100px}
  .auth-form-side{min-height:calc(100vh - 310px)}
}
@media(max-width:640px){
  .auth-showcase{min-height:250px}
  .auth-copy{margin-top:44px}
  .auth-headline{font-size:40px!important}
  .auth-lede{display:none}
  .auth-doodle{display:none}
  .auth-form-side{align-items:start;padding:38px 20px}
  .auth-card h1{font-size:44px!important}
}
`;
export function AuthPage({ mode }) {
  const nav = useNavigate(),
    [params] = useSearchParams(),
    a = useAction(),
    { refresh } = useAuth();
  const [message, setMessage] = useState("");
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
      const response = await post(
        register ? "/auth/register" : "/auth/login",
        f,
      );
      await refresh();
      if (register && response.mailError) {
        setMessage(
          "Your account was created, but the verification email could not be sent. You can try again from your workspace.",
        );
        return;
      }
      nav("/app");
    });
  }
  return (
    <>
      <style>{AUTH_STYLES}</style>
      <div className="auth-theme grid min-h-screen lg:grid-cols-2">
      <aside className="auth-showcase flex flex-col">
        <div className="auth-brand">
          <Logo />
        </div>
        <div className="auth-copy py-10">
          <p className="auth-eyebrow">Ignite by Ads Digital</p>
          <h2 className="auth-headline">
            Good connections.
            <span>Great work.</span>
          </h2>
          <p className="auth-lede">
            The workspace for companies and UGC creators to collaborate with
            confidence.
          </p>
        </div>
        <div className="auth-doodle" aria-hidden="true" />
      </aside>
      <main className="auth-form-side">
        <div className="auth-card">
          <h1>{title}</h1>
          <p className="mb-7 mt-3 text-sm">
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
                <Field label="Gender">
                  <select name="gender" defaultValue="other" required>
                    <option value="m">Male</option>
                    <option value="f">Female</option>
                    <option value="other">Other</option>
                  </select>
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
              disabled={a.busy || Boolean(message)}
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
          </form>
          {((verify && message) || (register && message)) && (
            <Link to="/app" className="btn-light mt-3 block text-center">
              Continue to workspace
            </Link>
          )}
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
      </main>
      </div>
    </>
  );
}