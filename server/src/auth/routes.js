import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { requireAuth } from './middleware.js';
import * as controller from './controller.js';
export const auth = Router();
const limited = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many attempts. Try again later.'
  }
});
auth.post('/register', limited, controller.register);
auth.post('/login', limited, controller.login);
auth.get('/me', requireAuth, controller.me);
auth.post('/logout', requireAuth, controller.logout);
auth.post('/change-password', limited, requireAuth, controller.changePassword);
auth.post('/resend', limited, requireAuth, controller.resend);
auth.post('/verify', limited, controller.verify);
auth.post('/forgot', limited, controller.forgot);
auth.post('/reset', limited, controller.reset);
