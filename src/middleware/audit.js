export function auditMiddleware(models) {
  return async (req, res, next) => {
    const requestId = req.header("X-Request-Id") || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    res.setHeader("X-Request-Id", requestId);

    res.on("finish", () => {
      if (!["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) return;
      const payload = JSON.stringify({
        method: req.method,
        path: req.originalUrl,
        body: req.body || {}
      });
      void models.AuditLog.create({
        requestId,
        actor: req.header("X-Actor") || "system",
        action: req.method,
        resource: req.originalUrl,
        statusCode: res.statusCode,
        payload
      });
    });

    next();
  };
}
