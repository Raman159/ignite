import { Server } from "socket.io";
import { parse } from "cookie";
import { sessionUser } from "../auth/service.js";
import { config } from "../config/env.js";
import { canUse, adminRole, isParticipant } from "../utils/domain.js";
import { one, rows } from "../config/database.js";
import { id } from "../shared/http.js";
export const userRoom = (id) => "user:" + id;
export function attachRealtime(server) {
  const io = new Server(server, {
    cors: {
      origin: config.origin,
      credentials: true,
    },
    allowRequest: (req, cb) =>
      cb(null, !req.headers.origin || req.headers.origin === config.origin),
    maxHttpBufferSize: 16000,
  });
  io.use(async (socket, next) => {
    try {
      const u = await sessionUser(
        parse(socket.handshake.headers.cookie || "").ignite_session,
      );
      if (!u || !canUse(u)) return next(new Error("Unauthorized"));
      socket.data.user = u;
      next();
    } catch {
      next(new Error("Connection failed"));
    }
  });
  io.on("connection", (socket) => {
    const u = socket.data.user;
    socket.join(userRoom(u.id));
    socket.join("session:" + u.session_id);
    if (adminRole(u.role)) socket.join("admin");
    if (u.role === "company") socket.join("company");
    let last = 0;
    const timer = setInterval(async () => {
      try {
        const fresh = await sessionUser(
          parse(socket.handshake.headers.cookie || "").ignite_session,
        );
        if (!canUse(fresh)) socket.disconnect(true);
      } catch {
        socket.disconnect(true);
      }
    }, 30000);
    socket.on("typing", async (payload) => {
      try {
        if (Date.now() - last < 300) return;
        last = Date.now();
        const cid = id.parse(payload?.conversationId);
        const c = await one("SELECT * FROM conversations WHERE id=?", [cid]);
        if (!isParticipant(c, u.id)) return;
        const other =
          String(c.brand_id) === String(u.id) ? c.creator_id : c.brand_id;
        io.to(userRoom(other)).emit("typing", {
          conversationId: cid,
          typing: payload.typing === true,
        });
      } catch {}
    });
    socket.on("disconnect", () => clearInterval(timer));
  });
  return io;
}
export async function notify(db, userId, type, body, entityId = null) {
  const r = await rows(
    "INSERT INTO notifications(user_id,type,body,entity_id) VALUES(?,?,?,?)",
    [userId, type, body, entityId],
    db,
  );
  return String(r.insertId);
}
export const emitUser = (req, uid, event, data) =>
  req.app.get("io").to(userRoom(uid)).emit(event, data);
export const emitAdmin = (req, event = "admin:changed") =>
  req.app.get("io").to("admin").emit(event);
