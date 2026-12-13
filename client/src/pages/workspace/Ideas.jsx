import React from "react";
import { post } from "../../api/client.js";
import { date } from "../../utils/format.js";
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
export function Ideas() {
  const { user } = useAuth(),
    q = useData("/ideas"),
    a = useAction();
  return (
    <>
      <PageTitle
        title="Ideas"
        description="Share creative concepts with the Ignite team."
      />
      <ErrorBox error={a.error} />
      {user.role === "ugc_creator" && (
        <form
          className="panel mb-5 grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget,
              b = Object.fromEntries(new FormData(form));
            a.run(async () => {
              await post("/ideas", b);
              form.reset();
            });
          }}
        >
          <Field label="Your idea">
            <textarea name="body" required rows={4} />
          </Field>
          <button className="btn-primary justify-self-start" disabled={a.busy}>
            Submit idea
          </button>
        </form>
      )}
      <QueryState q={q}>
        {(items) =>
          items.length ? (
            <div className="grid gap-3">
              {items.map((i) => (
                <div className="panel" key={i.id}>
                  <p className="font-semibold">{i.name}</p>
                  <p className="my-3 whitespace-pre-wrap text-sm">{i.body}</p>
                  <p className="text-xs text-muted">{date(i.created_at)}</p>
                </div>
              ))}
            </div>
          ) : (
            <Empty>No ideas submitted.</Empty>
          )
        }
      </QueryState>
    </>
  );
}
