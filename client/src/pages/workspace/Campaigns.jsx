import React, { useState } from "react";
import { post, patch } from "../../api/client.js";
import { money } from "../../utils/format.js";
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
function CampaignApplications({ campaign }) {
  const { user } = useAuth(),
    q = useData(`/campaigns/${campaign.id}/applications`),
    a = useAction();
  return (
    <div className="mt-4 border-t pt-4">
      <h2 className="mb-3">
        {user.role === "ugc_creator" ? "Your application" : "Applications"}
      </h2>
      <ErrorBox error={a.error} />
      <QueryState q={q}>
        {(items) => (
          <>
            {items.map((x) => (
              <div
                key={x.id}
                className="mb-2 rounded-xl bg-gray-50 p-3 text-sm"
              >
                <p className="font-semibold">
                  {x.creator_name || "Your pitch"} · {x.status}
                </p>
                <p className="my-2 whitespace-pre-wrap">{x.pitch}</p>
                {user.role === "company" && x.status === "pending" && (
                  <div className="flex gap-2">
                    {["accepted", "declined"].map((s) => (
                      <button
                        key={s}
                        className="btn-light capitalize"
                        disabled={a.busy}
                        onClick={() =>
                          a.run(() =>
                            patch(`/applications/${x.id}`, {
                              status: s,
                            }),
                          )
                        }
                      >
                        {s === "accepted" ? "Accept" : "Decline"}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {!items.length &&
            user.role === "ugc_creator" &&
            campaign.status === "published" ? (
              <form
                className="grid gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  const pitch = new FormData(e.currentTarget).get("pitch");
                  a.run(() =>
                    post(`/campaigns/${campaign.id}/apply`, {
                      pitch,
                    }),
                  );
                }}
              >
                <textarea
                  required
                  name="pitch"
                  placeholder="Why are you a great fit?"
                />
                <button className="btn-primary" disabled={a.busy}>
                  Submit application
                </button>
              </form>
            ) : (
              !items.length && (
                <p className="text-sm text-muted">No applications yet.</p>
              )
            )}
          </>
        )}
      </QueryState>
    </div>
  );
}
export function Campaigns() {
  const { user } = useAuth(),
    q = useData("/campaigns"),
    a = useAction(),
    [show, setShow] = useState(false),
    [selected, setSelected] = useState(null);
  const transitions = {
    draft: ["published", "cancelled"],
    published: ["in_progress", "cancelled"],
    in_progress: ["completed", "cancelled"],
  };
  return (
    <>
      <PageTitle
        title="Campaigns"
        description="Manage brand collaborations and creator opportunities."
        action={
          user.role === "company" && (
            <button className="btn-primary" onClick={() => setShow(!show)}>
              {show ? "Close form" : "New campaign"}
            </button>
          )
        }
      />
      <ErrorBox error={a.error} />
      {show && (
        <form
          className="panel mb-5 grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const f = Object.fromEntries(new FormData(e.currentTarget));
            a.run(async () => {
              await post("/campaigns", f);
              setShow(false);
            });
          }}
        >
          <h2>Create campaign</h2>
          <Field label="Title">
            <input name="title" required />
          </Field>
          <Field label="Description">
            <textarea name="description" required rows={4} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Budget (NPR)">
              <input type="number" name="budget" min="0" step="0.01" required />
            </Field>
            <Field label="Application deadline">
              <input type="date" name="deadline" required />
            </Field>
          </div>
          <button className="btn-primary justify-self-start" disabled={a.busy}>
            Save draft
          </button>
        </form>
      )}
      <QueryState q={q}>
        {(items) =>
          items.length ? (
            <div className="grid gap-4 lg:grid-cols-2">
              {items.map((c) => (
                <article className="panel" key={c.id}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="eyebrow">{c.brand_name}</p>
                      <h2 className="mt-2">{c.title}</h2>
                    </div>
                    <span className="pill">{c.status.replace("_", " ")}</span>
                  </div>
                  <p className="my-4 whitespace-pre-wrap text-sm text-muted">
                    {c.description}
                  </p>
                  <div className="mb-4 flex justify-between text-sm">
                    <span className="font-semibold">{money(c.budget)}</span>
                    <span className="text-muted">Deadline: {c.deadline}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {user.role === "company" &&
                      transitions[c.status]?.map((s) => (
                        <button
                          className="btn-light capitalize"
                          key={s}
                          disabled={a.busy}
                          onClick={() =>
                            a.run(() =>
                              patch(`/campaigns/${c.id}`, {
                                status: s,
                              }),
                            )
                          }
                        >
                          {s.replace("_", " ")}
                        </button>
                      ))}
                    <button
                      className="btn-light"
                      onClick={() =>
                        setSelected(selected === c.id ? null : c.id)
                      }
                    >
                      {selected === c.id
                        ? "Hide"
                        : user.role === "ugc_creator"
                          ? "View / apply"
                          : "View applications"}
                    </button>
                  </div>
                  {selected === c.id && <CampaignApplications campaign={c} />}
                </article>
              ))}
            </div>
          ) : (
            <Empty>No campaigns available yet.</Empty>
          )
        }
      </QueryState>
    </>
  );
}
