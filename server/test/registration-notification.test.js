import test from "node:test";
import assert from "node:assert/strict";
import { config } from "../src/config/env.js";
import { pool } from "../src/config/database.js";
import { register } from "../src/auth/controller.js";

test("registration creates an admin notification for review", async (t) => {
  const original = {
    execute: pool.execute,
    getConnection: pool.getConnection,
    production: config.production,
    secret: config.secret,
    smtpHost: config.smtp.host,
  };
  const statements = [];
  const user = {
    id: "21",
    name: "Creator Example",
    email: "creator@example.com",
    role: "ugc_creator",
    active: 1,
  };
  const execute = async (sql, args) => {
    statements.push({ sql, args });
    if (sql.startsWith("INSERT INTO users"))
      return [{ insertId: "21" }, []];
    if (sql === "SELECT * FROM users WHERE id=?")
      return [[user], []];
    if (sql.startsWith("SELECT id FROM users WHERE role IN"))
      return [[{ id: "1" }], []];
    if (sql.startsWith("INSERT INTO notifications"))
      return [{ insertId: "81" }, []];
    if (sql === "SELECT email FROM users WHERE id=?")
      return [[{ email: "admin@example.com" }], []];
    if (sql.startsWith("INSERT INTO sessions"))
      return [{ insertId: "session-1" }, []];
    throw new Error(`Unexpected SQL in registration-notification test: ${sql}`);
  };
  const connection = {
    beginTransaction: async () => {},
    commit: async () => {},
    rollback: async () => {},
    release: () => {},
    execute,
  };
  pool.execute = execute;
  pool.getConnection = async () => connection;
  config.production = false;
  config.secret = "registration-test-secret-with-at-least-32-characters";
  config.smtp.host = "";
  t.after(() => {
    pool.execute = original.execute;
    pool.getConnection = original.getConnection;
    config.production = original.production;
    config.secret = original.secret;
    config.smtp.host = original.smtpHost;
  });

  const response = {
    statusCode: 200,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
    },
    cookie() {},
  };
  await register(
    {
      body: {
        name: user.name,
        email: user.email,
        password: "example-password",
        role: user.role,
      },
      app: { get: () => null },
    },
    response,
    (error) => {
      throw error;
    },
  );

  const notification = statements.find((call) =>
    call.sql.startsWith("INSERT INTO notifications"),
  );
  assert.deepEqual(notification.args, [
    "1",
    "account",
    "New ugc creator registration from Creator Example is awaiting admin review.",
    "21",
  ]);
  assert.equal(response.statusCode, 201);
  assert.equal(response.body.data.mailError, true);
  assert.equal(response.body.data.devLink, undefined);
});
