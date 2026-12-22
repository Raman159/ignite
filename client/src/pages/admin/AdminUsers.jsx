import React, { useState } from "react";
import { api, patch } from "../../api/client.js";
import { useData } from "../../hooks/useData.js";
import { useAction } from "../../hooks/useAction.js";
import {
  ErrorBox,
  QueryState,
  PageTitle,
  Pagination,
} from "../../components/ui.jsx";
export function AdminUsers() {
  const [search, setSearch] = useState(""),
    [page, setPage] = useState(1),
    q = useData(`/admin/users?q=${encodeURIComponent(search)}&page=${page}`),
    a = useAction();
  return (
    <>
      <PageTitle
        title="Manage users"
        description="Approve, suspend and manage company and UGC creator accounts."
      />
      <div className="panel mb-4">
        <input
          placeholder="Search name or email"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
      </div>
      <ErrorBox error={a.error} />
      <QueryState q={q}>
        {(d) => (
          <>
            <div className="overflow-x-auto rounded-2xl border bg-white">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-muted">
                  <tr>
                    {[
                      "User",
                      "Role",
                      "Email",
                      "Approval",
                      "Account",
                      "Actions",
                    ].map((x) => (
                      <th key={x} className="p-4">
                        {x}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {d.items.map((u) => (
                    <tr key={u.id} className="border-t">
                      <td className="p-4">
                        <p className="font-semibold">{u.name}</p>
                        <p className="text-xs text-muted">{u.email}</p>
                      </td>
                      <td className="p-4">{u.role.replaceAll("_", " ")}</td>
                      <td className="p-4">
                        {u.email_verified_at ? "Verified" : "Pending"}
                      </td>
                      <td className="p-4">
                        {u.approved_at ? "Approved" : "Pending"}
                      </td>
                      <td className="p-4">
                        {u.active ? "Active" : "Suspended"}
                      </td>
                      <td className="p-4">
                        <div className="flex flex-wrap gap-2">
                          {u.role !== "super_admin" && u.role !== "admin" && (
                            <button
                              className="btn-light whitespace-nowrap"
                              disabled={
                                a.busy ||
                                (!u.email_verified_at && !u.approved_at)
                              }
                              onClick={() =>
                                a.run(() =>
                                  patch(`/admin/users/${u.id}`, {
                                    approved: !u.approved_at,
                                    active: Boolean(u.active),
                                  }),
                                )
                              }
                            >
                              {u.approved_at ? "Revoke approval" : "Approve"}
                            </button>
                          )}
                          {u.role !== "super_admin" && (
                            <button
                              className="btn-light"
                              disabled={a.busy}
                              onClick={() =>
                                a.run(() =>
                                  patch(`/admin/users/${u.id}`, {
                                    approved:
                                      u.role === "admin" ||
                                      Boolean(u.approved_at),
                                    active: !u.active,
                                  }),
                                )
                              }
                            >
                              {u.active ? "Suspend" : "Activate"}
                            </button>
                          )}
                          {u.role === "ugc_creator" && (
                            <button
                              className="btn-light whitespace-nowrap text-red-700"
                              disabled={a.busy}
                              onClick={() => {
                                if (
                                  window.confirm(
                                    `Permanently delete ${u.name}'s UGC creator account? This cannot be undone.`,
                                  )
                                )
                                  a.run(() =>
                                    api(`/admin/users/${u.id}`, {
                                      method: "DELETE",
                                    }),
                                  );
                              }}
                            >
                              Delete creator
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!d.items.length && (
                <p className="p-6 text-center text-muted">No users found.</p>
              )}
            </div>
            <Pagination
              page={page}
              setPage={setPage}
              total={d.total}
              size={25}
            />
          </>
        )}
      </QueryState>
    </>
  );
}
