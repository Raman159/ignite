import test from "node:test";
import assert from "node:assert/strict";
import {
  extractFacebookNumericId,
  normalizeFacebookUrl,
} from "../src/modules/influencers/apify.js";

test("normalizes username and fb.com Facebook URLs", () => {
  assert.equal(
    normalizeFacebookUrl("https://www.facebook.com/abhinav.bajracharya.505"),
    "https://www.facebook.com/abhinav.bajracharya.505",
  );
  assert.equal(
    normalizeFacebookUrl("https://fb.com/abhinav.bajracharya.505"),
    "https://www.facebook.com/abhinav.bajracharya.505",
  );
});

test("extracts numeric IDs from profile.php URLs", () => {
  const url = "https://www.facebook.com/profile.php?id=61578367886767";
  assert.equal(normalizeFacebookUrl(url), url);
  assert.equal(extractFacebookNumericId(url), "61578367886767");
});

test("normalizes people and pages URLs", () => {
  assert.equal(
    normalizeFacebookUrl(
      "https://www.facebook.com/people/Manjil-Dhakal/61584204341333/",
    ),
    "https://www.facebook.com/people/Manjil-Dhakal/61584204341333/",
  );
  assert.equal(
    normalizeFacebookUrl("https://www.facebook.com/pages/page-name/123456789"),
    "https://www.facebook.com/pages/page-name/123456789/",
  );
  assert.equal(
    extractFacebookNumericId("https://www.facebook.com/pages/page-name/123456789"),
    "123456789",
  );
});
