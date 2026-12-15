import test from "node:test";
import assert from "node:assert/strict";
import { controllerInput1 as registration } from "../src/auth/schema.js";
import {
  account,
  create,
  lookup,
  update,
} from "../src/modules/influencers/influencers.schema.js";
import {
  facebookAvatarSources,
  instagramAvatarSources,
} from "../src/modules/influencers/apify.js";
import { normalizeImageUrl } from "../src/modules/influencers/avatar.js";
import { fetchInfluencer } from "../src/modules/influencers/influencers.providers.js";
import { errorHandler } from "../src/shared/http.js";
import { canUse } from "../src/utils/domain.js";
test("exact public account roles: Company and UGC Creator only", () => {
  const input = {
    name: "Example",
    email: "a@example.com",
    password: "password123",
  };
  for (const role of ["company", "ugc_creator"])
    assert.equal(registration.parse({ ...input, role }).role, role);
  for (const role of ["brand", "creator", "influencer", "admin", "super_admin"])
    assert.equal(registration.safeParse({ ...input, role }).success, false);
  assert.equal(
    canUse({
      role: "influencer",
      active: 1,
      email_verified_at: "now",
      approved_at: "now",
    }),
    false,
  );
});
test("manual profile and social validation", () => {
  assert.equal(create.parse({ name: "Example" }).name, "Example");
  assert.equal(
    account.parse({ provider: "youtube", handle: "@EXAMPLE", followers: "0" })
      .handle,
    "example",
  );
  assert.equal(
    account.parse({ provider: "youtube", handle: "example" }).followers,
    null,
  );
  assert.equal(
    account.safeParse({
      provider: "youtube",
      profile_url: "javascript:alert(1)",
    }).success,
    false,
  );
  assert.equal(
    account.safeParse({
      provider: "youtube",
      handle: "example",
      followers: "-3",
    }).success,
    false,
  );
  assert.equal(
    lookup.safeParse({ provider: "instagram", identifier: "x){id}" }).success,
    false,
  );
  assert.equal(
    lookup.safeParse({
      provider: "youtube",
      identifier: "https://www.youtube.com/@ABCClips-x8c",
    }).success,
    true,
  );
  assert.equal(
    lookup.safeParse({
      provider: "youtube",
      identifier: "https://www.youtube.com/channel/UCX6OQ3DkcsbYNE6H8uQQuVA",
    }).success,
    true,
  );
  assert.deepEqual(update.parse({ active: false }), { active: false });
});
test("Instagram image source decodes HTML-escaped CDN query separators", () => {
  const imageUrl = "https://instagram.fktm24-1.fna.fbcdn.net/profile.jpg?size=150&amp;signature=abc";
  assert.equal(
    normalizeImageUrl(instagramAvatarSources({
      profilePicUrlHD: imageUrl,
      profilePicUrl: "https://cdninstagram.com/profile.jpg",
    })[0]),
    imageUrl.replace(/&amp;/g, "&"),
  );
});
test("Facebook image source uses direct nested profile picture, not its photo-page permalink", () => {
  const imageUrls = [
    "https://scontent-lax7-1.xx.fbcdn.net/profile.jpg?size=large",
    "https://scontent-lax7-1.xx.fbcdn.net/medium.jpg",
    "https://scontent-lax7-1.xx.fbcdn.net/small.jpg",
  ];
  assert.equal(
    JSON.stringify(facebookAvatarSources({
      profilePhoto: "https://www.facebook.com/photo/?fbid=123&set=a.456",
      personalProfile: {
        profilePicLarge: imageUrls[0],
        profilePicMedium: imageUrls[1],
        profilePicSmall: imageUrls[2],
      },
    })),
    JSON.stringify(imageUrls),
  );
});
test("HTTP error logs include diagnostics without exposing credentials", () => {
  const logged = [];
  const previousError = console.error;
  console.error = (...args) => logged.push(args);
  let responseStatus;
  let responseBody;
  const token = "sensitive-test-token";
  try {
    errorHandler(
      new Error(`APIFY_API_TOKEN=${token} Bearer ${token} token="${token}"`),
      { method: "POST", path: "/api/v1/admin/influencers/apify-import" },
      {
        status(status) {
          responseStatus = status;
          return this;
        },
        json(body) {
          responseBody = body;
        },
      },
      () => {},
    );
  } finally {
    console.error = previousError;
  }
  assert.equal(responseStatus, 500);
  assert.deepEqual(responseBody, { error: "Internal server error" });
  assert.match(JSON.stringify(logged), /APIFY_API_TOKEN/);
  assert.match(JSON.stringify(logged), /stack/);
  assert.doesNotMatch(JSON.stringify(logged), new RegExp(token));
});
test("directory provider lookups use official endpoints and preserve unknown metrics", async (t) => {
  const prev = globalThis.fetch;
  const old = { ...process.env };
  t.after(() => {
    globalThis.fetch = prev;
    for (const k of [
      "YOUTUBE_API_KEY",
      "META_DIRECTORY_ACCESS_TOKEN",
      "META_DIRECTORY_IG_USER_ID",
      "TIKTOK_DIRECTORY_ACCESS_TOKEN",
    ]) {
      if (old[k] === undefined) delete process.env[k];
      else process.env[k] = old[k];
    }
  });
  process.env.YOUTUBE_API_KEY = "test-key";
  process.env.META_DIRECTORY_ACCESS_TOKEN = "test-token";
  process.env.META_DIRECTORY_IG_USER_ID = "123";
  process.env.TIKTOK_DIRECTORY_ACCESS_TOKEN = "consented-token";
  globalThis.fetch = async (url, opts) => {
    const u = new URL(url);
    let body;
    if (u.hostname === "www.googleapis.com") {
      assert.equal(u.searchParams.get("part"), "snippet,statistics");
      assert.equal(u.searchParams.get("key"), "test-key");
      assert.equal(opts.headers.Authorization, undefined);
      const queriedHandle = u.searchParams.get("forHandle");
      const queriedId = u.searchParams.get("id");
      if (queriedHandle === "@sample") assert.equal(queriedId, null);
      else if (queriedHandle === "@ABCClips-x8c") assert.equal(queriedId, null);
      else {
        assert.equal(queriedHandle, null);
        assert.equal(queriedId, "UCX6OQ3DkcsbYNE6H8uQQuVA");
      }
      body = {
        items: [
          {
            id:
              queriedId || "UC1234567890123456789012",
            snippet: {
              title: queriedHandle === "@ABCClips-x8c" ? "ABC Clips" : "Sample",
              customUrl: queriedHandle ? `@${queriedHandle}` : "@sample",
              thumbnails: {
                default: { url: "https://example.com/default.jpg" },
                medium: { url: "https://example.com/medium.jpg" },
                high: {
                  url: queriedHandle === "@ABCClips-x8c"
                    ? "https://yt3.ggpht.com/5qfmzHPN4tBTyEN7Uvh4Feg9P1wnDExShGu6Cd84DkHbzVnDQfQdNc_ipF6CsohoElIRKRdt=s800-c-k-c0x00ffffff-no-rj"
                    : "https://example.com/high.jpg",
                },
              },
            },
            statistics:
              queriedHandle === "@ABCClips-x8c" ||
              queriedId === "UCX6OQ3DkcsbYNE6H8uQQuVA"
                ? { subscriberCount: "123400" }
                : { hiddenSubscriberCount: true },
          },
        ],
      };
    } else if (u.hostname === "graph.facebook.com") {
      assert.equal(opts.headers.Authorization, "Bearer test-token");
      body = u.searchParams.get("fields").startsWith("business_discovery")
        ? {
            business_discovery: {
              id: "22",
              username: "sample",
              name: "Sample",
              followers_count: 42,
            },
          }
        : { id: "12", name: "Sample", username: "sample", followers_count: 0 };
    } else {
      assert.equal(u.hostname, "open.tiktokapis.com");
      assert.equal(opts.headers.Authorization, "Bearer consented-token");
      body = {
        data: {
          user: {
            open_id: "id",
            username: "sample",
            display_name: "Sample",
            follower_count: 12,
          },
        },
        error: { code: "ok" },
      };
    }
    return new Response(JSON.stringify(body), { status: 200 });
  };
  assert.equal((await fetchInfluencer("youtube", "@sample")).followers, null);
  const handleProfile = await fetchInfluencer(
    "youtube",
    "https://www.youtube.com/@ABCClips-x8c",
  );
  assert.equal(handleProfile.external_id, "UC1234567890123456789012");
  assert.equal(handleProfile.handle, "abcclips-x8c");
  assert.equal(handleProfile.followers, "123400");
  assert.equal(
    handleProfile.profile_image_url,
    "https://yt3.ggpht.com/5qfmzHPN4tBTyEN7Uvh4Feg9P1wnDExShGu6Cd84DkHbzVnDQfQdNc_ipF6CsohoElIRKRdt=s800-c-k-c0x00ffffff-no-rj",
  );
  const channelProfile = await fetchInfluencer(
    "youtube",
    "https://www.youtube.com/channel/UCX6OQ3DkcsbYNE6H8uQQuVA",
  );
  assert.equal(channelProfile.external_id, "UCX6OQ3DkcsbYNE6H8uQQuVA");
  assert.equal((await fetchInfluencer("facebook", "sample")).followers, "0");
  assert.equal((await fetchInfluencer("instagram", "sample")).followers, "42");
  assert.equal((await fetchInfluencer("tiktok", "sample")).followers, "12");
  await assert.rejects(fetchInfluencer("tiktok", "other"), /does not match/);
  delete process.env.TIKTOK_DIRECTORY_ACCESS_TOKEN;
  await assert.rejects(fetchInfluencer("tiktok", "sample"), /requires consent/);
});
