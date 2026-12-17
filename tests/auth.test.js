import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { supabase } from '../src/config/supabase.js';
import { ProfileRepository } from '../src/repositories/profile.repository.js';
import { HttpStatus } from '../src/constants/httpStatusCodes.js';
import { ErrorCode } from '../src/constants/errorCodes.js';

describe('Authentication Endpoints (Phase 3)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('POST /api/v1/auth/register', () => {
    it('should register a student successfully', async () => {
      const mockUser = { id: '00000000-0000-0000-0000-000000000010', email: 'newstudent@example.com' };
      const mockSession = { access_token: 'mock-access-token', refresh_token: 'mock-refresh-token', expires_in: 3600 };
      const mockProfile = { id: 'p1', user_id: mockUser.id, role: 'student', first_name: 'Alex', last_name: 'Rivera' };

      vi.spyOn(supabase.auth, 'signUp').mockResolvedValueOnce({
        data: { user: mockUser, session: mockSession },
        error: null,
      });

      vi.spyOn(ProfileRepository, 'findByUserId').mockResolvedValueOnce(mockProfile);

      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: 'newstudent@example.com',
          password: 'Password123!',
          firstName: 'Alex',
          lastName: 'Rivera',
          role: 'student',
        });

      expect(res.status).toBe(HttpStatus.CREATED);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe('newstudent@example.com');
      expect(res.body.data.user.role).toBe('student');
      expect(res.body.data.session).toHaveProperty('accessToken');
    });

    it('should register a recruiter successfully', async () => {
      const mockUser = { id: '00000000-0000-0000-0000-000000000020', email: 'recruiter@company.com' };
      const mockProfile = { id: 'p2', user_id: mockUser.id, role: 'recruiter', first_name: 'Jane', last_name: 'Doe' };

      vi.spyOn(supabase.auth, 'signUp').mockResolvedValueOnce({
        data: { user: mockUser, session: null },
        error: null,
      });

      vi.spyOn(ProfileRepository, 'findByUserId').mockResolvedValueOnce(mockProfile);

      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: 'recruiter@company.com',
          password: 'Password123!',
          firstName: 'Jane',
          lastName: 'Doe',
          role: 'recruiter',
        });

      expect(res.status).toBe(HttpStatus.CREATED);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.role).toBe('recruiter');
    });

    it('SECURITY: should reject registration attempt with admin role', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: 'hacker@example.com',
          password: 'Password123!',
          firstName: 'Bad',
          lastName: 'Actor',
          role: 'admin',
        });

      expect(res.status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe(ErrorCode.VALIDATION_ERROR);
    });

    it('should reject registration with weak password', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: 'weakpass@example.com',
          password: 'simple',
          firstName: 'Weak',
          lastName: 'Pass',
        });

      expect(res.status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
      expect(res.body.success).toBe(false);
    });

    it('should return 409 Conflict when email is already registered', async () => {
      vi.spyOn(supabase.auth, 'signUp').mockResolvedValueOnce({
        data: null,
        error: { message: 'User already registered', status: 422 },
      });

      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: 'duplicate@example.com',
          password: 'Password123!',
          firstName: 'Dup',
          lastName: 'User',
        });

      expect(res.status).toBe(HttpStatus.CONFLICT);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe(ErrorCode.CONFLICT);
      expect(res.body.error.message).toContain('already exists');
    });
  });

  describe('POST /api/v1/auth/login', () => {
    it('should authenticate user and return session with verified role', async () => {
      const mockUser = { id: '00000000-0000-0000-0000-000000000001', email: 'student@example.com' };
      const mockSession = { access_token: 'valid-jwt-token', refresh_token: 'valid-refresh-token', expires_in: 3600 };
      const mockProfile = { id: 'p1', user_id: mockUser.id, role: 'student', is_active: true };

      vi.spyOn(supabase.auth, 'signInWithPassword').mockResolvedValueOnce({
        data: { user: mockUser, session: mockSession },
        error: null,
      });

      vi.spyOn(ProfileRepository, 'findByUserId').mockResolvedValueOnce(mockProfile);

      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'student@example.com',
          password: 'Password123!',
        });

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.success).toBe(true);
      expect(res.body.data.session.accessToken).toBe('valid-jwt-token');
      expect(res.body.data.user.role).toBe('student');
    });

    it('should return 401 Unauthorized for invalid credentials without revealing detail', async () => {
      vi.spyOn(supabase.auth, 'signInWithPassword').mockResolvedValueOnce({
        data: null,
        error: { message: 'Invalid login credentials' },
      });

      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'wrong@example.com',
          password: 'WrongPassword!',
        });

      expect(res.status).toBe(HttpStatus.UNAUTHORIZED);
      expect(res.body.success).toBe(false);
      expect(res.body.error.message).toBe('Invalid email or password');
    });

    it('should reject login with 403 Forbidden if account is deactivated', async () => {
      const mockUser = { id: '00000000-0000-0000-0000-000000000099', email: 'banned@example.com' };
      const mockProfile = { id: 'p99', user_id: mockUser.id, role: 'student', is_active: false };

      vi.spyOn(supabase.auth, 'signInWithPassword').mockResolvedValueOnce({
        data: { user: mockUser, session: { access_token: 'token' } },
        error: null,
      });

      vi.spyOn(ProfileRepository, 'findByUserId').mockResolvedValueOnce(mockProfile);
      vi.spyOn(supabase.auth, 'signOut').mockResolvedValueOnce({});

      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'banned@example.com',
          password: 'Password123!',
        });

      expect(res.status).toBe(HttpStatus.FORBIDDEN);
      expect(res.body.success).toBe(false);
      expect(res.body.error.message).toContain('deactivated');
    });
  });

  describe('POST /api/v1/auth/logout', () => {
    it('should require authentication to log out', async () => {
      const res = await request(app).post('/api/v1/auth/logout');
      expect(res.status).toBe(HttpStatus.UNAUTHORIZED);
    });

    it('should log out successfully with valid token', async () => {
      const jwt = (await import('jsonwebtoken')).default;
      const { env } = await import('../src/config/env.js');
      const validToken = jwt.sign(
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
      vi.spyOn(supabase.auth, 'signOut').mockResolvedValueOnce({});

      const res = await request(app)
        .post('/api/v1/auth/logout')
        .set('Authorization', `Bearer ${validToken}`);

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toContain('Logged out');
    });
  });

  describe('GET /api/v1/auth/me', () => {
    it('should require authentication to get me profile', async () => {
      const res = await request(app).get('/api/v1/auth/me');
      expect(res.status).toBe(HttpStatus.UNAUTHORIZED);
    });

    it('should return profile and identity when authenticated', async () => {
      const jwt = (await import('jsonwebtoken')).default;
      const { env } = await import('../src/config/env.js');
      const validToken = jwt.sign(
        { sub: '00000000-0000-0000-0000-000000000001', email: 'student@example.com' },
        env.JWT_SECRET,
        { expiresIn: '1h' }
      );

      const mockProfile = {
        id: 'p1',
        user_id: '00000000-0000-0000-0000-000000000001',
        role: 'student',
        first_name: 'Alex',
        last_name: 'Rivera',
        is_active: true,
      };

      vi.spyOn(ProfileRepository, 'findByUserId')
        .mockResolvedValueOnce(mockProfile) // for middleware
        .mockResolvedValueOnce(mockProfile); // for controller/service

      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${validToken}`);

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe('student@example.com');
      expect(res.body.data.profile.first_name).toBe('Alex');
    });
  });
});
