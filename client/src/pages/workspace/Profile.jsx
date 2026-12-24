import React from "react";
import { patch, post } from "../../api/client.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useData } from "../../hooks/useData.js";
import { useAction } from "../../hooks/useAction.js";
import {
  ErrorBox,
  QueryState,
  Field,
  PageTitle,
} from "../../components/ui.jsx";

const PROVINCES = [
  "Koshi",
  "Madhesh",
  "Bagmati",
  "Gandaki",
  "Lumbini",
  "Karnali",
  "Sudurpashchim",
];

function ChangePassword() {
  const action = useAction();
  return (
    <section className="panel grid w-full content-start gap-5">
      <h2>Change password</h2>
      <ErrorBox error={action.error} />
      <form
        className="grid gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const values = Object.fromEntries(new FormData(form));
          action.run(async () => {
            if (values.newPassword !== values.confirmPassword)
              throw new Error("New passwords do not match.");
            await post("/auth/change-password", {
              currentPassword: values.currentPassword,
              newPassword: values.newPassword,
            });
            form.reset();
          });
        }}
      >
        <Field label="Current password">
          <input
            type="password"
            name="currentPassword"
            autoComplete="current-password"
            required
          />
        </Field>
        <Field label="New password">
          <input
            type="password"
            name="newPassword"
            autoComplete="new-password"
            minLength={8}
            maxLength={72}
            required
          />
        </Field>
        <Field label="Confirm new password">
          <input
            type="password"
            name="confirmPassword"
            autoComplete="new-password"
            minLength={8}
            maxLength={72}
            required
          />
        </Field>
        <div className="flex justify-end border-t pt-4">
          <button className="btn-primary" disabled={action.busy}>
            {action.busy ? "Changing…" : "Change password"}
          </button>
        </div>
      </form>
    </section>
  );
}

export function Profile() {
  const { user } = useAuth(),
    q = useData("/industries"),
    selected = useData("/profile/industries"),
    a = useAction();

  return (
    <div className="grid w-full max-w-none gap-6">
      <PageTitle
        title="Your profile"
        description="Keep your information up to date."
      />
      <div className="grid w-full items-start gap-6 lg:grid-cols-3">
        {/* Left: profile (2/3 width) */}
        <div className="min-w-0 lg:col-span-2">
          <QueryState q={q}>
            {(industries) => (
              <QueryState q={selected}>
                {(ids) => (
                  <form
                    className="panel grid w-full gap-5"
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
                    <h2>Personal information</h2>
                    <ErrorBox error={a.error} />
                    <div className="grid gap-5 md:grid-cols-2">
                      <Field label="Name">
                        <input name="name" defaultValue={user.name} required />
                      </Field>
                      <Field label="Phone">
                        <input name="phone" defaultValue={user.phone || ""} />
                      </Field>
                      <Field label="Province">
                        <select
                          name="province"
                          defaultValue={user.province || ""}
                        >
                          <option value="">Select province</option>
                          {PROVINCES.map((x) => (
                            <option key={x}>{x}</option>
                          ))}
                        </select>
                      </Field>
                      <Field label="District">
                        <input
                          name="district"
                          defaultValue={user.district || ""}
                        />
                      </Field>
                      <Field label="Gender">
                        <select
                          name="gender"
                          defaultValue={user.gender || "other"}
                          required
                        >
                          <option value="m">Male</option>
                          <option value="f">Female</option>
                          <option value="other">Other</option>
                        </select>
                      </Field>
                    </div>

                    <Field label="Bio">
                      <textarea
                        name="bio"
                        rows={5}
                        defaultValue={user.bio || ""}
                      />
                    </Field>

                    <fieldset className="min-w-0">
                      <legend className="mb-2 text-sm font-medium">
                        Industries
                      </legend>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
                        {industries.map((i) => (
                          <label
                            key={i.id}
                            className="flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors has-[:checked]:border-current has-[:checked]:font-medium focus-within:ring-2"
                          >
                            <input
                              className="w-auto"
                              type="checkbox"
                              name="industries"
                              value={i.id}
                              defaultChecked={ids.includes(i.id)}
                            />
                            <span className="min-w-0 truncate">{i.name}</span>
                          </label>
                        ))}
                      </div>
                    </fieldset>

                    <div className="flex justify-end border-t pt-4">
                      <button disabled={a.busy} className="btn-primary">
                        {a.busy ? "Saving…" : "Save profile"}
                      </button>
                    </div>
                  </form>
                )}
              </QueryState>
            )}
          </QueryState>
        </div>

        {/* Right: change password (1/3 width) */}
        <div className="min-w-0">
          <ChangePassword />
        </div>
      </div>
    </div>
  );
}