import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import { env } from '../src/config/env.js';
import { ProfileRepository } from '../src/repositories/profile.repository.js';
import { AchievementRepository } from '../src/repositories/achievement.repository.js';
import { HttpStatus } from '../src/constants/httpStatusCodes.js';

describe('Phase 5: Achievements Management & Verification APIs', () => {
  const studentUser1 = { id: '00000000-0000-0000-0000-000000000001', email: 'alex@example.com' };
  const studentUser2 = { id: '00000000-0000-0000-0000-000000000002', email: 'sam@example.com' };
  const adminUser = { id: '00000000-0000-0000-0000-000000000099', email: 'admin@platform.com' };

  const studentProfile1 = { id: 'p1', user_id: studentUser1.id, role: 'student', is_active: true };
  const studentProfile2 = { id: 'p2', user_id: studentUser2.id, role: 'student', is_active: true };
  const adminProfile = { id: 'p99', user_id: adminUser.id, role: 'admin', is_active: true };

  let tokenStudent1;
  let tokenStudent2;
  let tokenAdmin;

  beforeEach(() => {
    vi.restoreAllMocks();

    tokenStudent1 = jwt.sign({ sub: studentUser1.id, email: studentUser1.email }, env.JWT_SECRET, { expiresIn: '1h' });
    tokenStudent2 = jwt.sign({ sub: studentUser2.id, email: studentUser2.email }, env.JWT_SECRET, { expiresIn: '1h' });
    tokenAdmin = jwt.sign({ sub: adminUser.id, email: adminUser.email }, env.JWT_SECRET, { expiresIn: '1h' });

    vi.spyOn(ProfileRepository, 'findByUserId').mockImplementation(async (userId) => {
      if (userId === studentUser1.id) return studentProfile1;
      if (userId === studentUser2.id) return studentProfile2;
      if (userId === adminUser.id) return adminProfile;
      return null;
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('CRUD Operations', () => {
    const validAchievement = {
      title: '1st Place Hackathon Winner',
      description: 'Built an AI-driven accessibility tool in 36 hours and won first place overall.',
      organization: 'TechCrunch Disrupt Hackathon',
      date: '2025-04-12',
      evidenceReference: 'https://devpost.com/software/winner-app',
    };

    it('POST /api/achievements should create achievement private by default and pending verification', async () => {
      const mockCreated = {
        id: 'ach-1',
        profile_id: studentProfile1.id,
        ...validAchievement,
        verificationStatus: 'pending',
        isPrivate: true,
      };

      vi.spyOn(AchievementRepository, 'create').mockResolvedValueOnce(mockCreated);

      const res = await request(app)
        .post('/api/achievements')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send(validAchievement);

      expect(res.status).toBe(HttpStatus.CREATED);
      expect(res.body.success).toBe(true);
      expect(res.body.data.title).toBe(validAchievement.title);
      expect(res.body.data.isPrivate).toBe(true);
      expect(AchievementRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          profileId: studentProfile1.id,
          verificationStatus: 'pending',
          isPrivate: true,
        }),
        true
      );
    });

    it('GET /api/achievements should list student achievements', async () => {
      vi.spyOn(AchievementRepository, 'findByProfileId').mockResolvedValueOnce([
        { id: 'ach-1', title: '1st Place' },
      ]);

      const res = await request(app)
        .get('/api/achievements')
        .set('Authorization', `Bearer ${tokenStudent1}`);

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.data).toHaveLength(1);
    });

    it('PUT /api/achievements/:id should update achievement', async () => {
      const existing = { id: 'ach-1', profile_id: studentProfile1.id, title: 'Old Title' };
      const updated = { ...existing, title: 'New Title' };

      vi.spyOn(AchievementRepository, 'findById').mockResolvedValueOnce(existing);
      vi.spyOn(AchievementRepository, 'update').mockResolvedValueOnce(updated);

      const res = await request(app)
        .put('/api/achievements/ach-1')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send({ title: 'New Title' });

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.data.title).toBe('New Title');
    });

    it('DELETE /api/achievements/:id should delete achievement', async () => {
      const existing = { id: 'ach-1', profile_id: studentProfile1.id };
      vi.spyOn(AchievementRepository, 'findById').mockResolvedValueOnce(existing);
      vi.spyOn(AchievementRepository, 'delete').mockResolvedValueOnce(true);

      const res = await request(app)
        .delete('/api/achievements/ach-1')
        .set('Authorization', `Bearer ${tokenStudent1}`);

      expect(res.status).toBe(HttpStatus.OK);
    });
  });

  describe('Privacy & Ownership Enforcement', () => {
    it('should block Student 2 from reading Student 1 achievement', async () => {
      const student1Ach = { id: 'ach-s1', profile_id: studentProfile1.id, title: 'Secret Award' };
      vi.spyOn(AchievementRepository, 'findById').mockResolvedValueOnce(student1Ach);

      const res = await request(app)
        .get(`/api/achievements/${student1Ach.id}`)
        .set('Authorization', `Bearer ${tokenStudent2}`);

      expect(res.status).toBe(HttpStatus.FORBIDDEN);
    });
  });

  describe('Verification Permissions', () => {
    it('should allow admin to verify achievement', async () => {
      const existing = { id: 'ach-1', profile_id: studentProfile1.id, verificationStatus: 'pending' };
      vi.spyOn(AchievementRepository, 'findById').mockResolvedValueOnce(existing);
      vi.spyOn(AchievementRepository, 'update').mockResolvedValueOnce({ ...existing, verificationStatus: 'verified' });

      const res = await request(app)
        .patch('/api/achievements/ach-1/verify')
        .set('Authorization', `Bearer ${tokenAdmin}`)
        .send({ status: 'verified' });

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.data.verificationStatus).toBe('verified');
    });

    it('should reject non-admin from verifying achievement', async () => {
      const res = await request(app)
        .patch('/api/achievements/ach-1/verify')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send({ status: 'verified' });

      expect(res.status).toBe(HttpStatus.FORBIDDEN);
    });
  });
});
