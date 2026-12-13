import React from "react";
import { post, patch } from "../../api/client.js";
import { isAdmin, date } from "../../utils/format.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useData } from "../../hooks/useData.js";
import { useAction } from "../../hooks/useAction.js";
import {
  ErrorBox,
  Empty,
  QueryState,
  Field,
  PageTitle,
} from "../../components/ui.jsx";
export function Support() {
  const { user } = useAuth(),
    q = useData("/support"),
    a = useAction();
  return (
    <>
      <PageTitle
        title="Support"
        description="Get help with your Ignite account."
      />
      <ErrorBox error={a.error} />
      {!isAdmin(user) && (
        <form
          className="panel mb-5 grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget,
              b = Object.fromEntries(new FormData(form));
            a.run(async () => {
              await post("/support", b);
              form.reset();
            });
          }}
        >
          <h2>Open a ticket</h2>
          <Field label="Subject">
            <input required name="subject" />
          </Field>
          <Field label="Message">
            <textarea required name="message" rows={3} />
          </Field>
          <button className="btn-primary justify-self-start" disabled={a.busy}>
            Submit ticket
          </button>
        </form>
      )}
      <QueryState q={q}>
        {(items) =>
          items.length ? (
            <div className="grid gap-3">
              {items.map((t) => (
                <div key={t.id} className="panel">
                  <div className="flex justify-between">
                    <h2>{t.subject}</h2>
                    <span className="pill">{t.status}</span>
                  </div>
                  <p className="my-3 whitespace-pre-wrap text-sm">
                    {t.message}
                  </p>
                  <p className="text-xs text-muted">
                    {t.name} · {date(t.created_at)}
                  </p>
                  {isAdmin(user) && (
                    <button
                      className="btn-light mt-3"
                      disabled={a.busy}
                      onClick={() =>
                        a.run(() =>
                          patch(`/support/${t.id}`, {
                            status: t.status === "open" ? "closed" : "open",
                          }),
                        )
                      }
                    >
                      {t.status === "open" ? "Close ticket" : "Reopen ticket"}
                    </button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <Empty>No support tickets.</Empty>
          )
        }
      </QueryState>
    </>
  );
}
