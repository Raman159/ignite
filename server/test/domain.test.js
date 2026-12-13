import test from "node:test";
import assert from "node:assert/strict";
import {
  adminRole,
  canUse,
  canTransition,
  isParticipant,
  publicUser,
  sameId,
} from "../src/utils/domain.js";
test("role authorization distinguishes ordinary users", () => {
  assert.equal(adminRole("admin"), true);
  assert.equal(adminRole("super_admin"), true);
  assert.equal(adminRole("company"), false);
  assert.equal(adminRole("ugc_creator"), false);
});
test("accounts require verification and approval", () => {
  const u = {
    active: 1,
    role: "ugc_creator",
    email_verified_at: "now",
    approved_at: "now",
  };
  assert.equal(canUse(u), true);
  for (const k of ["active", "email_verified_at", "approved_at"])
    assert.equal(canUse({ ...u, [k]: null }), false);
  assert.equal(canUse({ ...u, role: "admin", approved_at: null }), true);
});
test("campaign state machine rejects terminal or skipped states", () => {
  assert.equal(canTransition("draft", "published"), true);
  assert.equal(canTransition("draft", "completed"), false);
  assert.equal(canTransition("published", "in_progress"), true);
  assert.equal(canTransition("completed", "published"), false);
});
test("conversation membership and bigint strings", () => {
  const c = { brand_id: "9007199254740999", creator_id: "2" };
  assert.equal(isParticipant(c, "9007199254740999"), true);
  assert.equal(isParticipant(c, 2), true);
  assert.equal(isParticipant(c, "9007199254740998"), false);
  assert.equal(isParticipant(null, 2), false);
  assert.equal(sameId(5, "5"), true);
});
test("public user excludes password and session secrets", () => {
  const u = publicUser({
    id: 1,
    password_hash: "secret",
    session_id: "token",
    active: 1,
    name: "Test",
    role: "company",
  });
  assert.equal(u.id, "1");
  assert.equal("password_hash" in u, false);
  assert.equal("session_id" in u, false);
});
