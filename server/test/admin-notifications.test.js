import test from "node:test";
import assert from "node:assert/strict";
import { config } from "../src/config/env.js";
import { pool } from "../src/config/database.js";
import { createIdea } from "../src/modules/ideas/ideas.service.js";
import { createSupport } from "../src/modules/support/support.service.js";

test("idea and support requests create notifications for admins", async (t) => {
  const original = {
    getConnection: pool.getConnection,
    smtpHost: config.smtp.host,
  };
  const statements = [];
  const events = [];
  let insertedId = 50;
  const connection = {
    beginTransaction: async () => {},
    commit: async () => {},
    rollback: async () => {},
    release: () => {},
    async execute(sql, args) {
      statements.push({ sql, args });
      if (
        sql.startsWith("INSERT INTO ideas") ||
        sql.startsWith("INSERT INTO support_tickets")
      )
        return [{ insertId: String(++insertedId) }, []];
      if (sql.startsWith("SELECT id FROM users WHERE role IN"))
        return [[{ id: "1" }], []];
      if (sql.startsWith("INSERT INTO notifications"))
        return [{ insertId: String(++insertedId) }, []];
      if (sql === "SELECT email FROM users WHERE id=?")
        return [[{ email: "admin@example.com" }], []];
      throw new Error(`Unexpected SQL in admin-notifications test: ${sql}`);
    },
  };
  pool.getConnection = async () => connection;
  config.smtp.host = "";
  t.after(() => {
    pool.getConnection = original.getConnection;
    config.smtp.host = original.smtpHost;
  });

  const req = {
    user: { id: "7", name: "Creator Example" },
    app: {
      get: () => ({
        to: (room) => ({
          emit: (event) => events.push({ room, event }),
        }),
      }),
    },
  };
  await createIdea({ ...req, body: { body: "A campaign idea" } });
  await createSupport({
    ...req,
    body: { subject: "Account help", message: "Please help with my account." },
  });

  const notificationBodies = statements
    .filter((statement) =>
      statement.sql.startsWith("INSERT INTO notifications"),
    )
    .map((statement) => statement.args[2]);
  assert.deepEqual(notificationBodies, [
    "New idea submitted by Creator Example.",
    "New support ticket from Creator Example: Account help",
  ]);
  assert.deepEqual(events, [
    { room: "admin", event: "admin:changed" },
    { room: "admin", event: "admin:changed" },
  ]);
});
