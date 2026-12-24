import { rows, one } from "../../config/database.js";
export const updateProfileQuery1 = (args = [], db) =>
  rows(
    "UPDATE users SET name=?,phone=?,gender=?,bio=?,province=?,district=? WHERE id=?",
    args,
    db,
  );
export const updateProfileQuery2 = (args = [], db) =>
  rows("DELETE FROM user_industries WHERE user_id=?", args, db);
export const updateProfileQuery3 = (args = [], db) =>
  rows(
    "INSERT INTO user_industries(user_id,industry_id) VALUES(?,?)",
    args,
    db,
  );
export const updateProfileQuery4 = (args = [], db) =>
  one("SELECT * FROM users WHERE id=?", args, db);
export const profileIndustriesQuery1 = (args = [], db) =>
  rows("SELECT industry_id FROM user_industries WHERE user_id=?", args, db);
