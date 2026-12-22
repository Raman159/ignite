import { rows } from "../../config/database.js";
export const listNotificationsQuery1 = (args = [], db) =>
  rows(
    "SELECT * FROM notifications WHERE user_id=? ORDER BY id DESC LIMIT 100",
    args,
    db,
  );
export const unreadNotificationsQuery1 = (args = [], db) =>
  rows(
    "SELECT COUNT(*) count FROM notifications WHERE user_id=? AND read_at IS NULL",
    args,
    db,
  );
export const markNotificationsReadQuery1 = (args = [], db) =>
  rows(
    "UPDATE notifications SET read_at=UTC_TIMESTAMP() WHERE user_id=? AND read_at IS NULL",
    args,
    db,
  );
