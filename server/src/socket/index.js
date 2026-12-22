import { Server } from "socket.io";
import { parse } from "cookie";
import nodemailer from "nodemailer";
import { sessionUser } from "../auth/service.js";
import { config } from "../config/env.js";
import { canUse, adminRole, isParticipant } from "../utils/domain.js";
import { one, rows } from "../config/database.js";
import { id } from "../shared/http.js";
export const userRoom = (id) => "user:" + id;
let mailTransport;

async function emailNotification(to, type, body) {
  if (!config.smtp.host) {
    console.warn("[notifications] SMTP is not configured; email was not sent.");
    return;
  }
  try {
    if (!mailTransport) {
      mailTransport = nodemailer.createTransport({
        host: config.smtp.host,
        port: config.smtp.port,
        secure: config.smtp.port === 465,
        requireTLS: config.smtp.port !== 465,
        auth: config.smtp.user
          ? { user: config.smtp.user, pass: config.smtp.pass }
          : undefined,
      });
    }
    await mailTransport.sendMail({
      from: config.smtp.from,
      to,
      subject: `Ignite ${type} notification`,
      text: `${body}\n\nView your notifications: ${config.origin}/app/notifications`,
    });
  } catch (error) {
    console.error("[notifications] Email delivery failed:", error);
  }
}

export function attachRealtime(server) {
  const io = new Server(server, {
    cors: {
      origin: config.corsOrigins,
      credentials: true,
    },
    allowRequest: (req, cb) =>
      cb(
        null,
        !req.headers.origin || config.corsOrigins.includes(req.headers.origin),
      ),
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
  const recipient = await one("SELECT email FROM users WHERE id=?", [userId], db);
  if (recipient?.email) void emailNotification(recipient.email, type, body);
  return String(r.insertId);
}
export async function notifyAdmins(db, type, body, entityId = null) {
  const admins = await rows(
    "SELECT id FROM users WHERE role IN ('admin','super_admin') AND active=1",
    [],
    db,
  );
  for (const admin of admins) await notify(db, admin.id, type, body, entityId);
}
export const emitUser = (req, uid, event, data) =>
  req.app.get("io").to(userRoom(uid)).emit(event, data);
export const emitAdmin = (req, event = "admin:changed") =>
  req.app.get("io").to("admin").emit(event);
