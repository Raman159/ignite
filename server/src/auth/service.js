import * as repo from './repository.js';
import jwt from 'jsonwebtoken';
import { randomUUID, randomBytes, createHash } from 'node:crypto';
import { z } from 'zod';
import nodemailer from 'nodemailer';
import { config } from '../config/env.js';
import { transaction } from '../config/database.js';
import { fail } from '../shared/http.js';
export const cookie = 'ignite_session';
export const opts = {
  httpOnly: true,
  secure: config.production,
  sameSite: 'lax',
  path: '/'
};
export const email = z.string().trim().email().max(254).transform(s => s.toLowerCase());
export const digest = s => createHash('sha256').update(s).digest('hex');
export async function sessionUser(token) {
  if (!token) return null;
  let p;
  try {
    p = jwt.verify(token, config.secret, {
      algorithms: ['HS256'],
      issuer: 'ignite',
      audience: 'ignite-web'
    });
  } catch {
    return null;
  }
  return (await repo.serviceQuery1([p.sid, p.sub])) || null;
}
export async function startSession(res, user) {
  const sid = randomUUID();
  await repo.serviceQuery2([sid, user.id]);
  const token = jwt.sign({
    sid
  }, config.secret, {
    subject: String(user.id),
    algorithm: 'HS256',
    issuer: 'ignite',
    audience: 'ignite-web',
    expiresIn: '12h'
  });
  res.cookie(cookie, token, {
    ...opts,
    maxAge: 12 * 60 * 60 * 1000
  });
}
export async function issueToken(user, purpose) {
  const developmentResetLink = !config.smtp.host &&
    !config.production &&
    purpose === 'reset';
  if (!config.smtp.host && !developmentResetLink)
    fail(503, 'Email delivery is not configured.');
  const raw = randomBytes(32).toString('hex');
  await transaction(async c => {
    await repo.serviceQuery3([user.id], c);
    await repo.serviceQuery4([user.id, purpose], c);
    await repo.serviceQuery5([digest(raw), user.id, purpose], c);
  });
  const url = new URL(purpose === 'verify' ? '/verify-email' : '/reset-password', config.origin);
  url.searchParams.set('token', raw);
  if (developmentResetLink) return url.href;
  const transport = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.port === 465,
    requireTLS: config.smtp.port !== 465,
    auth: config.smtp.user ? {
      user: config.smtp.user,
      pass: config.smtp.pass
    } : undefined
  });
  try {
    await transport.sendMail({
      from: config.smtp.from,
      to: user.email,
      subject: purpose === 'verify' ? 'Verify your Ignite email' : 'Reset your Ignite password',
      text: `Open this link within 60 minutes: ${url.href}`
    });
  } catch (error) {
    if (purpose === 'verify')
      fail(503, 'Verification email could not be sent. Please try again later.');
    throw error;
  }
  return undefined;
}
