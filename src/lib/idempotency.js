const { IdempotencyRecord } = require('../models');
const { hashBody } = require('./security');

function withIdempotency(handler) {
  return async (req, res, next) => {
    try {
      const idemKey = req.get('Idempotency-Key');
      if (!idemKey) {
        return res.status(400).json({ error: 'Idempotency-Key header required' });
      }

      const routeKey = `${req.method} ${req.baseUrl}${req.path}`;
      const requestHash = hashBody(req.body);
      const existing = await IdempotencyRecord.findOne({
        where: {
          idemKey,
          routeKey,
        },
      });

      if (existing && new Date(existing.expiresAt).getTime() > Date.now()) {
        if (existing.requestHash !== requestHash) {
          return res.status(409).json({ error: 'Idempotency key reuse with different payload' });
        }
        return res.status(existing.statusCode).json(JSON.parse(existing.responseBody));
      }

      const result = await handler(req, res, next);
      const statusCode = result?.status || 200;
      const responseBody = result?.body ?? {};

      await IdempotencyRecord.upsert({
        idemKey,
        routeKey,
        requestHash,
        statusCode,
        responseBody: JSON.stringify(responseBody),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      });

      return res.status(statusCode).json(responseBody);
    } catch (error) {
      return next(error);
    }
  };
}

module.exports = { withIdempotency };
