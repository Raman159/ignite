import { ZodError, z } from "zod";
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
export const fail = (status, message) => {
  throw new HttpError(status, message);
};
export const wrap = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
export const id = z.coerce.string().regex(/^[1-9][0-9]{0,19}$/);
export const text = (max = 2000) => z.string().trim().min(1).max(max);
export const password = z
  .string()
  .min(8)
  .max(72)
  .refine((s) => Buffer.byteLength(s) <= 72, "Password exceeds 72 bytes");
export const ok = (res, data, status = 200) =>
  res.status(status).json({
    data,
  });
const redact = (value) => String(value ?? "")
  .replace(/([?&](?:token|api[_-]?key|secret|password)=)[^&\s]+/gi, "$1[REDACTED]")
  .replace(/\bBearer\s+[^\s,;]+/gi, "Bearer [REDACTED]")
  .replace(/(APIFY_API_TOKEN\s*[:=]\s*)[^\s,;]+/gi, "$1[REDACTED]")
  .replace(/(["']?(?:api[_-]?key|token|secret|password)["']?\s*[:=]\s*["']?)[^"'`,}\s]+/gi, "$1[REDACTED]");
export function errorHandler(err, req, res, next) {
  if (err instanceof ZodError)
    return res.status(400).json({
      error: err.issues
        .map((x) => x.path.join(".") + ": " + x.message)
        .join("; "),
    });
  if (err.code === "ER_DUP_ENTRY")
    return res.status(409).json({
      error: "This record already exists.",
    });
  if (err instanceof HttpError)
    return res.status(err.status).json({
      error: err.message,
    });
  if (err.status === 400)
    return res.status(400).json({
      error: "Invalid request",
    });
  console.error("[http] Request failed", {
    method: req.method,
    path: req.path,
    errorName: err.name || "Error",
    message: redact(err.message),
    stack: redact(err.stack),
  });
  res.status(500).json({
    error: "Internal server error",
  });
}
