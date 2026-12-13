import { rows } from "../../config/database.js";
export const dashboardStatsQuery1 = (sql, args = [], db) => rows(sql, args, db);
