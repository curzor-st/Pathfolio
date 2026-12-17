import { describe, it, expect } from 'vitest';
import {
  ApiError,
  BadRequestError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
  ValidationError,
  TooManyRequestsError,
  InternalServerError,
} from '../src/utils/apiError.js';
import { HttpStatus } from '../src/constants/httpStatusCodes.js';
import { ErrorCode } from '../src/constants/errorCodes.js';

describe('ApiError Hierarchy', () => {
  it('BadRequestError should have correct status and default code', () => {
    const error = new BadRequestError('Bad input');
    expect(error.statusCode).toBe(HttpStatus.BAD_REQUEST);
    expect(error.errorCode).toBe(ErrorCode.BAD_REQUEST);
    expect(error.message).toBe('Bad input');
    expect(error.isOperational).toBe(true);
  });

  it('UnauthorizedError should have 401 status', () => {
    const error = new UnauthorizedError();
    expect(error.statusCode).toBe(HttpStatus.UNAUTHORIZED);
    expect(error.errorCode).toBe(ErrorCode.UNAUTHORIZED);
  });

  it('ForbiddenError should have 403 status', () => {
    const error = new ForbiddenError();
    expect(error.statusCode).toBe(HttpStatus.FORBIDDEN);
    expect(error.errorCode).toBe(ErrorCode.FORBIDDEN);
  });

  it('NotFoundError should have 404 status', () => {
    const error = new NotFoundError();
    expect(error.statusCode).toBe(HttpStatus.NOT_FOUND);
    expect(error.errorCode).toBe(ErrorCode.NOT_FOUND);
  });

  it('ConflictError should have 409 status', () => {
    const error = new ConflictError('User already exists');
    expect(error.statusCode).toBe(HttpStatus.CONFLICT);
    expect(error.errorCode).toBe(ErrorCode.CONFLICT);
  });

  it('ValidationError should have 422 status and details', () => {
    const details = [{ field: 'email', message: 'Invalid' }];
    const error = new ValidationError('Validation failed', details);
    expect(error.statusCode).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
    expect(error.errorCode).toBe(ErrorCode.VALIDATION_ERROR);
    expect(error.details).toEqual(details);
  });

  it('TooManyRequestsError should have 429 status', () => {
    const error = new TooManyRequestsError();
    expect(error.statusCode).toBe(HttpStatus.TOO_MANY_REQUESTS);
    expect(error.errorCode).toBe(ErrorCode.RATE_LIMIT_EXCEEDED);
  });

  it('InternalServerError should have 500 status and isOperational false', () => {
    const error = new InternalServerError();
    expect(error.statusCode).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(error.errorCode).toBe(ErrorCode.INTERNAL_SERVER_ERROR);
    expect(error.isOperational).toBe(false);
  });
});
