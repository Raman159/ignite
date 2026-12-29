import React from "react";

export function PrivacyTerms() {
  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="mx-auto max-w-3xl rounded-2xl bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold">Privacy Policy &amp; Terms of Use</h1>
        <p className="mt-2 text-sm text-muted">Last updated: 2026-12-29</p>

        <section className="mt-6 space-y-2">
          <h2 className="text-lg font-semibold">Privacy Policy</h2>
          <p className="text-sm text-gray-700">
            We collect information you provide when using Ignite, including account
            details, profile data, and content you submit. We use this information
            to operate, maintain, and improve our services.
          </p>
          <p className="text-sm text-gray-700">
            We do not sell your personal information. Data may be shared with
            service providers necessary to deliver the platform. You may request
            deletion of your data by contacting support.
          </p>
        </section>

        <section className="mt-6 space-y-2">
          <h2 className="text-lg font-semibold">Terms of Use</h2>
          <p className="text-sm text-gray-700">
            By using Ignite you agree to use the platform responsibly and not
            misuse or attempt to disrupt the service. Content you submit must not
            violate applicable laws or third-party rights.
          </p>
          <p className="text-sm text-gray-700">
            We may modify these terms at any time. Continued use of the platform
            constitutes acceptance of the updated terms.
          </p>
        </section>
      </div>
    </div>
  );
}