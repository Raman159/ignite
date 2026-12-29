import { rows, one } from "../../config/database.js";
let genderColumnResolved;
export const genderColumnExists = async () => {
  if (genderColumnResolved !== undefined) return genderColumnResolved;
  const result = await one(
    "SELECT COUNT(*) AS n FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'gender'",
  );
  genderColumnResolved = Number(result.n) > 0;
  return genderColumnResolved;
};
export const listUsersQuery1 = (sql, args = [], db) => rows(sql, args, db);
export const listUsersQuery2 = (sql, args = [], db) => one(sql, args, db);
export const updateUserQuery1 = (args = [], db) =>
  one(
    "SELECT * FROM users WHERE id=? AND (role IN ('company','ugc_creator') OR (role='admin' AND ?=1)) FOR UPDATE",
    args,
    db,
  );
export const updateUserQuery2 = (args = [], db) =>
  rows(
    "UPDATE users SET approved_at=IF(?,COALESCE(approved_at,UTC_TIMESTAMP()),NULL),active=? WHERE id=?",
    args,
    db,
  );
export const updateUserQuery3 = (args = [], db) =>
  rows("DELETE FROM sessions WHERE user_id=?", args, db);
export const deleteCreatorQuery1 = (args = [], db) =>
  one("SELECT id,role FROM users WHERE id=? FOR UPDATE", args, db);
export const deleteCreatorQuery2 = (args = [], db) =>
  rows("DELETE FROM users WHERE id=? AND role='ugc_creator'", args, db);
