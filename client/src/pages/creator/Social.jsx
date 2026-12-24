import React, { useState } from "react";
import { api } from "../../api/client.js";
import { useAction } from "../../hooks/useAction.js";
import { useData } from "../../hooks/useData.js";
import { formatCount } from "../../utils/format.js";
import {
  ErrorBox,
  Field,
  PageTitle,
  QueryState,
} from "../../components/ui.jsx";

const platforms = [
  ["facebook", "Facebook", "https://www.facebook.com/your.profile"],
  ["instagram", "Instagram", "https://www.instagram.com/your.username"],
  ["tiktok", "TikTok", "https://www.tiktok.com/@your.username"],
  ["youtube", "YouTube", "https://www.youtube.com/@your.channel"],
];

export default function Social() {
  const q = useData("/social/links"),
    [notice, setNotice] = useState(""),
    action = useAction();

  return (
    <>
      <PageTitle
        title="Social profiles"
        description="Add links to your public creator profiles."
      />
      <p className="mb-5 text-sm text-muted">
        Paste your profile links. You do not need to connect your accounts or
        share your passwords. Saving your links automatically refreshes
        follower counts to show brands.
      </p>
      <ErrorBox error={action.error} />
      {notice && (
        <p
          className={`mb-4 text-sm ${notice.startsWith("Links saved, but") ? "text-amber-700" : "text-green-700"}`}
          role={notice.startsWith("Links saved, but") ? "alert" : "status"}
        >
          {notice}
        </p>
      )}
      <QueryState q={q}>
        {(links) => (
          <form
            className="panel grid max-w-2xl gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              const values = Object.fromEntries(new FormData(event.currentTarget));
              setNotice("");
              action.run(async () => {
                const result = await api("/social/links", {
                  method: "PUT",
                  body: values,
                });
                setNotice(
                  result.failures.length
                    ? `Links saved, but follower refresh failed: ${result.failures
                        .map(({ provider, message }) => `${provider}: ${message}`)
                        .join("; ")}`
                    : Object.values(values).some(Boolean)
                      ? "Links saved and follower counts refreshed."
                      : "Social links saved.",
                );
              });
            }}
          >
            {platforms.map(([provider, label, placeholder]) => (
              <div key={provider} className="grid gap-2">
                <Field label={`${label} profile link`}>
                  <input
                    type="url"
                    name={provider}
                    defaultValue={links[provider]}
                    maxLength={500}
                    placeholder={placeholder}
                  />
                </Field>
                <p className="text-sm text-muted">
                  Followers:{" "}
                  {links[`${provider}_followers`] == null
                    ? "Not fetched"
                    : formatCount(links[`${provider}_followers`])}
                </p>
              </div>
            ))}
            <button
              className="btn-primary justify-self-start"
              disabled={action.busy}
            >
              Save social links
            </button>
          </form>
        )}
      </QueryState>
    </>
  );
}
