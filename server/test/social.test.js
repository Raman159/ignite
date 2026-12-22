import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parseKey,
  encrypt,
  decrypt,
  randomState,
  hashState,
  pkceChallenge,
} from "../src/modules/social/crypto.js";
import { creatorSocialLinksBody } from "../src/modules/social/schema.js";
process.env.FACEBOOK_CLIENT_ID = "test-meta";
process.env.FACEBOOK_CLIENT_SECRET = "test-secret";
process.env.TIKTOK_CLIENT_KEY = "test-tiktok";
process.env.TIKTOK_CLIENT_SECRET = "test-secret";
process.env.GOOGLE_CLIENT_ID = "test-google";
process.env.GOOGLE_CLIENT_SECRET = "test-secret";
process.env.APP_ENCRYPTION_KEY = "ab".repeat(32);
const {
  authorization,
  exchange,
  metrics,
  refreshToken,
  revoke,
  ProviderError,
} = await import("../src/modules/social/providers.js");
test("AES-GCM is randomized, context-bound and authenticated", () => {
  const key = parseKey("ab".repeat(32));
  const a = encrypt("secret", key, "user:1"),
    b = encrypt("secret", key, "user:1");
  assert.notEqual(a, b);
  assert.equal(decrypt(a, key, "user:1"), "secret");
  assert.throws(() => decrypt(a, key, "user:2"));
  const bits = a.split(".");
  bits[3] = (bits[3][0] === "A" ? "B" : "A") + bits[3].slice(1);
  assert.throws(() => decrypt(bits.join("."), key, "user:1"));
  assert.throws(() => parseKey("short"));
});
test("OAuth state and PKCE generation", () => {
  const s = randomState();
  assert.match(s, /^[A-Za-z0-9_-]{43}$/);
  assert.equal(hashState(s).length, 64);
  assert.notEqual(s, randomState());
  const u = new URL(authorization("youtube", s, s));
  assert.equal(u.searchParams.get("code_challenge"), pkceChallenge(s));
  assert.equal(u.searchParams.get("state"), s);
  assert.equal(u.searchParams.get("access_type"), "offline");
  assert.equal(
    new URL(authorization("instagram", s, null, true)).searchParams
      .get("scope")
      .includes("business_management"),
    true,
  );
  assert.equal(
    new URL(authorization("tiktok", s)).searchParams.get("client_key"),
    "test-tiktok",
  );
});
test("creator social links accept blank fields and only their matching domains", () => {
  const links = {
    facebook: "https://www.facebook.com/creator",
    instagram: "https://www.instagram.com/creator",
    tiktok: "",
    youtube: "https://youtu.be/channel",
  };
  assert.deepEqual(creatorSocialLinksBody.parse(links), links);
  assert.throws(() =>
    creatorSocialLinksBody.parse({ ...links, instagram: links.facebook }),
  );
  assert.throws(() =>
    creatorSocialLinksBody.parse({
      ...links,
      tiktok: "javascript:alert(1)",
    }),
  );
});
function mock(t, handler) {
  const orig = globalThis.fetch;
  globalThis.fetch = async (input, opts) => {
    const [status, body] = handler(new URL(input), opts);
    return new Response(body === null ? null : JSON.stringify(body), {
      status,
    });
  };
  t.after(() => (globalThis.fetch = orig));
}
test("Facebook code exchange, page token, and metrics", async (t) => {
  mock(t, (u, o) => {
    if (u.pathname.endsWith("/oauth/access_token"))
      return [
        200,
        { access_token: u.searchParams.has("code") ? "short" : "long" },
      ];
    if (u.pathname.endsWith("/me/accounts"))
      return [200, { data: [{ id: "123", access_token: "page" }] }];
    assert.equal(o.headers.Authorization, "Bearer page");
    return [
      200,
      { id: "123", name: "Page", followers_count: 1234, fan_count: 1000 },
    ];
  });
  const a = await exchange("facebook", "code");
  assert.equal(a.openId, "123");
  assert.equal(a.access, "page");
  assert.equal(a.metrics.followers_count, "1234");
});
test("Instagram scans pages for linked business account", async (t) => {
  mock(t, (u, o) => {
    if (u.pathname.endsWith("/oauth/access_token"))
      return [200, { access_token: "long" }];
    if (u.pathname.endsWith("/me/accounts"))
      return [
        200,
        {
          data: [
            { id: "1", access_token: "a" },
            {
              id: "2",
              access_token: "b",
              instagram_business_account: { id: "3" },
            },
          ],
        },
      ];
    assert.equal(o.headers.Authorization, "Bearer b");
    return [
      200,
      {
        id: "3",
        username: "ugc_creator",
        followers_count: 987,
        media_count: 15,
      },
    ];
  });
  assert.equal(
    (await exchange("instagram", "code")).metrics.followers_count,
    "987",
  );
});
test("TikTok code exchange and rotated refresh token", async (t) => {
  mock(t, (u, o) => {
    if (u.pathname.endsWith("/token/"))
      return [
        200,
        {
          open_id: "abc",
          access_token: "token",
          refresh_token: "new-refresh",
          expires_in: 3600,
        },
      ];
    return [
      200,
      {
        error: { code: "ok" },
        data: {
          user: {
            open_id: "abc",
            username: "ugc_creator",
            follower_count: 123,
          },
        },
      },
    ];
  });
  assert.equal(
    (await exchange("tiktok", "code")).metrics.follower_count,
    "123",
  );
  assert.equal((await refreshToken("tiktok", "old")).refresh, "new-refresh");
});
test("YouTube hidden subscribers stay unavailable; revoke accepts empty body", async (t) => {
  mock(t, (u, o) => {
    if (u.pathname.endsWith("/token"))
      return [
        200,
        { access_token: "token", refresh_token: "refresh", expires_in: 3600 },
      ];
    if (u.pathname.endsWith("/revoke")) return [200, null];
    return [
      200,
      {
        items: [
          {
            id: "channel",
            snippet: {
              title: "Channel",
              thumbnails: {
                default: { url: "https://example.com/default.jpg" },
                medium: { url: "https://example.com/medium.jpg" },
                high: { url: "https://example.com/high.jpg" },
              },
            },
            statistics: {
              hiddenSubscriberCount: true,
              viewCount: "1000",
              videoCount: "1",
            },
          },
        ],
      },
    ];
  });
  const a = await exchange("youtube", "code", "verifier");
  assert.equal(a.metrics.subscriber_count, null);
  assert.equal(a.metrics.view_count, "1000");
  assert.equal(a.metrics.thumbnail_url, "https://example.com/high.jpg");
  await revoke("youtube", a.access, a.refresh);
});
test("Provider errors never expose returned token or payload", async (t) => {
  mock(t, () => [401, { error: { code: 190, message: "secret-token" } }]);
  await assert.rejects(
    () => metrics("facebook", "secret-token", "123"),
    (e) =>
      e instanceof ProviderError &&
      e.reconnect &&
      !e.message.includes("secret-token"),
  );
});
