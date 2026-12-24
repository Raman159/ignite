import test from "node:test";
import assert from "node:assert/strict";

process.env.JWT_SECRET = "onboarding-public-test-secret-at-least-32-characters";
process.env.NODE_ENV = "test";

const [{ createApp }, { pool }, { hashToken }, schemas] = await Promise.all([
  import("../src/app.js"),
  import("../src/config/database.js"),
  import("../src/modules/onboarding/onboarding.repository.js"),
  import("../src/modules/onboarding/onboarding.schema.js"),
]);

test("public registration accepts valid submissions and rejects blocked or inactive links", async (t) => {
  const original = {
    execute: pool.execute,
    getConnection: pool.getConnection,
  };
  const activeToken = "a".repeat(64);
  const revokedToken = "b".repeat(64);
  const editToken = "c".repeat(64);
  const tokenRows = new Map([
    [hashToken(activeToken), { token_type: "registration", status: "active", influencer_id: null }],
    [hashToken(revokedToken), { token_type: "registration", status: "revoked", influencer_id: null }],
    [hashToken(editToken), { token_type: "edit", status: "active", influencer_id: "77" }],
  ]);
  pool.execute = async (sql, args) => {
    if (sql.includes("FROM influencer_form_tokens")) {
      const row = tokenRows.get(args[0]);
      return [[row?.status === "active" ? row : undefined].filter(Boolean), []];
    }
    if (sql.includes("FROM influencers i") && sql.includes("JOIN influencer_onboarding"))
      return [[], []];
    if (sql.includes("FROM influencers WHERE name"))
      return [[], []];
    throw new Error(`Unexpected pool query in onboarding-public test: ${sql}`);
  };
  pool.getConnection = async () => ({
    beginTransaction: async () => {},
    commit: async () => {},
    rollback: async () => {},
    release: () => {},
    execute: async (sql, args) => {
      if (sql.includes("FROM influencer_form_tokens")) {
        const row = tokenRows.get(args[0]);
        return [[row?.status === "active" ? row : undefined].filter(Boolean), []];
      }
      if (sql.startsWith("INSERT INTO influencers"))
        return [{ insertId: "77" }, []];
      return [{ affectedRows: 1 }, []];
    },
  });
  t.after(() => {
    pool.execute = original.execute;
    pool.getConnection = original.getConnection;
  });

  const server = createApp().listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const baseUrl = `http://127.0.0.1:${server.address().port}/api/v1/public/form/register`;
  const origin = "http://localhost:5173";
  const post = (token, headers = {}) => fetch(`${baseUrl}/${token}`, {
    method: "POST",
    headers: {
      origin,
      "content-type": "application/json",
      "x-ignite-request": "1",
      ...headers,
    },
    body: JSON.stringify({
      profile: {
        display_name: "Test Creator",
        email: "creator@example.invalid",
        city: "Kathmandu",
        age_confirmed: true,
        terms_accepted: true,
        privacy_accepted: true,
        pr_package_available: false,
      },
    }),
  });

  const validGet = await fetch(`${baseUrl}/${activeToken}`, { headers: { origin } });
  assert.equal(validGet.status, 200);
  assert.equal((await validGet.json()).data.type, "registration");

  const created = await post(activeToken);
  assert.equal(created.status, 201);
  assert.deepEqual((await created.json()).data, {
    influencer_id: "77",
    social_account_failures: [],
  });

  const noValidationHeader = await post(activeToken, { "x-ignite-request": undefined });
  assert.equal(noValidationHeader.status, 403);
  assert.match((await noValidationHeader.json()).error, /validation header/i);

  const invalidGet = await fetch(`${baseUrl}/not-a-valid-token`, { headers: { origin } });
  assert.equal(invalidGet.status, 404);
  assert.match((await invalidGet.json()).error, /invalid, expired, or has already been used/i);
  const invalidPost = await post("not-a-valid-token");
  assert.equal(invalidPost.status, 409);

  const inactiveGet = await fetch(`${baseUrl}/${revokedToken}`, { headers: { origin } });
  assert.equal(inactiveGet.status, 404);
  const inactivePost = await post(revokedToken);
  assert.equal(inactivePost.status, 409);
  const wrongFormType = await fetch(`${baseUrl}/${editToken}`, { headers: { origin } });
  assert.equal(wrongFormType.status, 400);

  const disallowedOrigin = await post(activeToken, { origin: "https://untrusted.example" });
  assert.equal(disallowedOrigin.status, 403);
  assert.match((await disallowedOrigin.json()).error, /origin/i);
});

test("registration payload validation enforces city, phone length, consent, and conditional PR details", () => {
  const profile = {
    display_name: "Creator",
    email: "creator@example.invalid",
    city: "Kathmandu",
    age_confirmed: true,
    terms_accepted: true,
    privacy_accepted: true,
    pr_package_available: false,
  };
  assert.equal(schemas.registrationSubmissionSchema.safeParse({ profile }).success, true);
  const legacyDraft = schemas.registrationSubmissionSchema.parse({
    profile,
    social_accounts: [{
      provider: "instagram",
      profile_url: "https://www.instagram.com/example/",
      followers: "",
    }],
  });
  assert.equal("followers" in legacyDraft.social_accounts[0], false);
  assert.equal(
    schemas.registrationSubmissionSchema.safeParse({
      profile: { ...profile, city: "", phone: "12345678901" },
    }).success,
    false,
  );
  assert.equal(
    schemas.registrationSubmissionSchema.safeParse({
      profile: { ...profile, terms_accepted: false },
    }).success,
    false,
  );
  assert.equal(
    schemas.registrationSubmissionSchema.safeParse({
      profile: {
        ...profile,
        pr_package_available: true,
        pr_dispatch_requested: true,
      },
    }).success,
    false,
  );
  assert.equal(
    schemas.registrationSubmissionSchema.safeParse({
      profile: {
        ...profile,
        pr_package_available: true,
        pr_package_location: "Kathmandu",
        pr_dispatch_requested: true,
        pr_delivery_address: "Street 1",
      },
    }).success,
    true,
  );
});

test("edit submissions normalize blank fields and database number and boolean values", () => {
  const parsed = schemas.submissionSchema.parse({
    profile: {
      gender: "",
      manager_email: "",
      tiktok_work_url: "",
      instagram_reels_url: "",
      work_url: "",
    },
    rate_cards: [{
      publishing_fee: "125.50",
      cross_posting: 1,
      stories_included: 0,
    }],
    production_packages: [{
      scriptwriting: 1,
      voiceover: 0,
      graphics: 1,
    }],
  });

  assert.deepEqual(parsed.profile, {
    gender: null,
    manager_email: null,
    tiktok_work_url: null,
    instagram_reels_url: null,
    work_url: null,
  });
  assert.deepEqual(parsed.rate_cards[0], {
    publishing_fee: 125.5,
    cross_posting: true,
    stories_included: false,
  });
  assert.deepEqual(parsed.production_packages[0], {
    scriptwriting: true,
    voiceover: false,
    graphics: true,
  });
});
