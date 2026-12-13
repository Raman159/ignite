import { canUse } from '../utils/domain.js';
import { wrap, fail } from '../shared/http.js';
import { cookie, sessionUser } from './service.js';
export const requireAuth = wrap(async (req, res, next) => {
  req.user = await sessionUser(req.cookies[cookie]);
  if (!req.user) fail(401, 'Sign in to continue.');
  next();
});
export const approved = (req, res, next) => {
  if (!canUse(req.user)) return res.status(403).json({
    error: 'Email verification and account approval are required.'
  });
  next();
};
export const requireRole = (...roles) => (req, res, next) => roles.includes(req.user.role) ? next() : res.status(403).json({
  error: 'Access denied.'
});
export const requireAdmin = requireRole('admin', 'super_admin');
