import { NotFoundError } from '../utils/apiError.js';

export function notFoundHandler(req, _res, next) {
  next(new NotFoundError(`Cannot ${req.method} ${req.originalUrl}`));
}
