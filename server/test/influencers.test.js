import test from "node:test";
import assert from "node:assert/strict";
import { controllerInput1 as registration } from "../src/auth/schema.js";
import {
  account,
  create,
  lookup,
  query,
  update,
} from "../src/modules/influencers/influencers.schema.js";
import {
  facebookAvatarSources,
  instagramAvatarSources,
  normalizeFacebookName,
  normalizeInstagramPosts,
  normalizeInstagramVideos,
  normalizeTikTokPosts,
  normalizeTikTokVideos,
} from "../src/modules/influencers/apify.js";
import { normalizeImageUrl } from "../src/modules/influencers/avatar.js";
import { fetchInfluencer } from "../src/modules/influencers/influencers.providers.js";
import {
  list as listInfluencers,
  insertAccount,
  markVideoSync,
  upsertVideos,
} from "../src/modules/influencers/influencers.repository.js";
import { pool } from "../src/config/database.js";
import { fetchRecentYoutubeVideos } from "../src/modules/influencers/youtube-content.js";
import { nextSaturdayMidnight } from "../src/jobs/apify-refresh.js";
import { errorHandler } from "../src/shared/http.js";
import { canUse } from "../src/utils/domain.js";
test("weekly influencer refresh is scheduled for Saturday midnight in Kathmandu", () => {
  assert.equal(
    new Date(nextSaturdayMidnight(Date.parse("2026-12-18T18:14:59Z"))).toISOString(),
    "2026-12-18T18:15:00.000Z",
  );
  assert.equal(
    new Date(nextSaturdayMidnight(Date.parse("2026-12-18T18:15:00Z"))).toISOString(),
    "2026-12-25T18:15:00.000Z",
  );
});
test("exact public account roles: Company and UGC Creator only", () => {
  const input = {
    name: "Example",
    email: "a@example.com",
    password: "password123",
  };
  assert.equal(registration.parse({ ...input, role: "ugc_creator", gender: "male" }).gender, "m");
  assert.equal(registration.parse({ ...input, role: "ugc_creator", gender: "female" }).gender, "f");
  assert.equal(registration.parse({ ...input, role: "ugc_creator", gender: "others" }).gender, "other");
  assert.equal(registration.parse({ ...input, role: "ugc_creator" }).gender, "other");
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
  assert.deepEqual(
    create.parse({ name: "Example", categories: ["Food", "Travel"] })
      .categories,
    ["Food", "Travel"],
  );
  assert.equal(
    create.safeParse({
      name: "Example",
      categories: ["Food", "Food"],
    }).success,
    false,
  );
  assert.equal(
    create.parse({
      name: "Example",
      pr_package_available: true,
      pr_package_location: "Kathmandu",
      accounts: [{ provider: "instagram", profile_url: "https://instagram.com/example" }],
    }).accounts[0].profile_url,
    "https://instagram.com/example",
  );
  assert.equal(
    create.safeParse({
      name: "Example",
      accounts: [{ provider: "instagram", handle: "example" }],
    }).success,
    false,
  );
  assert.equal(
    update.parse({
      tiktok_work_url: "https://www.tiktok.com/@example/video/1",
      accounts: [{ provider: "tiktok", profile_url: null }],
    }).accounts.length,
    1,
  );
  assert.equal(query.parse({ archived: "true" }).archived, "true");
  assert.equal(query.parse({ sort: "followers" }).sort, "followers");
  assert.deepEqual(
    query.parse({ categories: ["Food", "Travel"] }).categories,
    ["Food", "Travel"],
  );
  assert.deepEqual(query.parse({ categories: "Food" }).categories, ["Food"]);
  const filters = query.parse({
    platforms: ["instagram", "youtube"],
    location: "Kathmandu",
    prAvailability: "available",
    prLocation: "Nepal",
    minFollowers: "100",
    maxFollowers: "500",
    hasWorkSamples: "yes",
  });
  assert.deepEqual(filters.platforms, ["instagram", "youtube"]);
  assert.equal(filters.minFollowers, 100);
  assert.equal(filters.hasWorkSamples, "yes");
  assert.equal(
    query.safeParse({ minFollowers: "500", maxFollowers: "100" }).success,
    false,
  );
  assert.equal(query.safeParse({ platforms: ["instagram", "instagram"] }).success, false);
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
  assert.equal(
    update.parse({ profile_image_provider: "instagram" }).profile_image_provider,
    "instagram",
  );
  assert.equal(
    update.parse({ profile_image_provider: null }).profile_image_provider,
    null,
  );
});
test("influencer directory filters multiple categories and sorts by total followers", async (t) => {
  const original = pool.execute;
  const calls = [];
  pool.execute = async (sql, args) => {
    calls.push({ sql, args });
    if (sql.startsWith("SELECT i.id,i.name,i.bio"))
      return [
        [
          {
            id: "1",
            category: "Food",
            categories: '["Food","Travel"]',
          },
        ],
        [],
      ];
    if (sql.startsWith("SELECT COUNT(*) total FROM influencers"))
      return [[{ total: 1 }], []];
    if (sql.startsWith("SELECT id,influencer_id,provider"))
      return [[], []];
    throw new Error("Unexpected SQL in category-filter test.");
  };
  t.after(() => {
    pool.execute = original;
  });

  const result = await listInfluencers(
    { q: "", page: 1, categories: ["Food", "Travel"], sort: "followers" },
    true,
  );
  assert.deepEqual(result.items[0].categories, ["Food", "Travel"]);
  assert.equal((calls[0].sql.match(/JSON_CONTAINS/g) || []).length, 2);
  assert.match(
    calls[0].sql,
    /SUM\(a\.followers\)[\s\S]*DESC,i\.name,i\.id LIMIT/,
  );
  assert.deepEqual(calls[0].args.slice(-3), ["Food", "Travel", 0]);
  assert.deepEqual(calls[1].args.slice(-2), ["Food", "Travel"]);
});
test("influencer directory combines platform, location, PR, follower, and work filters", async (t) => {
  const original = pool.execute;
  const calls = [];
  pool.execute = async (sql, args) => {
    calls.push({ sql, args });
    if (sql.startsWith("SELECT i.id,i.name,i.bio"))
      return [[{ id: "1", category: null, categories: null }], []];
    if (sql.startsWith("SELECT COUNT(*) total FROM influencers"))
      return [[{ total: 1 }], []];
    if (sql.startsWith("SELECT id,influencer_id,provider"))
      return [[], []];
    throw new Error("Unexpected SQL in directory-filter test.");
  };
  t.after(() => {
    pool.execute = original;
  });

  await listInfluencers(
    {
      q: "",
      page: 2,
      platforms: ["instagram", "youtube"],
      categories: ["Food", "Travel"],
      location: "Kathmandu",
      prAvailability: "available",
      prLocation: "Nepal",
      minFollowers: 100,
      maxFollowers: 500,
      hasWorkSamples: "yes",
      sort: "followers",
    },
    true,
  );

  const { sql, args } = calls[0];
  assert.match(sql, /a\.provider IN \(\?,\?\)/);
  assert.match(sql, /JSON_CONTAINS[\s\S]* OR JSON_CONTAINS/);
  assert.match(sql, /COALESCE\(i\.location,''\) LIKE \?/);
  assert.match(sql, /i\.pr_package_available=\?/);
  assert.match(sql, /COALESCE\(i\.pr_package_location,''\) LIKE \?/);
  assert.match(sql, /SUM\(a\.followers\)[\s\S]*>=\?[\s\S]*SUM\(a\.followers\)[\s\S]*<=\?/);
  assert.match(sql, /i\.work_url IS NOT NULL/);
  assert.match(sql, /a\.profile_url IS NOT NULL/);
  assert.match(sql, /DESC,i\.name,i\.id LIMIT/);
  assert.deepEqual(args, [
    ...Array(7).fill("%%"),
    "instagram",
    "youtube",
    "Food",
    "Travel",
    "%Kathmandu%",
    1,
    "%Nepal%",
    100,
    500,
    15,
  ]);
  assert.deepEqual(calls[1].args, args.slice(0, -1));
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
test("TikTok regional CDN avatar hosts are allowed without allowing lookalike domains", () => {
  for (const host of ["p16-sign.tiktokcdn-eu.com", "p16-sign.tiktokcdn-us.com"]) {
    assert.equal(
      new URL(normalizeImageUrl(`https://${host}/avatar.jpg`)).hostname,
      host,
    );
  }
  assert.equal(
    normalizeImageUrl("https://tiktokcdn-us.com.attacker.test/avatar.jpg"),
    null,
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
test("Facebook display names omit the username and page-title suffix", () => {
  assert.equal(
    normalizeFacebookName(
      "Rupak Lamichhane (@rupak.lamichhane.11554) • Facebook, Connect with friends",
    ),
    "Rupak Lamichhane",
  );
  assert.equal(normalizeFacebookName("Rupak Lamichhane"), "Rupak Lamichhane");
});
test("recent Instagram and TikTok posts are normalized and limited to three", () => {
  const instagramPosts = Array.from({ length: 4 }, (_, index) => ({
    shortCode: `post${index}`,
    caption: `Instagram ${index}`,
    displayUrl: "https://scontent.cdninstagram.com/post.jpg",
    timestamp: 1700000000 + index,
  }));
  const instagram = normalizeInstagramPosts({ latestPosts: instagramPosts });
  assert.equal(instagram.length, 3);
  assert.equal(instagram[0].url, "https://www.instagram.com/p/post0/");
  assert.equal(instagram[0].thumbnail_url, instagramPosts[0].displayUrl);
  assert.equal(instagram[0].published_at, "2023-11-14T22:13:20.000Z");

  const tiktokPosts = Array.from({ length: 4 }, (_, index) => ({
    id: String(index + 1),
    text: `TikTok ${index}`,
    createTime: 1700000000 + index,
    videoMeta: { coverUrl: "https://p16-sign.tiktokcdn.com/cover.jpg" },
  }));
  const tiktok = normalizeTikTokPosts(tiktokPosts, "sample");
  assert.equal(tiktok.length, 3);
  assert.equal(
    tiktok[0].url,
    "https://www.tiktok.com/@sample/video/1",
  );
  assert.equal(tiktok[0].published_at, "2023-11-14T22:13:20.000Z");
  assert.equal(
    normalizeTikTokPosts(
      [{ id: "1", webVideoUrl: "https://attacker.example/post" }],
      "sample",
    )[0].url,
    "https://www.tiktok.com/@sample/video/1",
  );
});
test("Instagram Reels and TikTok videos preserve available details without fabricated stats", () => {
  assert.deepEqual(normalizeInstagramVideos({ latestPosts: [] }), []);
  const instagram = normalizeInstagramVideos({
    latestPosts: [
      {
        id: "image-id",
        type: "Image",
        shortCode: "image",
        url: "https://www.instagram.com/p/image/",
      },
      {
        id: "reel-id",
        type: "Video",
        shortCode: "reel-code",
        url: "https://www.instagram.com/reel/reel-code/",
        displayUrl: "https://scontent.cdninstagram.com/reel.jpg",
        caption: "A reel caption",
        likesCount: 123,
        videoViewCount: 456,
        timestamp: "2026-03-10T12:30:00Z",
      },
      {
        id: "reel-with-missing-metrics",
        type: "Reel",
        shortCode: "reel-two",
        url: "https://www.instagram.com/reel/reel-two/",
        caption: "",
      },
    ],
  });
  assert.equal(instagram.length, 2);
  assert.equal(instagram[0].video_id, "reel-id");
  assert.equal(instagram[0].likes, "123");
  assert.equal(instagram[0].views, "456");
  assert.equal(instagram[0].caption, "A reel caption");
  assert.equal(instagram[1].caption, null);
  assert.equal(instagram[1].likes, null);
  assert.equal(instagram[1].views, null);

  const tiktok = normalizeTikTokVideos(
    [{
      id: "video-id",
      webVideoUrl: "https://www.tiktok.com/@sample/video/video-id",
      videoMeta: { coverUrl: "https://p16-sign.tiktokcdn.com/video.jpg" },
      text: "A video caption",
      diggCount: 77,
      playCount: 900,
      createTimeISO: "2026-03-11T12:30:00Z",
    }],
    "sample",
  );
  assert.equal(tiktok[0].video_id, "video-id");
  assert.equal(tiktok[0].video_url, "https://www.tiktok.com/@sample/video/video-id");
  assert.equal(tiktok[0].likes, "77");
  assert.equal(tiktok[0].views, "900");
  assert.equal(tiktok[0].thumbnail_url, "https://p16-sign.tiktokcdn.com/video.jpg");
});
test("video persistence upserts by provider ID and records refresh attempts", async () => {
  const statements = [];
  const db = {
    async execute(sql, args) {
      statements.push({ sql, args });
      return [{ affectedRows: 1 }, []];
    },
  };
  await upsertVideos("7", [], db);
  assert.equal(statements.length, 0);

  await upsertVideos("7", [{
    platform: "instagram",
    video_id: "reel-code",
    video_url: "https://www.instagram.com/reel/reel-code/",
    thumbnail_url: null,
    caption: null,
    views: null,
    likes: "5",
    published_at: "2026-03-10T12:30:00.000Z",
  }], db);
  assert.match(statements[0].sql, /\(influencer_id,platform,video_id,video_url,/);
  assert.doesNotMatch(statements[0].sql, /source_url/);
  assert.match(statements[0].sql, /ON DUPLICATE KEY UPDATE/);
  assert.match(statements[0].sql, /COALESCE\(VALUES\(views\),views\)/);
  assert.equal(statements[0].args[2], "reel-code");
  assert.equal(statements[0].args[8], "2026-03-10 12:30:00");

  await markVideoSync(
    "7",
    "instagram",
    "https://www.instagram.com/sample/",
    null,
    db,
  );
  assert.match(statements[1].sql, /last_attempted_at=UTC_TIMESTAMP\(\)/);
  assert.match(statements[1].sql, /last_error=VALUES\(last_error\)/);
  assert.equal(statements[1].args[2], "https://www.instagram.com/sample/");
  assert.equal(statements[1].args[3], null);
});
test("social account persistence returns the provider display name field", async () => {
  const statements = [];
  const db = {
    async execute(sql, args) {
      statements.push({ sql, args });
      return [{ affectedRows: 1 }, []];
    },
  };
  await insertAccount("7", {
    provider: "instagram",
    name: "Example Creator",
    source: "api",
  }, db);
  assert.match(statements[0].sql, /handle,display_name,profile_url/);
  assert.equal(statements[0].args[4], "Example Creator");
});
test("YouTube work lookup fetches and returns the three newest uploads", async (t) => {
  const previousFetch = globalThis.fetch;
  const previousKey = process.env.YOUTUBE_API_KEY;
  t.after(() => {
    globalThis.fetch = previousFetch;
    if (previousKey === undefined) delete process.env.YOUTUBE_API_KEY;
    else process.env.YOUTUBE_API_KEY = previousKey;
  });
  process.env.YOUTUBE_API_KEY = "test-key";
  const requests = [];
  globalThis.fetch = async (url) => {
    const parsed = new URL(url);
    requests.push(parsed);
    if (parsed.pathname.endsWith("/channels"))
      return new Response(JSON.stringify({
        items: [{
          contentDetails: { relatedPlaylists: { uploads: "uploads-id" } },
        }],
      }));
    return new Response(JSON.stringify({
      items: Array.from({ length: 3 }, (_, index) => ({
        contentDetails: {
          videoId: `video${index}`,
          videoPublishedAt: `2026-01-0${index + 1}T00:00:00Z`,
        },
        snippet: {
          title: `Video ${index}`,
          thumbnails: { high: { url: "https://i.ytimg.com/vi/video/default.jpg" } },
        },
      })),
    }));
  };
  const videos = await fetchRecentYoutubeVideos(
    "https://www.youtube.com/channel/UCX6OQ3DkcsbYNE6H8uQQuVA",
  );
  assert.equal(videos.length, 3);
  assert.equal(videos[0].url, "https://www.youtube.com/watch?v=video0");
  assert.equal(videos[0].thumbnail_url, "https://i.ytimg.com/vi/video/default.jpg");
  assert.equal(requests[1].searchParams.get("maxResults"), "3");
  assert.equal(requests.every((url) => url.searchParams.get("key") === "test-key"), true);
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
