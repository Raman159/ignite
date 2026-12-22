import {config} from '../config/env.js';
export function requestSecurity(req,res,next) {
    res.set('Cache-Control', 'no-store');
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && (!config.corsOrigins.includes(req.get('origin')) || req.get('x-ignite-request') !== '1')) return res.status(403).json({
      error: 'Invalid request origin.'
    });
    next();
  }
