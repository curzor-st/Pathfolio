import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import { env } from '../src/config/env.js';
import { ProfileRepository } from '../src/repositories/profile.repository.js';
import { HttpStatus } from '../src/constants/httpStatusCodes.js';
import { ErrorCode } from '../src/constants/errorCodes.js';

describe('Phase 4: Student Profile Management APIs', () => {
  const studentUser1 = { id: '00000000-0000-0000-0000-000000000001', email: 'alex@example.com' };
  const studentUser2 = { id: '00000000-0000-0000-0000-000000000002', email: 'sam@example.com' };

  let tokenStudent1;
  let tokenStudent2;

  beforeEach(() => {
    vi.restoreAllMocks();

    tokenStudent1 = jwt.sign(
      { sub: studentUser1.id, email: studentUser1.email },
      env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    tokenStudent2 = jwt.sign(
      { sub: studentUser2.id, email: studentUser2.email },
      env.JWT_SECRET,
      { expiresIn: '1h' }
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('GET /api/v1/profiles/me', () => {
    it('should return 401 Unauthorized when no token is provided', async () => {
      const res = await request(app).get('/api/v1/profiles/me');
      expect(res.status).toBe(HttpStatus.UNAUTHORIZED);
    });

    it('should return current authenticated student full profile and settings', async () => {
      const mockProfile = {
        id: 'p1',
        user_id: studentUser1.id,
        role: 'student',
        first_name: 'Alex',
        last_name: 'Rivera',
        username: 'alexrivera',
        headline: 'CS Student',
        college: 'Stanford University',
        portfolio_settings: {
          visibility: 'public',
          custom_slug: 'alexrivera',
          show_email: false,
          show_phone: false,
        },
      };

      vi.spyOn(ProfileRepository, 'findByUserId')
        .mockResolvedValueOnce(mockProfile) // for authenticate middleware
        .mockResolvedValueOnce(mockProfile); // for service

      const res = await request(app)
        .get('/api/v1/profiles/me')
        .set('Authorization', `Bearer ${tokenStudent1}`);

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.success).toBe(true);
      expect(res.body.data.username).toBe('alexrivera');
      expect(res.body.data.college).toBe('Stanford University');
    });
  });

  describe('PUT /api/v1/profiles/me', () => {
    it('should update academic and biographical fields successfully', async () => {
      const existingProfile = {
        id: 'p1',
        user_id: studentUser1.id,
        role: 'student',
        first_name: 'Alex',
        last_name: 'Rivera',
        username: 'alexrivera',
        is_active: true,
      };

      const updatedMockProfile = {
        ...existingProfile,
        headline: 'Lead Cloud Architect',
        college: 'Tech State University',
        department: 'Computer Science',
        degree: 'Bachelor of Science',
        study_start_year: 2022,
        expected_graduation_year: 2026,
        career_interests: 'Cloud, Distributed Systems',
        portfolio_settings: { custom_slug: 'alexrivera' },
      };

      vi.spyOn(ProfileRepository, 'findByUserId')
        .mockResolvedValueOnce(existingProfile) // for middleware
        .mockResolvedValueOnce(existingProfile); // for service check

      vi.spyOn(ProfileRepository, 'updateByUserId').mockResolvedValueOnce(updatedMockProfile);

      const res = await request(app)
        .put('/api/v1/profiles/me')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send({
          headline: 'Lead Cloud Architect',
          college: 'Tech State University',
          department: 'Computer Science',
          degree: 'Bachelor of Science',
          studyStartYear: 2022,
          expectedGraduationYear: 2026,
          careerInterests: 'Cloud, Distributed Systems',
        });

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.success).toBe(true);
      expect(res.body.data.headline).toBe('Lead Cloud Architect');
      expect(res.body.data.college).toBe('Tech State University');
    });

    it('should reject invalid year range (graduation year < start year)', async () => {
      vi.spyOn(ProfileRepository, 'findByUserId').mockResolvedValueOnce({
        id: 'p1',
        user_id: studentUser1.id,
        role: 'student',
        is_active: true,
      });

      const res = await request(app)
        .put('/api/v1/profiles/me')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send({
          studyStartYear: 2026,
          expectedGraduationYear: 2022,
        });

      expect(res.status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe(ErrorCode.VALIDATION_ERROR);
    });

    it('should return 409 Conflict when attempting to use an already taken username', async () => {
      const existingProfile = {
        id: 'p1',
        user_id: studentUser1.id,
        role: 'student',
        username: 'alexrivera',
        is_active: true,
      };

      vi.spyOn(ProfileRepository, 'findByUserId')
        .mockResolvedValueOnce(existingProfile)
        .mockResolvedValueOnce(existingProfile);

      vi.spyOn(ProfileRepository, 'isUsernameTaken').mockResolvedValueOnce(true);

      const res = await request(app)
        .put('/api/v1/profiles/me')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send({
          username: 'takenusername',
        });

      expect(res.status).toBe(HttpStatus.CONFLICT);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe(ErrorCode.CONFLICT);
      expect(res.body.error.message).toContain('already in use');
    });

    it('SECURITY: should prevent mass assignment of role and is_verified', async () => {
      const existingProfile = {
        id: 'p1',
        user_id: studentUser1.id,
        role: 'student',
        is_verified: false,
        is_active: true,
      };

      vi.spyOn(ProfileRepository, 'findByUserId')
        .mockResolvedValueOnce(existingProfile)
        .mockResolvedValueOnce(existingProfile);

      const updateSpy = vi.spyOn(ProfileRepository, 'updateByUserId').mockImplementationOnce(
        async (_uid, updates) => ({ ...existingProfile, ...updates })
      );

      await request(app)
        .put('/api/v1/profiles/me')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send({
          headline: 'Normal Student',
          role: 'admin',
          is_verified: true,
          is_active: false,
        });

      expect(updateSpy).toHaveBeenCalledWith(
        studentUser1.id,
        expect.not.objectContaining({ role: 'admin', is_verified: true, is_active: false }),
        true
      );
    });
  });

  describe('GET /api/v1/profiles/:username (Public Portfolio)', () => {
    it('should return 200 with explicit public fields and hide private phone/email', async () => {
      const mockProfile = {
        id: 'p1',
        user_id: studentUser1.id,
        first_name: 'Alex',
        last_name: 'Rivera',
        username: 'alexrivera',
        headline: 'Full Stack Engineer',
        bio: 'Passionate builder',
        phone: '+1-555-999-1234',
        email: 'alex.private@example.com',
        college: 'Stanford University',
        portfolio_settings: {
          visibility: 'public',
          custom_slug: 'alexrivera',
          show_phone: false,
          show_email: false,
        },
        is_active: true,
        is_verified: true,
      };

      vi.spyOn(ProfileRepository, 'findByUsernameOrSlug').mockResolvedValueOnce(mockProfile);

      const res = await request(app).get('/api/v1/profiles/alexrivera');

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.success).toBe(true);
      expect(res.body.data.username).toBe('alexrivera');
      expect(res.body.data.fullName).toBe('Alex Rivera');
      expect(res.body.data.academic.college).toBe('Stanford University');

      // Privacy checks: phone must be hidden
      expect(res.body.data.contact.phone).toBeNull();
      // Ensure user_id is not exposed in public payload
      expect(res.body.data).not.toHaveProperty('user_id');
      expect(res.body.data).not.toHaveProperty('userId');
    });

    it('should reveal phone when student has show_phone: true in settings', async () => {
      const mockProfile = {
        id: 'p1',
        user_id: studentUser1.id,
        first_name: 'Alex',
        last_name: 'Rivera',
        username: 'alexrivera',
        phone: '+1-555-999-1234',
        portfolio_settings: {
          visibility: 'public',
          custom_slug: 'alexrivera',
          show_phone: true,
        },
        is_active: true,
        is_verified: true,
      };

      vi.spyOn(ProfileRepository, 'findByUsernameOrSlug').mockResolvedValueOnce(mockProfile);

      const res = await request(app).get('/api/v1/profiles/alexrivera');

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.data.contact.phone).toBe('+1-555-999-1234');
    });

    it('should return 404 Not Found for non-existent username', async () => {
      vi.spyOn(ProfileRepository, 'findByUsernameOrSlug').mockResolvedValueOnce(null);

      const res = await request(app).get('/api/v1/profiles/nonexistentuser');

      expect(res.status).toBe(HttpStatus.NOT_FOUND);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe(ErrorCode.NOT_FOUND);
    });

    it('PRIVACY: should return 403 Forbidden when an anonymous user accesses a private portfolio', async () => {
      const privateProfile = {
        id: 'p2',
        user_id: studentUser2.id,
        username: 'samanthachen',
        first_name: 'Samantha',
        last_name: 'Chen',
        portfolio_settings: {
          visibility: 'private',
          custom_slug: 'samanthachen',
        },
        is_active: true,
      };

      vi.spyOn(ProfileRepository, 'findByUsernameOrSlug').mockResolvedValueOnce(privateProfile);

      const res = await request(app).get('/api/v1/profiles/samanthachen');

      expect(res.status).toBe(HttpStatus.FORBIDDEN);
      expect(res.body.success).toBe(false);
      expect(res.body.error.message).toContain('private');
    });

    it('PRIVACY: should allow the portfolio owner to view their own private portfolio', async () => {
      const privateProfile = {
        id: 'p2',
        user_id: studentUser2.id,
        username: 'samanthachen',
        first_name: 'Samantha',
        last_name: 'Chen',
        phone: '+1-555-111-2222',
        portfolio_settings: {
          visibility: 'private',
          custom_slug: 'samanthachen',
          show_phone: false,
        },
        is_active: true,
      };

      vi.spyOn(ProfileRepository, 'findByUserId').mockResolvedValueOnce(privateProfile);
      vi.spyOn(ProfileRepository, 'findByUsernameOrSlug').mockResolvedValueOnce(privateProfile);

      const res = await request(app)
        .get('/api/v1/profiles/samanthachen')
        .set('Authorization', `Bearer ${tokenStudent2}`);

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.success).toBe(true);
      expect(res.body.data.username).toBe('samanthachen');
      // Owner can see their own contact details even if show_phone is false
      expect(res.body.data.contact.phone).toBe('+1-555-111-2222');
    });
  });

  describe('PATCH /api/v1/profiles/me/settings', () => {
    it('should update portfolio settings successfully', async () => {
      const mockProfile = {
        id: 'p1',
        user_id: studentUser1.id,
        role: 'student',
        is_active: true,
      };

      const updatedSettings = {
        id: 's1',
        profile_id: 'p1',
        visibility: 'unlisted',
        show_gpa: true,
        theme: 'minimal-light',
      };

      vi.spyOn(ProfileRepository, 'findByUserId')
        .mockResolvedValueOnce(mockProfile)
        .mockResolvedValueOnce(mockProfile);

      vi.spyOn(ProfileRepository, 'updateSettings').mockResolvedValueOnce(updatedSettings);

      const res = await request(app)
        .patch('/api/v1/profiles/me/settings')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send({
          visibility: 'unlisted',
          showGpa: true,
          theme: 'minimal-light',
        });

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.success).toBe(true);
      expect(res.body.data.visibility).toBe('unlisted');
      expect(res.body.data.show_gpa).toBe(true);
    });

    it('should reject update if customSlug is already taken', async () => {
      const mockProfile = {
        id: 'p1',
        user_id: studentUser1.id,
        role: 'student',
        is_active: true,
      };

      vi.spyOn(ProfileRepository, 'findByUserId')
        .mockResolvedValueOnce(mockProfile)
        .mockResolvedValueOnce(mockProfile);

      vi.spyOn(ProfileRepository, 'isSlugTaken').mockResolvedValueOnce(true);

      const res = await request(app)
        .patch('/api/v1/profiles/me/settings')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send({
          customSlug: 'taken-slug',
        });

      expect(res.status).toBe(HttpStatus.CONFLICT);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe(ErrorCode.CONFLICT);
    });
  });
});
