import { ZodError } from 'zod';
import { ApiError } from '../utils/apiError.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { HttpStatus } from '../constants/httpStatusCodes.js';
import { ErrorCode } from '../constants/errorCodes.js';
import { logger } from '../config/logger.js';
import { env } from '../config/env.js';

export function errorHandler(err, req, res, _next) {
  const isProduction = env.NODE_ENV === 'production';
  const requestId = req?.id || 'unknown';

  // 1. Handle Zod validation errors
  if (err instanceof ZodError || err?.name === 'ZodError') {
    const issues = err.issues || err.errors || [];
    const formattedErrors = issues.map(issue => ({
      field: Array.isArray(issue.path) ? issue.path.join('.') : String(issue.path),
      message: issue.message,
      rule: issue.code,
    }));

    return ApiResponse.error(res, {
      statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
      errorCode: ErrorCode.VALIDATION_ERROR,
      message: 'Validation failed for one or more fields',
      details: formattedErrors,
    });
  }

  // 2. Handle JSON parse error from express.json()
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return ApiResponse.error(res, {
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: ErrorCode.BAD_REQUEST,
      message: 'Malformed JSON payload in request body',
    });
  }

  // 3. Handle known operational ApiErrors
  if (err instanceof ApiError) {
    if (!err.isOperational) {
      logger.error({ err, requestId }, `Non-operational ApiError: ${err.message}`);
    }

    return ApiResponse.error(res, {
      statusCode: err.statusCode,
      errorCode: err.errorCode,
      message: err.message,
      details: err.details,
    });
  }

  // 4. Handle generic / unhandled unexpected errors
  logger.error(
    {
      err: {
        name: err.name,
        message: err.message,
        stack: isProduction ? undefined : err.stack,
      },
      requestId,
      method: req.method,
      url: req.originalUrl,
    },
    'Unhandled server error encountered'
  );

  return ApiResponse.error(res, {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    errorCode: ErrorCode.INTERNAL_SERVER_ERROR,
    message: isProduction ? 'An unexpected internal server error occurred' : err.message,
    details: isProduction ? null : { stack: err.stack },
  });
}
