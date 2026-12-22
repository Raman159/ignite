import test from "node:test";
import assert from "node:assert/strict";
import { checkConfig, config } from "../src/config/env.js";
import { cors } from "../src/middlewares/cors.js";

function request(values) {
  const result = { headers: {}, statusCode: 200 };
  const response = {
    statusCode: 200,
    getHeader(name) {
      return result.headers[name.toLowerCase()];
    },
    vary(name) {
      result.headers.vary = name;
      return this;
    },
    setHeader(name, value) {
      result.headers[name.toLowerCase()] = value;
    },
    status(code) {
      result.statusCode = code;
      this.statusCode = code;
      return this;
    },
    json(body) {
      result.body = body;
      return this;
    },
    end() {
      result.ended = true;
      return this;
    },
  };
  const headers = { ...values };
  let nextCalled = false;
  cors(
    {
      method: values.method || "GET",
      get: (name) => values[name.toLowerCase()],
      headers,
    },
    response,
    () => {
      nextCalled = true;
    },
  );
  return { ...result, status: response.statusCode, nextCalled };
}

test("CORS allows only configured origins and enables credentials", () => {
  for (const origin of config.corsOrigins) {
    const result = request({ origin });
    assert.equal(result.nextCalled, true);
    assert.equal(result.headers["access-control-allow-origin"], origin);
    assert.equal(result.headers["access-control-allow-credentials"], "true");
    assert.equal(result.headers.vary, "Origin");
  }

  const rejected = request({ origin: "https://unlisted.example" });
  assert.equal(rejected.status, 403);
  assert.equal(rejected.body.error, "Origin not allowed.");
  assert.equal(rejected.headers["access-control-allow-origin"], undefined);
  assert.equal(rejected.headers.vary, "Origin");
});

test("CORS preflight allows configured methods and request headers", () => {
  const approved = request({
    origin: config.corsOrigins[0],
    method: "OPTIONS",
    "access-control-request-method": "POST",
    "access-control-request-headers":
      "content-type, authorization, x-ignite-request",
  });
  assert.equal(approved.status, 204);
  assert.equal(approved.ended, true);
  assert.deepEqual(
    approved.headers["access-control-allow-methods"].split(","),
    ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  );
  assert.deepEqual(
    approved.headers["access-control-allow-headers"].split(","),
    ["Content-Type", "Authorization", "X-Ignite-Request"],
  );
});

test("production config requires HTTPS origins and an explicit APP_ORIGIN allowlist", (t) => {
  const original = {
    production: config.production,
    secret: config.secret,
    origin: config.origin,
    corsOrigins: config.corsOrigins,
    smtpHost: config.smtp.host,
  };
  t.after(() => {
    config.production = original.production;
    config.secret = original.secret;
    config.origin = original.origin;
    config.corsOrigins = original.corsOrigins;
    config.smtp.host = original.smtpHost;
  });

  config.production = true;
  config.secret = "production-test-secret-with-at-least-32-characters";
  config.origin = "https://app.example.com";
  config.corsOrigins = [
    "https://app.example.com",
    "https://www.example.com",
  ];
  config.smtp.host = "smtp.example.com";
  assert.doesNotThrow(checkConfig);

  config.corsOrigins = ["http://www.example.com"];
  assert.throws(checkConfig, /CORS_ORIGINS must include APP_ORIGIN/);
  config.corsOrigins = [
    "https://app.example.com",
    "http://www.example.com",
  ];
  assert.throws(checkConfig, /HTTPS CORS_ORIGINS/);
});
