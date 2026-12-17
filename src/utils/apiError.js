import { HttpStatus } from '../constants/httpStatusCodes.js';
import { ErrorCode } from '../constants/errorCodes.js';

export class ApiError extends Error {
  /**
   * @param {number} statusCode
   * @param {string} message
   * @param {string} [errorCode]
   * @param {any} [details=null]
   * @param {boolean} [isOperational=true]
   */
  constructor(
    statusCode = HttpStatus.INTERNAL_SERVER_ERROR,
    message = 'An unexpected error occurred',
    errorCode = ErrorCode.INTERNAL_SERVER_ERROR,
    details = null,
    isOperational = true
  ) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.details = details;
    this.isOperational = isOperational;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class BadRequestError extends ApiError {
  constructor(message = 'Bad Request', details = null, errorCode = ErrorCode.BAD_REQUEST) {
    super(HttpStatus.BAD_REQUEST, message, errorCode, details);
  }
}

export class UnauthorizedError extends ApiError {
  constructor(message = 'Unauthorized access', details = null, errorCode = ErrorCode.UNAUTHORIZED) {
    super(HttpStatus.UNAUTHORIZED, message, errorCode, details);
  }
}

export class ForbiddenError extends ApiError {
  constructor(message = 'Access forbidden', details = null, errorCode = ErrorCode.FORBIDDEN) {
    super(HttpStatus.FORBIDDEN, message, errorCode, details);
  }
}

export class NotFoundError extends ApiError {
  constructor(message = 'Resource not found', details = null, errorCode = ErrorCode.NOT_FOUND) {
    super(HttpStatus.NOT_FOUND, message, errorCode, details);
  }
}

export class ConflictError extends ApiError {
  constructor(message = 'Resource conflict', details = null, errorCode = ErrorCode.CONFLICT) {
    super(HttpStatus.CONFLICT, message, errorCode, details);
  }
}

export class ValidationError extends ApiError {
  constructor(message = 'Validation failed', details = null, errorCode = ErrorCode.VALIDATION_ERROR) {
    super(HttpStatus.UNPROCESSABLE_ENTITY, message, errorCode, details);
  }
}

export class TooManyRequestsError extends ApiError {
  constructor(message = 'Too many requests, please try again later', details = null, errorCode = ErrorCode.RATE_LIMIT_EXCEEDED) {
    super(HttpStatus.TOO_MANY_REQUESTS, message, errorCode, details);
  }
}

export class InternalServerError extends ApiError {
  constructor(message = 'Internal server error', details = null, errorCode = ErrorCode.INTERNAL_SERVER_ERROR) {
    super(HttpStatus.INTERNAL_SERVER_ERROR, message, errorCode, details, false);
  }
}
