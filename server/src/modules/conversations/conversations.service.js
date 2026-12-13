import { z } from "zod";
import { transaction, one } from "../../config/database.js";
import { isParticipant, sameId } from "../../utils/domain.js";
import { id, fail } from "../../shared/http.js";
import { notify, emitUser } from "../../socket/index.js";
import { ensureCreator } from "../creators/eligibility.js";
import * as repo from "./conversations.repository.js";
import * as schemas from "./conversations.schema.js";
const body = (req, schema) => schema.parse(req.body);
const param = (req) => id.parse(req.params.id);
const pageSchema = z.coerce.number().int().min(1).max(10000).default(1);
const page = (req) => pageSchema.parse(req.query.page);
const reply = (data, status = 200) => ({
  data,
  status,
});
async function conversation(req, db) {
  const c = await one(
    "SELECT * FROM conversations WHERE id=?",
    [param(req)],
    db,
  );
  if (!isParticipant(c, req.user.id)) fail(404, "Conversation not found.");
  return c;
}
export async function listConversations(req) {
  return reply(await repo.listConversationsQuery1(Array(4).fill(req.user.id)));
}
export async function createConversation(req) {
  const { creatorId } = body(req, schemas.createConversationBody);
  await ensureCreator(creatorId);
  await repo.createConversationQuery1([req.user.id, creatorId]);
  const c = await repo.createConversationQuery2([req.user.id, creatorId]);
  emitUser(req, creatorId, "conversation:changed", {
    id: c.id,
  });
  return reply(c, 201);
}
export async function listMessages(req) {
  const c = await conversation(req);
  const before = req.query.before ? id.parse(req.query.before) : null;
  const data = await repo.listMessagesQuery1(
    "SELECT * FROM messages WHERE conversation_id=? " +
      (before ? "AND id<? " : "") +
      "ORDER BY id DESC LIMIT 50",
    [c.id, ...(before ? [before] : [])],
  );
  return reply(data.reverse());
}
export async function sendMessage(req) {
  const b = body(req, schemas.sendMessageBody);
  const result = await transaction(async (db) => {
    const c = await conversation(req, db);
    const other = sameId(c.brand_id, req.user.id) ? c.creator_id : c.brand_id;
    const peer = await repo.sendMessageQuery1([other], db);
    if (!peer?.active || !peer.approved_at || !peer.email_verified_at)
      fail(403, "Recipient unavailable.");
    const r = await repo.sendMessageQuery2(
      [c.id, req.user.id, b.clientId, b.body],
      db,
    );
    const m = await repo.sendMessageQuery3([req.user.id, b.clientId], db);
    if (!sameId(m.conversation_id, c.id) || m.body !== b.body)
      fail(409, "Message identifier already used.");
    if (r.affectedRows === 1 && r.insertId)
      await notify(
        db,
        other,
        "message",
        "New message from " + req.user.name,
        c.id,
      );
    return {
      m,
      other,
    };
  });
  for (const uid of [req.user.id, result.other])
    emitUser(req, uid, "message:new", result.m);
  emitUser(req, result.other, "notification:new", {});
  return reply(result.m, 201);
}
export async function markMessagesRead(req) {
  const c = await conversation(req);
  const { throughId } = body(req, schemas.markMessagesReadBody);
  await repo.markMessagesReadQuery1([c.id, req.user.id, throughId]);
  for (const uid of [c.brand_id, c.creator_id])
    emitUser(req, uid, "message:read", {
      conversationId: c.id,
    });
  return reply(true);
}
