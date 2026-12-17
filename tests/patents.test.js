import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import { env } from '../src/config/env.js';
import { ProfileRepository } from '../src/repositories/profile.repository.js';
import { PatentRepository } from '../src/repositories/patent.repository.js';
import { HttpStatus } from '../src/constants/httpStatusCodes.js';
import { ErrorCode } from '../src/constants/errorCodes.js';

describe('Phase 5: Patents Management & Verification APIs', () => {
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
    const validPatent = {
      title: 'High-Throughput Distributed State Machine for Serverless Edge Runtimes',
      inventors: ['Alex Rivera', 'Dr. Marcus Vance'],
      patentNumber: 'US-2025-0198421-A1',
      filingDate: '2025-03-10',
      status: 'pending',
      officialReference: 'https://patents.google.com/patent/US20250198421A1',
      description: 'System and method for ultra-low latency execution state handoff across edge gateways.',
    };

    it('POST /api/patents should create patent private by default and pending verification', async () => {
      const mockCreated = {
        id: 'pat-1',
        profile_id: studentProfile1.id,
        ...validPatent,
        verificationStatus: 'pending',
        isPrivate: true,
      };

      vi.spyOn(PatentRepository, 'create').mockResolvedValueOnce(mockCreated);

      const res = await request(app)
        .post('/api/patents')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send(validPatent);

      expect(res.status).toBe(HttpStatus.CREATED);
      expect(res.body.success).toBe(true);
      expect(res.body.data.title).toBe(validPatent.title);
      expect(res.body.data.isPrivate).toBe(true);
      expect(PatentRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          profileId: studentProfile1.id,
          verificationStatus: 'pending',
          isPrivate: true,
        }),
        true
      );
    });

    it('GET /api/patents should return student patents', async () => {
      vi.spyOn(PatentRepository, 'findByProfileId').mockResolvedValueOnce([
        { id: 'pat-1', title: 'Patent 1' },
      ]);

      const res = await request(app)
        .get('/api/patents')
        .set('Authorization', `Bearer ${tokenStudent1}`);

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.data).toHaveLength(1);
    });

    it('PUT /api/patents/:id should update patent', async () => {
      const existing = { id: 'pat-1', profile_id: studentProfile1.id, title: 'Old Patent' };
      const updated = { ...existing, title: 'Updated Patent' };

      vi.spyOn(PatentRepository, 'findById').mockResolvedValueOnce(existing);
      vi.spyOn(PatentRepository, 'update').mockResolvedValueOnce(updated);

      const res = await request(app)
        .put('/api/patents/pat-1')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send({ title: 'Updated Patent' });

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.data.title).toBe('Updated Patent');
    });

    it('DELETE /api/patents/:id should delete patent', async () => {
      const existing = { id: 'pat-1', profile_id: studentProfile1.id };
      vi.spyOn(PatentRepository, 'findById').mockResolvedValueOnce(existing);
      vi.spyOn(PatentRepository, 'delete').mockResolvedValueOnce(true);

      const res = await request(app)
        .delete('/api/patents/pat-1')
        .set('Authorization', `Bearer ${tokenStudent1}`);

      expect(res.status).toBe(HttpStatus.OK);
    });
  });

  describe('Validation & Date Ordering', () => {
    it('should reject grantDate prior to filingDate', async () => {
      const res = await request(app)
        .post('/api/patents')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send({
          title: 'Patent Title',
          inventors: ['Inventor 1'],
          patentNumber: 'US-12345',
          filingDate: '2025-06-01',
          grantDate: '2024-01-01',
        });

      expect(res.status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
      expect(res.body.error.code).toBe(ErrorCode.VALIDATION_ERROR);
    });
  });

  describe('Privacy & Ownership Enforcement', () => {
    it('should block Student 2 from accessing Student 1 patent', async () => {
      const patS1 = { id: 'pat-s1', profile_id: studentProfile1.id, title: 'Proprietary IP' };
      vi.spyOn(PatentRepository, 'findById').mockResolvedValueOnce(patS1);

      const res = await request(app)
        .get(`/api/patents/${patS1.id}`)
        .set('Authorization', `Bearer ${tokenStudent2}`);

      expect(res.status).toBe(HttpStatus.FORBIDDEN);
    });
  });

  describe('Verification Permissions', () => {
    it('should allow admin to verify patent', async () => {
      const existing = { id: 'pat-1', profile_id: studentProfile1.id, verificationStatus: 'pending' };
      vi.spyOn(PatentRepository, 'findById').mockResolvedValueOnce(existing);
      vi.spyOn(PatentRepository, 'update').mockResolvedValueOnce({ ...existing, verificationStatus: 'verified' });

      const res = await request(app)
        .patch('/api/patents/pat-1/verify')
        .set('Authorization', `Bearer ${tokenAdmin}`)
        .send({ status: 'verified' });

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.data.verificationStatus).toBe('verified');
    });

    it('should reject non-admin from verifying patent', async () => {
      const res = await request(app)
        .patch('/api/patents/pat-1/verify')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send({ status: 'verified' });

      expect(res.status).toBe(HttpStatus.FORBIDDEN);
    });
  });
});
