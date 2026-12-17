import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import express from 'express';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { authenticate } from '../src/middleware/authenticate.js';
import { requireAdmin, requireStudent, requireRecruiter, requireRole } from '../src/middleware/authorize.js';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { env } from '../src/config/env.js';
import { ProfileRepository } from '../src/repositories/profile.repository.js';
import { HttpStatus } from '../src/constants/httpStatusCodes.js';
import { ErrorCode } from '../src/constants/errorCodes.js';

describe('Authentication & Authorization Middlewares (Phase 3 Security)', () => {
  let testApp;

  beforeEach(() => {
    vi.restoreAllMocks();

    testApp = express();
    testApp.use(express.json());

    // Test routes
    testApp.get('/test/protected', authenticate, (req, res) => {
      res.json({ success: true, user: req.user });
    });

    testApp.get('/test/admin-only', authenticate, requireAdmin, (req, res) => {
      res.json({ success: true, message: 'Welcome Admin' });
    });

    testApp.get('/test/student-only', authenticate, requireStudent, (req, res) => {
      res.json({ success: true, message: 'Welcome Student' });
    });

    testApp.get('/test/recruiter-only', authenticate, requireRecruiter, (req, res) => {
      res.json({ success: true, message: 'Welcome Recruiter' });
    });

    testApp.use(errorHandler);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Token Verification & Security (Requirement 10)', () => {
    it('should reject requests with missing Authorization header', async () => {
      const res = await request(testApp).get('/test/protected');

      expect(res.status).toBe(HttpStatus.UNAUTHORIZED);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe(ErrorCode.UNAUTHORIZED);
      expect(res.body.error.message).toContain('required');
    });

    it('should reject malformed Authorization header without Bearer prefix', async () => {
      const res = await request(testApp)
        .get('/test/protected')
        .set('Authorization', 'Basic dXNlcjpwYXNz');

      expect(res.status).toBe(HttpStatus.UNAUTHORIZED);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe(ErrorCode.INVALID_TOKEN);
      expect(res.body.error.message).toContain('Malformed');
    });

    it('should reject empty Bearer token', async () => {
      const res = await request(testApp)
        .get('/test/protected')
        .set('Authorization', 'Bearer ');

      expect(res.status).toBe(HttpStatus.UNAUTHORIZED);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe(ErrorCode.INVALID_TOKEN);
    });

    it('should reject invalid / tampered token signature', async () => {
      const invalidToken = jwt.sign(
        { sub: '00000000-0000-0000-0000-000000000001', email: 'user@example.com' },
        'wrong_secret_key_123456789012345678901234567890'
      );

      const res = await request(testApp)
        .get('/test/protected')
        .set('Authorization', `Bearer ${invalidToken}`);

      expect(res.status).toBe(HttpStatus.UNAUTHORIZED);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe(ErrorCode.INVALID_TOKEN);
    });

    it('should reject expired tokens with TOKEN_EXPIRED error code', async () => {
      const expiredToken = jwt.sign(
        { sub: '00000000-0000-0000-0000-000000000001', email: 'user@example.com' },
        env.JWT_SECRET,
        { expiresIn: '-10s' }
      );

      const res = await request(testApp)
        .get('/test/protected')
        .set('Authorization', `Bearer ${expiredToken}`);

      expect(res.status).toBe(HttpStatus.UNAUTHORIZED);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe(ErrorCode.TOKEN_EXPIRED);
      expect(res.body.error.message).toContain('expired');
    });

    it('should reject active token if account is marked is_active: false in database', async () => {
      const validToken = jwt.sign(
        { sub: '00000000-0000-0000-0000-000000000099', email: 'deactivated@example.com' },
        env.JWT_SECRET,
        { expiresIn: '1h' }
      );

      vi.spyOn(ProfileRepository, 'findByUserId').mockResolvedValueOnce({
        id: 'p99',
        user_id: '00000000-0000-0000-0000-000000000099',
        role: 'student',
        is_active: false,
      });

      const res = await request(testApp)
        .get('/test/protected')
        .set('Authorization', `Bearer ${validToken}`);

      expect(res.status).toBe(HttpStatus.FORBIDDEN);
      expect(res.body.success).toBe(false);
      expect(res.body.error.message).toContain('deactivated');
    });
  });

  describe('Cross-Role Authorization Enforcement (RBAC)', () => {
    it('should FORBID student from accessing admin route', async () => {
      const studentToken = jwt.sign(
        { sub: '00000000-0000-0000-0000-000000000001', email: 'student@example.com' },
        env.JWT_SECRET,
        { expiresIn: '1h' }
      );

      vi.spyOn(ProfileRepository, 'findByUserId').mockResolvedValueOnce({
        id: 'p1',
        user_id: '00000000-0000-0000-0000-000000000001',
        role: 'student',
        is_active: true,
      });

      const res = await request(testApp)
        .get('/test/admin-only')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(HttpStatus.FORBIDDEN);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe(ErrorCode.FORBIDDEN);
      expect(res.body.error.details.requiredRoles).toContain('admin');
      expect(res.body.error.details.currentRole).toBe('student');
    });

    it('should FORBID recruiter from accessing student route', async () => {
      const recruiterToken = jwt.sign(
        { sub: '00000000-0000-0000-0000-000000000002', email: 'recruiter@example.com' },
        env.JWT_SECRET,
        { expiresIn: '1h' }
      );

      vi.spyOn(ProfileRepository, 'findByUserId').mockResolvedValueOnce({
        id: 'p2',
        user_id: '00000000-0000-0000-0000-000000000002',
        role: 'recruiter',
        is_active: true,
      });

      const res = await request(testApp)
        .get('/test/student-only')
        .set('Authorization', `Bearer ${recruiterToken}`);

      expect(res.status).toBe(HttpStatus.FORBIDDEN);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe(ErrorCode.FORBIDDEN);
    });

    it('should PERMIT admin to access admin route', async () => {
      const adminToken = jwt.sign(
        { sub: '00000000-0000-0000-0000-000000000004', email: 'admin@platform.com' },
        env.JWT_SECRET,
        { expiresIn: '1h' }
      );

      vi.spyOn(ProfileRepository, 'findByUserId').mockResolvedValueOnce({
        id: 'p4',
        user_id: '00000000-0000-0000-0000-000000000004',
        role: 'admin',
        is_active: true,
      });

      const res = await request(testApp)
        .get('/test/admin-only')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toBe('Welcome Admin');
    });

    it('should PERMIT student to access student route', async () => {
      const studentToken = jwt.sign(
        { sub: '00000000-0000-0000-0000-000000000001', email: 'student@example.com' },
        env.JWT_SECRET,
        { expiresIn: '1h' }
      );

      vi.spyOn(ProfileRepository, 'findByUserId').mockResolvedValueOnce({
        id: 'p1',
        user_id: '00000000-0000-0000-0000-000000000001',
        role: 'student',
        is_active: true,
      });

      const res = await request(testApp)
        .get('/test/student-only')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toBe('Welcome Student');
    });
  });
});
