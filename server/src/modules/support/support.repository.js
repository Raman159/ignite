import { rows, one } from "../../config/database.js";
export const listSupportQuery1 = (sql, args = [], db) => rows(sql, args, db);
export const createSupportQuery1 = (args = [], db) =>
  rows(
    "INSERT INTO support_tickets(user_id,subject,message) VALUES(?,?,?)",
    args,
    db,
  );
export const updateSupportQuery1 = (args = [], db) =>
  one("SELECT * FROM support_tickets WHERE id=? FOR UPDATE", args, db);
export const updateSupportQuery2 = (args = [], db) =>
  rows("UPDATE support_tickets SET status=? WHERE id=?", args, db);
