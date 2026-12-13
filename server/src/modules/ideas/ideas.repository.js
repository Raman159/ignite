import { rows } from "../../config/database.js";
export const listIdeasQuery1 = (sql, args = [], db) => rows(sql, args, db);
export const createIdeaQuery1 = (args = [], db) =>
  rows("INSERT INTO ideas(user_id,body) VALUES(?,?)", args, db);
