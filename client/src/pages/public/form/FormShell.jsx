import React from "react";
import { FORM_SECTIONS } from "../../../data/onboarding-form.js";

export function FormShell({ step, children, title, subtitle }) {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white px-5 py-4">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <img src="/logo.png" alt="" className="h-8 w-8 object-contain" />
          <span className="text-xl font-black tracking-tight">
            ignite<span className="text-accent">.</span>
          </span>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
        </div>
        {/* Progress bar */}
        <div className="mb-8">
          <div className="mb-2 flex justify-between text-xs text-muted">
            <span>Step {step} of {FORM_SECTIONS.length}</span>
            <span>{FORM_SECTIONS[step - 1]?.label}</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200">
            <div
              className="h-full rounded-full bg-accent transition-all"
              style={{ width: `${(step / FORM_SECTIONS.length) * 100}%` }}
            />
          </div>
          <div className="mt-3 flex gap-1 overflow-x-auto">
            {FORM_SECTIONS.map((s) => (
              <span
                key={s.id}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
                  s.step === step
                    ? "bg-accent text-white"
                    : s.step < step
                    ? "bg-green-100 text-green-700"
                    : "bg-gray-100 text-muted"
                }`}
              >
                {s.step < step ? "✓ " : ""}{s.label}
              </span>
            ))}
          </div>
        </div>
        {children}
      </main>
      <footer className="mx-auto max-w-3xl px-4 pb-6 text-xs text-muted">
        <a href="/privacy-terms" className="underline">Privacy Policy &amp; Terms of Use</a>
      </footer>
    </div>
  );
}
