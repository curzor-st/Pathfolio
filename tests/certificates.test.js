import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import { env } from '../src/config/env.js';
import { ProfileRepository } from '../src/repositories/profile.repository.js';
import { CertificateRepository } from '../src/repositories/certificate.repository.js';
import { HttpStatus } from '../src/constants/httpStatusCodes.js';
import { ErrorCode } from '../src/constants/errorCodes.js';

describe('Phase 5: Certificates Management & Verification APIs', () => {
  const studentUser1 = { id: '00000000-0000-0000-0000-000000000001', email: 'alex@example.com' };
  const studentUser2 = { id: '00000000-0000-0000-0000-000000000002', email: 'sam@example.com' };
  const adminUser = { id: '00000000-0000-0000-0000-000000000099', email: 'admin@platform.com' };

  const studentProfile1 = {
    id: '11111111-1111-1111-1111-111111111111',
    user_id: studentUser1.id,
    role: 'student',
    is_active: true,
  };

  const studentProfile2 = {
    id: '22222222-2222-2222-2222-222222222222',
    user_id: studentUser2.id,
    role: 'student',
    is_active: true,
  };

  const adminProfile = {
    id: '99999999-9999-9999-9999-999999999999',
    user_id: adminUser.id,
    role: 'admin',
    is_active: true,
  };

  let tokenStudent1;
  let tokenStudent2;
  let tokenAdmin;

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

    tokenAdmin = jwt.sign(
      { sub: adminUser.id, email: adminUser.email },
      env.JWT_SECRET,
      { expiresIn: '1h' }
    );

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
    const validCert = {
      title: 'AWS Certified Solutions Architect',
      issuer: 'Amazon Web Services',
      issueDate: '2025-02-10',
      expirationDate: '2028-02-10',
      credentialId: 'AWS-CERT-987654',
      credentialUrl: 'https://aws.amazon.com/verify/987654',
      documentReference: '/uploads/cert-aws-sample.pdf',
    };

    it('POST /api/certificates should create certificate with pending verification and private by default', async () => {
      const mockCreated = {
        id: 'cert-1',
        profile_id: studentProfile1.id,
        ...validCert,
        verificationStatus: 'pending',
        isPrivate: true,
      };

      vi.spyOn(CertificateRepository, 'create').mockResolvedValueOnce(mockCreated);

      const res = await request(app)
        .post('/api/certificates')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send({
          ...validCert,
          verificationStatus: 'verified', // Student attempting to claim verified status
        });

      expect(res.status).toBe(HttpStatus.CREATED);
      expect(res.body.success).toBe(true);
      expect(res.body.data.title).toBe(validCert.title);
      expect(res.body.data.isPrivate).toBe(true);
      // Must NOT claim authentic without official verification:
      expect(CertificateRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          profileId: studentProfile1.id,
          verificationStatus: 'pending', // forced to pending!
          isPrivate: true,
        }),
        true
      );
    });

    it('GET /api/certificates should return student certificates', async () => {
      vi.spyOn(CertificateRepository, 'findByProfileId').mockResolvedValueOnce([
        { id: 'c1', title: 'Cert 1', isPrivate: true, verificationStatus: 'pending' },
      ]);

      const res = await request(app)
        .get('/api/certificates')
        .set('Authorization', `Bearer ${tokenStudent1}`);

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.data).toHaveLength(1);
    });

    it('PUT /api/certificates/:id should update certificate details', async () => {
      const existing = {
        id: 'c1',
        profile_id: studentProfile1.id,
        title: 'Cert 1',
        verificationStatus: 'pending',
      };
      const updated = { ...existing, title: 'Updated Cert 1' };

      vi.spyOn(CertificateRepository, 'findById').mockResolvedValueOnce(existing);
      vi.spyOn(CertificateRepository, 'update').mockResolvedValueOnce(updated);

      const res = await request(app)
        .put('/api/certificates/c1')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send({ title: 'Updated Cert 1' });

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.data.title).toBe('Updated Cert 1');
    });

    it('DELETE /api/certificates/:id should delete certificate', async () => {
      const existing = { id: 'c1', profile_id: studentProfile1.id };
      vi.spyOn(CertificateRepository, 'findById').mockResolvedValueOnce(existing);
      vi.spyOn(CertificateRepository, 'delete').mockResolvedValueOnce(true);

      const res = await request(app)
        .delete('/api/certificates/c1')
        .set('Authorization', `Bearer ${tokenStudent1}`);

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.data.deleted).toBe(true);
    });
  });

  describe('Validation & Date Constraints', () => {
    it('should reject expirationDate prior to issueDate', async () => {
      const res = await request(app)
        .post('/api/certificates')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send({
          title: 'Docker Certified Associate',
          issuer: 'Mirantis',
          issueDate: '2025-06-01',
          expirationDate: '2024-01-01',
        });

      expect(res.status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
      expect(res.body.error.code).toBe(ErrorCode.VALIDATION_ERROR);
    });

    it('should reject missing title or issuer', async () => {
      const res = await request(app)
        .post('/api/certificates')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send({
          issueDate: '2025-01-01',
        });

      expect(res.status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
    });
  });

  describe('Privacy & Cross-Student Ownership Protection', () => {
    const student1Cert = {
      id: 'cert-s1',
      profile_id: studentProfile1.id,
      title: 'Private Degree Certificate',
      isPrivate: true,
      verificationStatus: 'pending',
    };

    it('should return 403 Forbidden when Student 2 attempts to read Student 1 certificate', async () => {
      vi.spyOn(CertificateRepository, 'findById').mockResolvedValueOnce(student1Cert);

      const res = await request(app)
        .get(`/api/certificates/${student1Cert.id}`)
        .set('Authorization', `Bearer ${tokenStudent2}`);

      expect(res.status).toBe(HttpStatus.FORBIDDEN);
    });

    it('should return 403 Forbidden when Student 2 attempts to modify Student 1 certificate', async () => {
      vi.spyOn(CertificateRepository, 'findById').mockResolvedValueOnce(student1Cert);

      const res = await request(app)
        .put(`/api/certificates/${student1Cert.id}`)
        .set('Authorization', `Bearer ${tokenStudent2}`)
        .send({ title: 'Tampered' });

      expect(res.status).toBe(HttpStatus.FORBIDDEN);
    });

    it('should return 403 Forbidden when Student 2 attempts to delete Student 1 certificate', async () => {
      vi.spyOn(CertificateRepository, 'findById').mockResolvedValueOnce(student1Cert);

      const res = await request(app)
        .delete(`/api/certificates/${student1Cert.id}`)
        .set('Authorization', `Bearer ${tokenStudent2}`);

      expect(res.status).toBe(HttpStatus.FORBIDDEN);
    });
  });

  describe('Verification Authorization Permissions', () => {
    const certToVerify = {
      id: 'cert-verify-1',
      profile_id: studentProfile1.id,
      title: 'Kubernetes Administrator',
      verificationStatus: 'pending',
    };

    it('should allow administrator to assign verification status "verified"', async () => {
      vi.spyOn(CertificateRepository, 'findById').mockResolvedValueOnce(certToVerify);
      vi.spyOn(CertificateRepository, 'update').mockResolvedValueOnce({
        ...certToVerify,
        verificationStatus: 'verified',
        verifiedBy: adminUser.id,
      });

      const res = await request(app)
        .patch(`/api/certificates/${certToVerify.id}/verify`)
        .set('Authorization', `Bearer ${tokenAdmin}`)
        .send({
          status: 'verified',
          remarks: 'Verified via CNCF Credly badge',
        });

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.success).toBe(true);
      expect(res.body.data.verificationStatus).toBe('verified');
    });

    it('should block non-admin student from assigning verification status', async () => {
      const res = await request(app)
        .patch(`/api/certificates/${certToVerify.id}/verify`)
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send({
          status: 'verified',
        });

      expect(res.status).toBe(HttpStatus.FORBIDDEN);
    });
  });
});
