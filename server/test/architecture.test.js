import test from "node:test";
import assert from "node:assert/strict";
process.env.JWT_SECRET = "architecture-test-only-secret-at-least-32-characters";
process.env.NODE_ENV = "test";
const { createApp } = await import("../src/app.js");
const { pool } = await import("../src/config/database.js");
const { api } = await import("../src/shared/index.js");
const { auth } = await import("../src/auth/routes.js");
const { social, callbacks } = await import("../src/modules/social/routes.js");
const { default: jwt } = await import("jsonwebtoken");
const list = (router) =>
  router.stack.flatMap((l) =>
    l.route
      ? Object.keys(l.route.methods).map(
          (m) => m.toUpperCase() + " " + l.route.path,
        )
      : l.handle?.stack
        ? list(l.handle)
        : [],
  );
test("all existing endpoint registrations survive the module split", () => {
  const expected = [
    "PATCH /profile",
    "GET /industries",
    "GET /profile/industries",
    "GET /creators",
    "GET /dashboard",
    "GET /conversations",
    "POST /conversations",
    "GET /conversations/:id/messages",
    "POST /conversations/:id/messages",
    "POST /conversations/:id/read",
    "GET /notifications",
    "GET /notifications/unread-count",
    "POST /notifications/read",
    "GET /quotes",
    "POST /quotes",
    "PATCH /quotes/:id",
    "GET /campaigns",
    "POST /campaigns",
    "PATCH /campaigns/:id",
    "POST /campaigns/:id/apply",
    "GET /campaigns/:id/applications",
    "PATCH /applications/:id",
    "GET /support",
    "POST /support",
    "PATCH /support/:id",
    "GET /ideas",
    "POST /ideas",
    "GET /admin/users",
    "PATCH /admin/users/:id",
    "DELETE /admin/users/:id",
    "GET /influencers",
    "GET /influencers/:id/work",
    "GET /influencers/:id/videos",
    "POST /influencers/:id/videos/refresh",
    "POST /admin/influencers",
    "PATCH /admin/influencers/:id",
    "DELETE /admin/influencers/:id",
    "POST /admin/influencers/:id/accounts",
    "PATCH /admin/influencers/:id/accounts/:accountId/auto-refresh",
    "POST /admin/influencers/:id/accounts/:accountId/refresh",
    "POST /admin/influencers/apify-import",
    "POST /admin/influencers/import",
    "POST /admin/influencers/refresh",
    "POST /admin/influencers/:id/refresh",
    "PATCH /admin/influencers/:id/auto-refresh",
    "DELETE /admin/influencers/:id/accounts/:accountId",
    "POST /youtube/lookup",
  ];
  assert.deepEqual(list(api).sort(), expected.sort());
  assert.equal(list(auth).length, 9);
  assert.ok(list(auth).includes("POST /change-password"));
  assert.equal(list(social).length, 7);
  assert.ok(list(social).includes("GET /links"));
  assert.ok(list(social).includes("PUT /links"));
  assert.deepEqual(list(callbacks), ["GET /:provider/callback"]);
});
test("HTTP smoke test: authentication, approval, role and origin boundaries; mocked SQL", async (t) => {
  const original = pool.execute;
  let approved = false;
  const user = {
    id: "1",
    name: "Test Creator",
    email: "test@example.invalid",
    role: "ugc_creator",
    active: 1,
    email_verified_at: "2026-01-01",
    session_id: "s1",
    password_hash: "private",
  };
  pool.execute = async (sql, args) => {
    if (sql.includes("FROM sessions s JOIN users"))
      return [[{ ...user, approved_at: approved ? "2026-01-01" : null }], []];
    if (sql.includes("FROM industries ORDER BY name"))
      return [[{ id: 1, name: "Arts" }], []];
    if (sql.includes("SELECT COUNT(*) count FROM notifications"))
      return [[{ count: "3" }], []];
    if (sql.includes("SELECT COUNT(*) total FROM influencers i"))
      return [[{ total: 0 }], []];
    if (sql.includes("SELECT i.id,i.name,i.bio")) {
      if (user.role === "company") assert.ok(sql.includes("i.active=1"));
      return [[], []];
    }
    if (sql.includes("SELECT COUNT(*) total FROM users u"))
      return [[{ total: 0 }], []];
    if (sql.includes("audience_sum FROM users")) return [[], []];
    throw Error("Unexpected SQL in test");
  };
  t.after(() => {
    pool.execute = original;
  });
  const server = createApp().listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  t.after(() => new Promise((r) => server.close(r)));
  const url = "http://127.0.0.1:" + server.address().port;
  const token = jwt.sign({ sid: "s1" }, process.env.JWT_SECRET, {
    subject: "1",
    algorithm: "HS256",
    issuer: "ignite",
    audience: "ignite-web",
    expiresIn: "1h",
  });
  const headers = { cookie: "ignite_session=" + token };
  const get = (p, h = headers) => fetch(url + p, { headers: h });
  assert.equal((await get("/api/v1/industries", {})).status, 401);
  const me = await (await get("/api/v1/auth/me")).json();
  assert.equal(me.data.name, user.name);
  assert.ok(!("password_hash" in me.data));
  assert.equal((await get("/api/v1/industries")).status, 200);
  assert.equal((await get("/api/v1/creators")).status, 403);
  approved = true;
  const creators = await get("/api/v1/creators");
  assert.equal(creators.status, 200);
  assert.deepEqual((await creators.json()).data, {
    items: [],
    total: 0,
    page: 1,
  });
  const unread = await get("/api/v1/notifications/unread-count");
  assert.equal(unread.status, 200);
  assert.deepEqual((await unread.json()).data, { count: 3 });
  assert.equal((await get("/api/v1/admin/users")).status, 403);
  assert.equal(
    (
      await fetch(url + "/api/v1/admin/users/1", {
        method: "DELETE",
        headers: {
          ...headers,
          "X-Ignite-Request": "1",
          origin: "https://ignitecreatormarketing.com",
        },
      })
    ).status,
    403,
  );
  assert.equal((await get("/api/v1/influencers")).status, 403);
  const postDir = (p, body) =>
    fetch(url + p, {
      method: "POST",
      headers: {
        ...headers,
        "Content-Type": "application/json",
        "X-Ignite-Request": "1",
        origin: "https://ignitecreatormarketing.com",
      },
      body: JSON.stringify(body),
    });
  for (const role of ["ugc_creator", "company"]) {
    user.role = role;
    assert.equal(
      (await postDir("/api/v1/admin/influencers", { name: "No" })).status,
      403,
    );
    assert.equal(
      (
        await postDir("/api/v1/admin/influencers/import", {
          provider: "youtube",
          identifier: "hello",
        })
      ).status,
      403,
    );
  }
  user.role = "company";
  assert.equal((await get("/api/v1/influencers")).status, 200);
  for (const role of ["admin", "super_admin"]) {
    user.role = role;
    assert.equal((await get("/api/v1/influencers")).status, 200);
    assert.equal((await postDir("/api/v1/admin/influencers", {})).status, 400);
  }
  user.role = "ugc_creator";
  assert.equal(
    (await fetch(url + "/api/v1/profile", { method: "PATCH", headers })).status,
    403,
  );
});
