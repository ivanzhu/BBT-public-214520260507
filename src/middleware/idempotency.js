const store = new Map();
const TTL_MS = 24 * 60 * 60 * 1000;

export function idempotencyMiddleware(req, res, next) {
  if (!["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
    return next();
  }

  const key = req.header("Idempotency-Key");
  if (!key) return next();

  const entry = store.get(key);
  const fingerprint = `${req.method}:${req.originalUrl}:${JSON.stringify(req.body || {})}`;
  const now = Date.now();

  if (entry && now - entry.createdAt < TTL_MS && entry.fingerprint === fingerprint) {
    res.status(entry.statusCode).json(entry.body);
    return;
  }

  const originalJson = res.json.bind(res);
  res.json = (body) => {
    store.set(key, { createdAt: now, fingerprint, statusCode: res.statusCode, body });
    return originalJson(body);
  };

  next();
}
