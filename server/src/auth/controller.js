import * as repo from './repository.js';
import * as schemas from './schema.js';
import bcrypt from 'bcryptjs';
import { transaction } from '../config/database.js';
import { publicUser } from '../utils/domain.js';
import { wrap, fail, ok } from '../shared/http.js';
import { cookie, opts, digest, startSession, issueToken } from './service.js';
import { notifyAdmins } from '../socket/index.js';
export const register = wrap(async (req, res) => {
  const b = schemas.controllerInput1.parse(req.body);
  const passwordHash = await bcrypt.hash(b.password, 12);
  const u = await transaction(async db => {
    const r = await repo.controllerQuery1(
      [b.name, b.email, passwordHash, b.role, b.gender],
      db,
    );
    const user = await repo.controllerQuery2([r.insertId], db);
    await notifyAdmins(
      db,
      'account',
      `New ${b.role.replaceAll('_', ' ')} registration from ${user.name} is awaiting admin review.`,
      user.id,
    );
    return user;
  });
  await startSession(res, u);
  req.app.get('io')?.to('admin').emit('admin:changed');
  let mailError = false;
  try {
    await issueToken(u, 'verify');
  } catch {
    mailError = true;
  }
  ok(res, {
    user: publicUser(u),
    mailError
  }, 201);
});
export const login = wrap(async (req, res) => {
  const b = schemas.controllerInput2.parse(req.body);
  const u = await repo.controllerQuery3([b.email]);
  if (!u || !u.active || !(await bcrypt.compare(b.password, u.password_hash))) fail(401, 'Invalid email or password.');
  await startSession(res, u);
  ok(res, {
    user: publicUser(u)
  });
});
export const me = wrap(async (req, res) => ok(res, publicUser(req.user)));
export const logout = wrap(async (req, res) => {
  await repo.controllerQuery4([req.user.session_id]);
  res.clearCookie(cookie, opts);
  req.app.get('io')?.in('session:' + req.user.session_id).disconnectSockets(true);
  ok(res, true);
});
export const changePassword = wrap(async (req, res) => {
  const b = schemas.controllerInput6.parse(req.body);
  const sessions = await transaction(async c => {
    const user = await repo.controllerQuery13([req.user.id], c);
    if (!user) fail(404, 'User not found.');
    if (!(await bcrypt.compare(b.currentPassword, user.password_hash)))
      fail(400, 'Current password is incorrect.');
    if (await bcrypt.compare(b.newPassword, user.password_hash))
      fail(400, 'Choose a password different from your current password.');
    const hash = await bcrypt.hash(b.newPassword, 12);
    const otherSessions = await repo.controllerQuery15(
      [req.user.id, req.user.session_id],
      c
    );
    await repo.controllerQuery14([hash, req.user.id], c);
    await repo.controllerQuery16([req.user.id, req.user.session_id], c);
    await repo.controllerQuery17([req.user.id], c);
    return otherSessions;
  });
  for (const session of sessions)
    req.app.get('io')?.in('session:' + session.id).disconnectSockets(true);
  ok(res, true);
});
export const resend = wrap(async (req, res) => {
  if (req.user.email_verified_at) return ok(res, {});
  await issueToken(req.user, 'verify');
  ok(res, { sent: true });
});
export const verify = wrap(async (req, res) => {
  const {
    token
  } = schemas.controllerInput3.parse(req.body);
  await transaction(async c => {
    const t = await repo.controllerQuery5([digest(token)], c);
    if (!t) fail(400, 'Invalid or expired verification link.');
    await repo.controllerQuery6([t.user_id], c);
    await repo.controllerQuery7([digest(token)], c);
  });
  ok(res, true);
});
export const forgot = wrap(async (req, res) => {
  const b = schemas.controllerInput4.parse(req.body);
  const u = await repo.controllerQuery8([b.email]);
  if (u) {
    try {
      const link = await issueToken(u, 'reset');
      if (link) console.log('Development reset link:', link);
    } catch {
      console.error('Password reset email failed');
    }
  }
  ok(res, true);
});
export const reset = wrap(async (req, res) => {
  const b = schemas.controllerInput5.parse(req.body);
  const hash = await bcrypt.hash(b.password, 12);
  const uid = await transaction(async c => {
    const t = await repo.controllerQuery9([digest(b.token)], c);
    if (!t) fail(400, 'Invalid or expired reset link.');
    await repo.controllerQuery10([hash, t.user_id], c);
    await repo.controllerQuery11([digest(b.token)], c);
    await repo.controllerQuery12([t.user_id], c);
    return t.user_id;
  });
  req.app.get('io')?.in('user:' + uid).disconnectSockets(true);
  res.clearCookie(cookie, opts);
  ok(res, true);
});
