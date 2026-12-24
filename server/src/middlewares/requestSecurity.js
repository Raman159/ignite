import {config} from '../config/env.js';
function safePath(path) {
  return path.replace(/(\/public\/form\/(?:register|edit)\/)[^/]+/g, "$1[redacted]");
}

function logBlockedRequest(req, reason) {
  console.warn("[security] Request blocked", {
    method: req.method,
    path: safePath(req.path),
    origin: req.get("origin") || null,
    reason,
  });
}

export function requestSecurity(req,res,next) {
    res.set('Cache-Control', 'no-store');
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    if (!config.corsOrigins.includes(req.get('origin'))) {
      logBlockedRequest(req, "origin_not_allowed");
      return res.status(403).json({ error: "Request origin is not allowed." });
    }
    if (req.get('x-ignite-request') !== '1') {
      logBlockedRequest(req, "request_validation_header_missing");
      return res.status(403).json({ error: "Request validation header is missing or invalid." });
    }
    next();
  }
