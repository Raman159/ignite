import { rows, one } from "../../config/database.js";
export const listConversationsQuery1 = (args = [], db) =>
  rows(
    `SELECT c.*,CASE WHEN c.brand_id=? THEN cr.name ELSE b.name END peer_name,(SELECT body FROM messages WHERE conversation_id=c.id ORDER BY id DESC LIMIT 1) last_message,(SELECT COUNT(*) FROM messages WHERE conversation_id=c.id AND sender_id<>? AND read_at IS NULL) unread FROM conversations c JOIN users b ON b.id=c.brand_id JOIN users cr ON cr.id=c.creator_id WHERE c.brand_id=? OR c.creator_id=? ORDER BY (SELECT MAX(id) FROM messages WHERE conversation_id=c.id) DESC,c.id DESC LIMIT 100`,
    args,
    db,
  );
export const createConversationQuery1 = (args = [], db) =>
  rows(
    "INSERT INTO conversations(brand_id,creator_id) VALUES(?,?) ON DUPLICATE KEY UPDATE id=id",
    args,
    db,
  );
export const createConversationQuery2 = (args = [], db) =>
  one(
    "SELECT * FROM conversations WHERE brand_id=? AND creator_id=?",
    args,
    db,
  );
export const listMessagesQuery1 = (sql, args = [], db) => rows(sql, args, db);
export const sendMessageQuery1 = (args = [], db) =>
  one(
    "SELECT active,approved_at,email_verified_at FROM users WHERE id=?",
    args,
    db,
  );
export const sendMessageQuery2 = (args = [], db) =>
  rows(
    "INSERT INTO messages(conversation_id,sender_id,client_id,body) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE id=id",
    args,
    db,
  );
export const sendMessageQuery3 = (args = [], db) =>
  one("SELECT * FROM messages WHERE sender_id=? AND client_id=?", args, db);
export const markMessagesReadQuery1 = (args = [], db) =>
  rows(
    "UPDATE messages SET read_at=UTC_TIMESTAMP() WHERE conversation_id=? AND sender_id<>? AND id<=? AND read_at IS NULL",
    args,
    db,
  );
