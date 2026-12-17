import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { HttpStatus } from '../constants/httpStatusCodes.js';
import { ErrorCode } from '../constants/errorCodes.js';

/**
 * Standard rate limiter for general API routes
 */
export const apiLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    return ApiResponse.error(res, {
      statusCode: HttpStatus.TOO_MANY_REQUESTS,
      errorCode: ErrorCode.RATE_LIMIT_EXCEEDED,
      message: 'Too many requests from this IP. Please try again after 15 minutes.',
    });
  },
});

/**
 * Stricter rate limiter for authentication/sensitive routes
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 15, // 15 attempts
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    return ApiResponse.error(res, {
      statusCode: HttpStatus.TOO_MANY_REQUESTS,
      errorCode: ErrorCode.RATE_LIMIT_EXCEEDED,
      message: 'Too many authentication attempts. Please try again later.',
    });
  },
});
