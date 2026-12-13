import { one } from "../../config/database.js";
import { fail } from "../../shared/http.js";
export async function ensureCreator(uid, db) {
  const u = await one(
    "SELECT id,name FROM users WHERE id=? AND role='ugc_creator' AND active=1 AND approved_at IS NOT NULL AND email_verified_at IS NOT NULL",
    [uid],
    db,
  );
  if (!u) fail(404, "Creator unavailable.");
  return u;
}
