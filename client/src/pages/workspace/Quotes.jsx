import React from "react";
import { patch } from "../../api/client.js";
import { date } from "../../utils/format.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useData } from "../../hooks/useData.js";
import { useAction } from "../../hooks/useAction.js";
import {
  ErrorBox,
  Empty,
  QueryState,
  PageTitle,
} from "../../components/ui.jsx";
export function Quotes() {
  const { user } = useAuth(),
    q = useData("/quotes"),
    a = useAction();
  return (
    <>
      <PageTitle
        title="Quote requests"
        description="Track incoming and outgoing collaboration enquiries."
      />
      <ErrorBox error={a.error} />
      <QueryState q={q}>
        {(items) =>
          items.length ? (
            <div className="grid gap-3">
              {items.map((x) => (
                <div key={x.id} className="panel">
                  <div className="flex justify-between">
                    <h2>
                      {user.role === "company" ? x.creator_name : x.brand_name}
                    </h2>
                    <span className="pill">{x.status}</span>
                  </div>
                  <p className="my-3 whitespace-pre-wrap text-sm">
                    {x.message}
                  </p>
                  <p className="text-xs text-muted">{date(x.created_at)}</p>
                  {user.role === "ugc_creator" && x.status === "pending" && (
                    <div className="mt-3 flex gap-2">
                      {["accepted", "declined"].map((s) => (
                        <button
                          key={s}
                          className="btn-light"
                          disabled={a.busy}
                          onClick={() =>
                            a.run(() =>
                              patch(`/quotes/${x.id}`, {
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
            </div>
          ) : (
            <Empty>No quote requests yet.</Empty>
          )
        }
      </QueryState>
    </>
  );
}
