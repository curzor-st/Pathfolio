import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import { env } from '../src/config/env.js';
import { ProfileRepository } from '../src/repositories/profile.repository.js';
import { PublicationRepository } from '../src/repositories/publication.repository.js';
import { HttpStatus } from '../src/constants/httpStatusCodes.js';

describe('Phase 5: Publications Management & Verification APIs', () => {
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
    const validPub = {
      title: 'Scalable Consensus Protocols in Byzantine Environments',
      authors: ['Alex Rivera', 'Dr. Evelyn Reed'],
      venue: 'IEEE International Conference on Distributed Computing Systems (ICDCS)',
      date: '2025-07-18',
      doiUrl: 'https://doi.org/10.1109/ICDCS.2025.123456',
      abstract: 'This paper presents a low-latency consensus mechanism for heterogeneous edge clusters.',
    };

    it('POST /api/publications should create publication with private by default and pending verification', async () => {
      const mockCreated = {
        id: 'pub-1',
        profile_id: studentProfile1.id,
        ...validPub,
        verificationStatus: 'pending',
        isPrivate: true,
      };

      vi.spyOn(PublicationRepository, 'create').mockResolvedValueOnce(mockCreated);

      const res = await request(app)
        .post('/api/publications')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send(validPub);

      expect(res.status).toBe(HttpStatus.CREATED);
      expect(res.body.success).toBe(true);
      expect(res.body.data.title).toBe(validPub.title);
      expect(res.body.data.isPrivate).toBe(true);
      expect(PublicationRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          profileId: studentProfile1.id,
          verificationStatus: 'pending',
          isPrivate: true,
        }),
        true
      );
    });

    it('GET /api/publications should return student publications', async () => {
      vi.spyOn(PublicationRepository, 'findByProfileId').mockResolvedValueOnce([
        { id: 'pub-1', title: 'Paper 1' },
      ]);

      const res = await request(app)
        .get('/api/publications')
        .set('Authorization', `Bearer ${tokenStudent1}`);

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.data).toHaveLength(1);
    });

    it('PUT /api/publications/:id should update publication', async () => {
      const existing = { id: 'pub-1', profile_id: studentProfile1.id, title: 'Old Title' };
      const updated = { ...existing, title: 'Updated Title' };

      vi.spyOn(PublicationRepository, 'findById').mockResolvedValueOnce(existing);
      vi.spyOn(PublicationRepository, 'update').mockResolvedValueOnce(updated);

      const res = await request(app)
        .put('/api/publications/pub-1')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send({ title: 'Updated Title' });

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.data.title).toBe('Updated Title');
    });

    it('DELETE /api/publications/:id should delete publication', async () => {
      const existing = { id: 'pub-1', profile_id: studentProfile1.id };
      vi.spyOn(PublicationRepository, 'findById').mockResolvedValueOnce(existing);
      vi.spyOn(PublicationRepository, 'delete').mockResolvedValueOnce(true);

      const res = await request(app)
        .delete('/api/publications/pub-1')
        .set('Authorization', `Bearer ${tokenStudent1}`);

      expect(res.status).toBe(HttpStatus.OK);
    });
  });

  describe('Privacy & Ownership Enforcement', () => {
    it('should block Student 2 from accessing Student 1 publication', async () => {
      const pubS1 = { id: 'pub-s1', profile_id: studentProfile1.id, title: 'Private Research' };
      vi.spyOn(PublicationRepository, 'findById').mockResolvedValueOnce(pubS1);

      const res = await request(app)
        .get(`/api/publications/${pubS1.id}`)
        .set('Authorization', `Bearer ${tokenStudent2}`);

      expect(res.status).toBe(HttpStatus.FORBIDDEN);
    });
  });

  describe('Verification Permissions', () => {
    it('should allow admin to verify publication', async () => {
      const existing = { id: 'pub-1', profile_id: studentProfile1.id, verificationStatus: 'pending' };
      vi.spyOn(PublicationRepository, 'findById').mockResolvedValueOnce(existing);
      vi.spyOn(PublicationRepository, 'update').mockResolvedValueOnce({ ...existing, verificationStatus: 'verified' });

      const res = await request(app)
        .patch('/api/publications/pub-1/verify')
        .set('Authorization', `Bearer ${tokenAdmin}`)
        .send({ status: 'verified' });

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.data.verificationStatus).toBe('verified');
    });

    it('should block non-admin student from verifying publication', async () => {
      const res = await request(app)
        .patch('/api/publications/pub-1/verify')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send({ status: 'verified' });

      expect(res.status).toBe(HttpStatus.FORBIDDEN);
    });
  });
});
