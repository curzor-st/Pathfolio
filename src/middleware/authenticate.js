import jwt from 'jsonwebtoken';
import { supabase } from '../config/supabase.js';
import { env } from '../config/env.js';
import { ProfileRepository } from '../repositories/profile.repository.js';
import { UnauthorizedError, ForbiddenError } from '../utils/apiError.js';
import { ErrorCode } from '../constants/errorCodes.js';
import { logger } from '../config/logger.js';

/**
 * Authentication Middleware
 * Verifies Supabase Bearer access tokens server-side, validates token signature
 * and expiration, and binds verified user identity and database role to req.user.
 *
 * @type {import('express').RequestHandler}
 */
export async function authenticate(req, _res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return next(new UnauthorizedError('Authentication token is required', null, ErrorCode.UNAUTHORIZED));
    }

    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer' || !parts[1].trim()) {
      return next(new UnauthorizedError('Malformed authorization header format. Expected "Bearer <token>"', null, ErrorCode.INVALID_TOKEN));
    }

    const token = parts[1].trim();

    let authUser = null;

    // 1. Primary verification: Supabase Auth server-side verification
    try {
      if (supabase && !env.SUPABASE_URL.includes('placeholder') && !env.SUPABASE_URL.includes('dummy')) {
        const { data, error } = await supabase.auth.getUser(token);
        if (!error && data?.user) {
          authUser = data.user;
        } else if (error?.message?.toLowerCase().includes('expired')) {
          return next(new UnauthorizedError('Authentication token has expired', null, ErrorCode.TOKEN_EXPIRED));
        }
      }
    } catch (err) {
      logger.debug({ err: err.message }, 'Supabase auth.getUser check encountered error');
    }

    let decodedPayload = null;
    // 2. Cryptographic JWT signature verification fallback (e.g. offline, test suites, or direct Supabase JWT)
    if (!authUser) {
      try {
        const decoded = jwt.verify(token, env.JWT_SECRET);
        decodedPayload = decoded;
        authUser = {
          id: decoded.sub || decoded.id,
          email: decoded.email,
        };
      } catch (jwtErr) {
        if (jwtErr.name === 'TokenExpiredError') {
          return next(new UnauthorizedError('Authentication token has expired', null, ErrorCode.TOKEN_EXPIRED));
        }
        return next(new UnauthorizedError('Invalid or unverified authentication token', null, ErrorCode.INVALID_TOKEN));
      }
    }

    if (!authUser || !authUser.id) {
      return next(new UnauthorizedError('Invalid authentication token', null, ErrorCode.INVALID_TOKEN));
    }

    // 3. Fetch verified database profile to bind authoritative role and status
    let profile = null;
    try {
      profile = await ProfileRepository.findByUserId(authUser.id, true);
    } catch (dbErr) {
      logger.warn({ err: dbErr.message, userId: authUser.id }, 'Unable to fetch profile from DB');
    }

    // Check account active status
    if (profile && profile.is_active === false) {
      return next(new ForbiddenError('Account is deactivated. Access denied.'));
    }

    // 4. Attach verified identity to request object
    req.user = {
      id: authUser.id,
      email: authUser.email,
      role: profile ? profile.role : (decodedPayload?.role || 'student'),
      profileId: profile ? profile.id : null,
      isVerified: profile ? profile.is_verified : false,
    };

    return next();
  } catch (error) {
    return next(error);
  }
}

/**
 * Optional Authentication Middleware
 * If Authorization header is provided, verifies user and sets req.user.
 * If header is missing or invalid, proceeds as unauthenticated guest without erroring.
 *
 * @type {import('express').RequestHandler}
 */
export async function optionalAuthenticate(req, res, next) {
  if (!req.headers.authorization) {
    return next();
  }

  return authenticate(req, res, () => {
    return next();
  });
}

