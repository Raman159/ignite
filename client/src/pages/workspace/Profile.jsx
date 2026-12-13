import React from "react";
import { patch } from "../../api/client.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useData } from "../../hooks/useData.js";
import { useAction } from "../../hooks/useAction.js";
import {
  ErrorBox,
  QueryState,
  Field,
  PageTitle,
} from "../../components/ui.jsx";
export function Profile() {
  const { user } = useAuth(),
    q = useData("/industries"),
    selected = useData("/profile/industries"),
    a = useAction();
  return (
    <>
      <PageTitle
        title="Your profile"
        description="Keep your information up to date."
      />
      <QueryState q={q}>
        {(industries) => (
          <QueryState q={selected}>
            {(ids) => (
              <form
                className="panel grid max-w-2xl gap-4"
                key={user.id + ids.join(",")}
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  a.run(() =>
                    patch("/profile", {
                      ...Object.fromEntries(f),
                      industries: f.getAll("industries").map(Number),
                    }),
                  );
                }}
              >
                <ErrorBox error={a.error} />
                <Field label="Name">
                  <input name="name" defaultValue={user.name} required />
                </Field>
                <Field label="Phone">
                  <input name="phone" defaultValue={user.phone || ""} />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Province">
                    <select name="province" defaultValue={user.province || ""}>
                      <option value="">Select province</option>
                      {[
                        "Koshi",
                        "Madhesh",
                        "Bagmati",
                        "Gandaki",
                        "Lumbini",
                        "Karnali",
                        "Sudurpashchim",
                      ].map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="District">
                    <input name="district" defaultValue={user.district || ""} />
                  </Field>
                </div>
                <Field label="Bio">
                  <textarea name="bio" rows={4} defaultValue={user.bio || ""} />
                </Field>
                <div>
                  <p className="mb-2 text-sm font-medium">Industries</p>
                  <div className="flex flex-wrap gap-2">
                    {industries.map((i) => (
                      <label
                        key={i.id}
                        className="flex items-center gap-2 rounded-lg border p-2"
                      >
                        <input
                          className="w-auto"
                          type="checkbox"
                          name="industries"
                          value={i.id}
                          defaultChecked={ids.includes(i.id)}
                        />
                        {i.name}
                      </label>
                    ))}
                  </div>
                </div>
                <button
                  disabled={a.busy}
                  className="btn-primary justify-self-start"
                >
                  Save profile
                </button>
              </form>
            )}
          </QueryState>
        )}
      </QueryState>
    </>
  );
}
