import React from "react";
import { Bell, Check } from "lucide-react";
import { post } from "../../api/client.js";
import { date } from "../../utils/format.js";
import { useData } from "../../hooks/useData.js";
import { useAction } from "../../hooks/useAction.js";
import {
  ErrorBox,
  Empty,
  QueryState,
  PageTitle,
} from "../../components/ui.jsx";
export function Notifications() {
  const q = useData("/notifications"),
    a = useAction();
  return (
    <>
      <PageTitle
        title="Notifications"
        description="Stay up to date with your workspace."
        action={
          <button
            className="btn-light"
            disabled={a.busy}
            onClick={() => a.run(() => post("/notifications/read"))}
          >
            <Check size={16} /> Mark all read
          </button>
        }
      />
      <ErrorBox error={a.error} />
      <QueryState q={q}>
        {(items) =>
          items.length ? (
            <div className="grid gap-2">
              {items.map((n) => (
                <div
                  key={n.id}
                  className={`panel flex gap-3 ${!n.read_at ? "border-orange-200" : ""}`}
                >
                  <Bell size={20} className="shrink-0 text-accent" />
                  <div>
                    <p className="text-sm font-semibold">{n.body}</p>
                    <p className="mt-1 text-xs text-muted">
                      {date(n.created_at)} · {n.read_at ? "Read" : "Unread"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <Empty>You're all caught up.</Empty>
          )
        }
      </QueryState>
    </>
  );
}
