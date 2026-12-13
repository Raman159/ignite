import { rows, one } from "../../config/database.js";
export const listQuotesQuery1 = (args = [], db) =>
  rows(
    "SELECT q.*,b.name brand_name,c.name creator_name FROM quote_requests q JOIN users b ON b.id=q.brand_id JOIN users c ON c.id=q.creator_id WHERE q.brand_id=? OR q.creator_id=? ORDER BY q.id DESC LIMIT 100",
    args,
    db,
  );
export const createQuoteQuery1 = (args = [], db) =>
  rows(
    "INSERT INTO quote_requests(brand_id,creator_id,message) VALUES(?,?,?)",
    args,
    db,
  );
export const answerQuoteQuery1 = (args = [], db) =>
  one(
    "SELECT * FROM quote_requests WHERE id=? AND creator_id=? FOR UPDATE",
    args,
    db,
  );
export const answerQuoteQuery2 = (args = [], db) =>
  rows("UPDATE quote_requests SET status=? WHERE id=?", args, db);
