import { ForbiddenError, UnauthorizedError } from '../utils/apiError.js';
import { UserRole } from '../constants/roles.js';

/**
 * Role-Based Access Control (RBAC) middleware factory
 * Enforces that req.user has one of the allowed roles.
 *
 * @param  {...string} allowedRoles - List of permitted roles (e.g. 'admin', 'student', 'recruiter')
 * @returns {import('express').RequestHandler}
 */
export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication is required before checking permissions'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ForbiddenError('You do not have permission to perform this action', {
          requiredRoles: allowedRoles,
          currentRole: req.user.role,
        })
      );
    }

    return next();
  };
}

export const requireAdmin = requireRole(UserRole.ADMIN);
export const requireStudent = requireRole(UserRole.STUDENT);
export const requireRecruiter = requireRole(UserRole.RECRUITER);
