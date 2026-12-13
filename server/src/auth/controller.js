import * as repo from './repository.js';
import * as schemas from './schema.js';
import bcrypt from 'bcryptjs';
import { transaction } from '../config/database.js';
import { publicUser } from '../utils/domain.js';
import { wrap, fail, ok } from '../shared/http.js';
import { cookie, opts, digest, startSession, issueToken } from './service.js';
export const register = wrap(async (req, res) => {
  const b = schemas.controllerInput1.parse(req.body);
  const r = await repo.controllerQuery1([b.name, b.email, await bcrypt.hash(b.password, 12), b.role]);
  const u = await repo.controllerQuery2([r.insertId]);
  await startSession(res, u);
  req.app.get('io')?.to('admin').emit('admin:changed');
  let devLink,
    mailError = false;
  try {
    devLink = await issueToken(u, 'verify');
  } catch {
    mailError = true;
  }
  ok(res, {
    user: publicUser(u),
    devLink,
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
export const resend = wrap(async (req, res) => {
  if (req.user.email_verified_at) return ok(res, {});
  ok(res, {
    devLink: await issueToken(req.user, 'verify')
  });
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
