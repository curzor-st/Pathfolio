import crypto from 'node:crypto';
import { logger } from '../config/logger.js';

export function requestLogger(req, res, next) {
  const reqId = req.headers['x-request-id'] || crypto.randomUUID();
  req.id = reqId;
  res.setHeader('x-request-id', reqId);

  const startTime = process.hrtime.bigint();

  res.on('finish', () => {
    const endTime = process.hrtime.bigint();
    const durationMs = Number(endTime - startTime) / 1e6;

    const logData = {
      requestId: reqId,
      method: req.method,
      url: req.originalUrl || req.url,
      statusCode: res.statusCode,
      durationMs: Number(durationMs.toFixed(2)),
      ip: req.ip || req.socket.remoteAddress,
      userAgent: req.get('user-agent') || 'unknown',
    };

    if (res.statusCode >= 500) {
      logger.error(logData, 'HTTP Request completed with server error');
    } else if (res.statusCode >= 400) {
      logger.warn(logData, 'HTTP Request completed with client error');
    } else {
      logger.info(logData, 'HTTP Request completed');
    }
  });

  next();
}
