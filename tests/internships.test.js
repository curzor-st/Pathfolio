import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import { env } from '../src/config/env.js';
import { ProfileRepository } from '../src/repositories/profile.repository.js';
import { InternshipRepository } from '../src/repositories/internship.repository.js';
import { HttpStatus } from '../src/constants/httpStatusCodes.js';
import { ErrorCode } from '../src/constants/errorCodes.js';

describe('Phase 5: Internships Management & Verification APIs', () => {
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
    const validInternship = {
      company: 'Stripe',
      role: 'Backend Engineering Intern',
      description: 'Worked on ledger reconciliation service using Go, Kafka, and PostgreSQL.',
      startDate: '2025-05-15',
      endDate: '2025-08-20',
      skillsGained: ['Go', 'Kafka', 'PostgreSQL', 'Distributed Systems'],
      location: 'San Francisco, CA',
    };

    it('POST /api/internships should create internship with pending verification and private by default', async () => {
      const mockCreated = {
        id: 'int-1',
        profile_id: studentProfile1.id,
        ...validInternship,
        verificationStatus: 'pending',
        isPrivate: true,
      };

      vi.spyOn(InternshipRepository, 'create').mockResolvedValueOnce(mockCreated);

      const res = await request(app)
        .post('/api/internships')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send(validInternship);

      expect(res.status).toBe(HttpStatus.CREATED);
      expect(res.body.success).toBe(true);
      expect(res.body.data.company).toBe('Stripe');
      expect(res.body.data.isPrivate).toBe(true);
      expect(InternshipRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          profileId: studentProfile1.id,
          verificationStatus: 'pending',
          isPrivate: true,
        }),
        true
      );
    });

    it('GET /api/internships should retrieve student internships', async () => {
      vi.spyOn(InternshipRepository, 'findByProfileId').mockResolvedValueOnce([
        { id: 'int-1', company: 'Stripe', role: 'Backend Intern' },
      ]);

      const res = await request(app)
        .get('/api/internships')
        .set('Authorization', `Bearer ${tokenStudent1}`);

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.data).toHaveLength(1);
    });

    it('PUT /api/internships/:id should update internship', async () => {
      const existing = { id: 'int-1', profile_id: studentProfile1.id, company: 'Stripe' };
      const updated = { ...existing, role: 'Senior Intern' };

      vi.spyOn(InternshipRepository, 'findById').mockResolvedValueOnce(existing);
      vi.spyOn(InternshipRepository, 'update').mockResolvedValueOnce(updated);

      const res = await request(app)
        .put('/api/internships/int-1')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send({ role: 'Senior Intern' });

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.data.role).toBe('Senior Intern');
    });

    it('DELETE /api/internships/:id should delete internship', async () => {
      const existing = { id: 'int-1', profile_id: studentProfile1.id };
      vi.spyOn(InternshipRepository, 'findById').mockResolvedValueOnce(existing);
      vi.spyOn(InternshipRepository, 'delete').mockResolvedValueOnce(true);

      const res = await request(app)
        .delete('/api/internships/int-1')
        .set('Authorization', `Bearer ${tokenStudent1}`);

      expect(res.status).toBe(HttpStatus.OK);
    });
  });

  describe('Validation & Date Constraints', () => {
    it('should reject endDate prior to startDate', async () => {
      const res = await request(app)
        .post('/api/internships')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send({
          company: 'Acme',
          role: 'Intern',
          description: 'Description that is ten chars long.',
          startDate: '2025-08-01',
          endDate: '2025-05-01',
        });

      expect(res.status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
      expect(res.body.error.code).toBe(ErrorCode.VALIDATION_ERROR);
    });
  });

  describe('Privacy & Cross-Student Ownership Protection', () => {
    const student1Internship = {
      id: 'int-s1',
      profile_id: studentProfile1.id,
      company: 'Confidential Startup',
      isPrivate: true,
    };

    it('should return 403 Forbidden when Student 2 attempts to read Student 1 internship', async () => {
      vi.spyOn(InternshipRepository, 'findById').mockResolvedValueOnce(student1Internship);

      const res = await request(app)
        .get(`/api/internships/${student1Internship.id}`)
        .set('Authorization', `Bearer ${tokenStudent2}`);

      expect(res.status).toBe(HttpStatus.FORBIDDEN);
    });
  });

  describe('Verification Permissions', () => {
    it('should allow admin to verify internship', async () => {
      const existing = { id: 'int-1', profile_id: studentProfile1.id, verificationStatus: 'pending' };
      vi.spyOn(InternshipRepository, 'findById').mockResolvedValueOnce(existing);
      vi.spyOn(InternshipRepository, 'update').mockResolvedValueOnce({ ...existing, verificationStatus: 'verified' });

      const res = await request(app)
        .patch('/api/internships/int-1/verify')
        .set('Authorization', `Bearer ${tokenAdmin}`)
        .send({ status: 'verified' });

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.data.verificationStatus).toBe('verified');
    });

    it('should block non-admin student from verifying internship', async () => {
      const res = await request(app)
        .patch('/api/internships/int-1/verify')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send({ status: 'verified' });

      expect(res.status).toBe(HttpStatus.FORBIDDEN);
    });
  });
});
