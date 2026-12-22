import React from "react";
import { api } from "../../api/client.js";
import { useAction } from "../../hooks/useAction.js";
import { useData } from "../../hooks/useData.js";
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
    action = useAction();

  return (
    <>
      <PageTitle
        title="Social profiles"
        description="Add links to your public creator profiles."
      />
      <p className="mb-5 text-sm text-muted">
        Paste your profile links. You do not need to connect your accounts or
        share your passwords.
      </p>
      <ErrorBox error={action.error} />
      <QueryState q={q}>
        {(links) => (
          <form
            className="panel grid max-w-2xl gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              const values = Object.fromEntries(new FormData(event.currentTarget));
              action.run(() =>
                api("/social/links", {
                  method: "PUT",
                  body: values,
                }),
              );
            }}
          >
            {platforms.map(([provider, label, placeholder]) => (
              <Field key={provider} label={`${label} profile link`}>
                <input
                  type="url"
                  name={provider}
                  defaultValue={links[provider]}
                  maxLength={500}
                  placeholder={placeholder}
                />
              </Field>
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
