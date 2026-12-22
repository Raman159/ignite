import test from "node:test";
import assert from "node:assert/strict";
import { config } from "../src/config/env.js";
import { issueToken } from "../src/auth/service.js";

test("verification email does not fall back to a development link", async (t) => {
  const original = {
    production: config.production,
    smtpHost: config.smtp.host,
  };
  t.after(() => {
    config.production = original.production;
    config.smtp.host = original.smtpHost;
  });
  config.production = false;
  config.smtp.host = "";

  await assert.rejects(
    issueToken({ id: "1", email: "creator@example.com" }, "verify"),
    (error) => error.status === 503,
  );
});
