import { rows } from "../../config/database.js";
export const listIndustriesQuery1 = (args = [], db) =>
  rows("SELECT * FROM industries ORDER BY name", args, db);
