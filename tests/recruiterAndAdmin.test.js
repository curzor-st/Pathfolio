import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import { env } from '../src/config/env.js';
import { HttpStatus } from '../src/constants/httpStatusCodes.js';
import {
  ProfileRepository,
  SkillRepository,
  ProjectRepository,
  CertificateRepository,
  InternshipRepository,
  AchievementRepository,
  PublicationRepository,
  PatentRepository,
  EducationRepository,
  AuditLogRepository,
} from '../src/repositories/index.js';

describe('Phase 8: Recruiter and Admin Modules', () => {
  // Test User Personas
  const studentUser = {
    id: '00000000-0000-0000-0000-000000000001',
    email: 'alex.rivera@example.com',
    role: 'student',
  };

  const studentUser2 = {
    id: '00000000-0000-0000-0000-000000000002',
    email: 'samantha.chen@example.com',
    role: 'student',
  };

  const recruiterUser = {
    id: '00000000-0000-0000-0000-000000000003',
    email: 'recruiter@techcorp.example.com',
    role: 'recruiter',
  };

  const adminUser = {
    id: '00000000-0000-0000-0000-000000000004',
    email: 'admin@platform.example.com',
    role: 'admin',
  };

  const generateToken = (user) => {
    return jwt.sign(
      { sub: user.id, id: user.id, email: user.email, role: user.role },
      env.JWT_SECRET,
      { expiresIn: '2h' }
    );
  };

  const studentToken = generateToken(studentUser);
  const studentToken2 = generateToken(studentUser2);
  const recruiterToken = generateToken(recruiterUser);
  const adminToken = generateToken(adminUser);

  // Sample mock profile records
  const mockAlexProfile = {
    id: 'profile-alex-1',
    user_id: studentUser.id,
    first_name: 'Alex',
    last_name: 'Rivera',
    username: 'alexrivera',
    headline: 'Full Stack & Distributed Systems Engineer',
    bio: 'Passionate about cloud architecture and reliable software design.',
    role: 'student',
    college: 'Massachusetts Institute of Technology',
    department: 'Computer Science',
    degree: 'bachelors',
    specialization: 'Software Engineering',
    study_start_year: 2022,
    expected_graduation_year: 2026,
    email: 'alex.rivera@example.com',
    phone: '+1 555-0199',
    is_verified: true,
    is_active: true,
    portfolio_settings: {
      visibility: 'public',
      show_email: true,
      show_phone: false,
      allow_recruiter_contact: true,
      custom_slug: 'alexrivera',
    },
  };

  const mockSamProfile = {
    id: 'profile-sam-2',
    user_id: studentUser2.id,
    first_name: 'Samantha',
    last_name: 'Chen',
    username: 'samchen',
    headline: 'Machine Learning & Data Infrastructure Specialist',
    bio: 'Developing high-throughput feature stores.',
    role: 'student',
    college: 'Stanford University',
    department: 'Electrical Engineering & Computer Science',
    degree: 'masters',
    specialization: 'Artificial Intelligence',
    study_start_year: 2023,
    expected_graduation_year: 2025,
    email: 'samantha.chen@example.com',
    phone: '+1 555-0200',
    is_verified: false,
    is_active: true,
    portfolio_settings: {
      visibility: 'private', // STRICTLY PRIVATE PROFILE
      show_email: false,
      show_phone: false,
      allow_recruiter_contact: false,
      custom_slug: 'samchen',
    },
  };

  const mockRecruiterProfile = {
    id: 'profile-recruiter-3',
    user_id: recruiterUser.id,
    first_name: 'Marcus',
    last_name: 'Vance',
    role: 'recruiter',
    is_verified: true,
    is_active: true,
  };

  const mockAdminProfile = {
    id: 'profile-admin-4',
    user_id: adminUser.id,
    first_name: 'Sarah',
    last_name: 'Connor',
    role: 'admin',
    is_verified: true,
    is_active: true,
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    AuditLogRepository._clearMock();

    // Default repository mocks for persona lookup in authentication middleware
    vi.spyOn(ProfileRepository, 'findByUserId').mockImplementation(async (userId) => {
      if (userId === studentUser.id) return mockAlexProfile;
      if (userId === studentUser2.id) return mockSamProfile;
      if (userId === recruiterUser.id) return mockRecruiterProfile;
      if (userId === adminUser.id) return mockAdminProfile;
      return null;
    });

    vi.spyOn(ProfileRepository, 'findById').mockImplementation(async (id) => {
      if (id === mockAlexProfile.id || id === studentUser.id) return mockAlexProfile;
      if (id === mockSamProfile.id || id === studentUser2.id) return mockSamProfile;
      if (id === mockRecruiterProfile.id || id === recruiterUser.id) return mockRecruiterProfile;
      if (id === mockAdminProfile.id || id === adminUser.id) return mockAdminProfile;
      return null;
    });

    vi.spyOn(ProfileRepository, 'findByUsernameOrSlug').mockImplementation(async (identifier) => {
      if (identifier === 'alexrivera') return mockAlexProfile;
      if (identifier === 'samchen') return mockSamProfile;
      return null;
    });

    // Sub-record repository mocks to prevent offline timeouts
    vi.spyOn(SkillRepository, 'findByProfileId').mockResolvedValue([]);
    vi.spyOn(ProjectRepository, 'findByProfileId').mockResolvedValue([]);
    vi.spyOn(CertificateRepository, 'findByProfileId').mockResolvedValue([]);
    vi.spyOn(InternshipRepository, 'findByProfileId').mockResolvedValue([]);
    vi.spyOn(AchievementRepository, 'findByProfileId').mockResolvedValue([]);
    vi.spyOn(PublicationRepository, 'findByProfileId').mockResolvedValue([]);
    vi.spyOn(PatentRepository, 'findByProfileId').mockResolvedValue([]);
    vi.spyOn(EducationRepository, 'findByProfileId').mockResolvedValue([]);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // ============================================================================
  // 1. RECRUITER MODULE - ROLE ACCESS & PERMISSIONS
  // ============================================================================
  describe('Recruiter Role Access Control', () => {
    it('should reject unauthenticated requests to recruiter endpoints with 401', async () => {
      const res = await request(app).get('/api/v1/recruiter/students');
      expect(res.status).toBe(HttpStatus.UNAUTHORIZED);
      expect(res.body.success).toBe(false);
    });

    it('should reject student requests to recruiter endpoints with 403 Forbidden', async () => {
      const res = await request(app)
        .get('/api/v1/recruiter/students')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(HttpStatus.FORBIDDEN);
      expect(res.body.success).toBe(false);
      expect(res.body.error.message).toContain('permission');
    });

    it('should allow recruiters to access recruiter search endpoint with 200', async () => {
      vi.spyOn(ProfileRepository, 'searchPublicStudents').mockResolvedValue({
        students: [mockAlexProfile],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      });

      const res = await request(app)
        .get('/api/v1/recruiter/students')
        .set('Authorization', `Bearer ${recruiterToken}`);

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data.candidates)).toBe(true);
    });

    it('should allow platform administrators to access recruiter discovery endpoints', async () => {
      vi.spyOn(ProfileRepository, 'searchPublicStudents').mockResolvedValue({
        students: [mockAlexProfile],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      });

      const res = await request(app)
        .get('/api/v1/recruiter/students')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.success).toBe(true);
    });

    it('should provide recruiter dashboard metrics at /api/v1/recruiter/dashboard', async () => {
      vi.spyOn(ProfileRepository, 'searchPublicStudents').mockResolvedValue({
        students: [],
        total: 42,
        page: 1,
        limit: 1,
        totalPages: 42,
      });

      const res = await request(app)
        .get('/api/v1/recruiter/dashboard')
        .set('Authorization', `Bearer ${recruiterToken}`);

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.success).toBe(true);
      expect(res.body.data.totalPublicCandidates).toBe(42);
    });
  });

  // ============================================================================
  // 2. RECRUITER MODULE - SEARCH & FILTERING ENGINE
  // ============================================================================
  describe('Recruiter Candidate Search & Filtering', () => {
    it('should filter candidates by department, degree, and graduation year', async () => {
      const searchSpy = vi.spyOn(ProfileRepository, 'searchPublicStudents').mockResolvedValue({
        students: [mockAlexProfile],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      });

      const res = await request(app)
        .get('/api/v1/recruiter/students')
        .query({
          department: 'Computer Science',
          degree: 'bachelors',
          graduationYear: 2026,
        })
        .set('Authorization', `Bearer ${recruiterToken}`);

      expect(res.status).toBe(HttpStatus.OK);
      expect(searchSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          department: 'Computer Science',
          degree: 'bachelors',
          graduationYear: 2026,
        }),
        true
      );
    });

    it('should filter candidates by required skills', async () => {
      vi.spyOn(ProfileRepository, 'searchPublicStudents').mockResolvedValue({
        students: [mockAlexProfile],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      });

      vi.spyOn(SkillRepository, 'findByProfileId').mockResolvedValue([
        { id: 'sk-1', name: 'Node.js', category: 'backend', proficiency_level: 'advanced' },
        { id: 'sk-2', name: 'TypeScript', category: 'programming', proficiency_level: 'expert' },
      ]);

      const res = await request(app)
        .get('/api/v1/recruiter/students')
        .query({ skills: 'Node.js, TypeScript' })
        .set('Authorization', `Bearer ${recruiterToken}`);

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.data.candidates.length).toBe(1);
      expect(res.body.data.candidates[0].skills.map(s => s.name)).toContain('Node.js');
    });

    it('should enforce safe query limits (clamped / validated)', async () => {
      const res = await request(app)
        .get('/api/v1/recruiter/students')
        .query({ limit: 1000 }) // Exceeds safe max limit (50)
        .set('Authorization', `Bearer ${recruiterToken}`);

      expect(res.status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
      expect(res.body.success).toBe(false);
      expect(res.body.error.details.some(d => d.field === 'limit')).toBe(true);
    });

    it('should paginate results with page and limit parameters', async () => {
      vi.spyOn(ProfileRepository, 'searchPublicStudents').mockResolvedValue({
        students: [mockAlexProfile],
        total: 25,
        page: 2,
        limit: 5,
        totalPages: 5,
      });

      const res = await request(app)
        .get('/api/v1/recruiter/students')
        .query({ page: 2, limit: 5 })
        .set('Authorization', `Bearer ${recruiterToken}`);

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.data.pagination).toEqual({
        page: 2,
        limit: 5,
        total: 25,
        totalPages: 5,
      });
    });
  });

  // ============================================================================
  // 3. RECRUITER MODULE - PRIVACY ENFORCEMENT & IMMUTABILITY
  // ============================================================================
  describe('Recruiter Privacy & Immutability Enforcement', () => {
    it('should NEVER return private student profiles in search results', async () => {
      // Mock search query returning only students whose settings are public
      vi.spyOn(ProfileRepository, 'searchPublicStudents').mockImplementation(async () => {
        // Only public profiles are returned from repository
        return {
          students: [mockAlexProfile], // samantha is excluded because visibility === 'private'
          total: 1,
          page: 1,
          limit: 10,
          totalPages: 1,
        };
      });

      const res = await request(app)
        .get('/api/v1/recruiter/students')
        .set('Authorization', `Bearer ${recruiterToken}`);

      expect(res.status).toBe(HttpStatus.OK);
      const usernames = res.body.data.candidates.map(c => c.username);
      expect(usernames).toContain('alexrivera');
      expect(usernames).not.toContain('samchen');
    });

    it('should reject recruiter viewing private portfolio with 403 Forbidden', async () => {
      const res = await request(app)
        .get('/api/v1/recruiter/students/samchen')
        .set('Authorization', `Bearer ${recruiterToken}`);

      expect(res.status).toBe(HttpStatus.FORBIDDEN);
      expect(res.body.success).toBe(false);
      expect(res.body.error.message).toContain('private');
    });

    it('should mask student contact details when not permitted by student privacy settings', async () => {
      // Alex Rivera has show_email = true, show_phone = false
      vi.spyOn(ProfileRepository, 'searchPublicStudents').mockResolvedValue({
        students: [mockAlexProfile],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      });

      const res = await request(app)
        .get('/api/v1/recruiter/students')
        .set('Authorization', `Bearer ${recruiterToken}`);

      expect(res.status).toBe(HttpStatus.OK);
      const candidate = res.body.data.candidates[0];
      expect(candidate.contact.email).toBe('alex.rivera@example.com');
      expect(candidate.contact.phone).toBeNull(); // Masked by privacy settings
    });

    it('should prevent recruiters from modifying or creating student-owned data', async () => {
      vi.spyOn(SkillRepository, 'findById').mockResolvedValue({
        id: 'sk-alex-99',
        profile_id: mockAlexProfile.id,
        name: 'React',
      });

      // Recruiter attempts to create or update student skills
      const res = await request(app)
        .put('/api/v1/skills/sk-alex-99')
        .set('Authorization', `Bearer ${recruiterToken}`)
        .send({ name: 'Hacked Skill' });

      // Fails with 403 because recruiter does not own the student skill
      expect(res.status).toBe(HttpStatus.FORBIDDEN);
      expect(res.body.error.message).toContain('permission');
    });
  });

  // ============================================================================
  // 4. ADMIN MODULE - ROLE ACCESS & PERMISSIONS
  // ============================================================================
  describe('Admin Role Access Control & Security', () => {
    it('should reject unauthenticated requests to admin endpoints with 401', async () => {
      const res = await request(app).get('/api/v1/admin/dashboard');
      expect(res.status).toBe(HttpStatus.UNAUTHORIZED);
    });

    it('should reject student requests to admin endpoints with 403 Forbidden', async () => {
      const res = await request(app)
        .get('/api/v1/admin/dashboard')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(HttpStatus.FORBIDDEN);
      expect(res.body.success).toBe(false);
    });

    it('should reject recruiter requests to admin endpoints with 403 Forbidden', async () => {
      const res = await request(app)
        .get('/api/v1/admin/dashboard')
        .set('Authorization', `Bearer ${recruiterToken}`);

      expect(res.status).toBe(HttpStatus.FORBIDDEN);
      expect(res.body.success).toBe(false);
    });

    it('should allow administrators to access admin dashboard with 200', async () => {
      vi.spyOn(ProfileRepository, 'findAllForAdmin').mockResolvedValue({
        users: [mockAlexProfile, mockSamProfile, mockAdminProfile],
        total: 3,
        page: 1,
        limit: 100,
        totalPages: 1,
      });

      const res = await request(app)
        .get('/api/v1/admin/dashboard')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.success).toBe(true);
      expect(res.body.data.users).toBeDefined();
      expect(res.body.data.verifications).toBeDefined();
    });

    it('should strictly reject attempts to register as admin through public API', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: 'wannabe.admin@example.com',
          password: 'Password123!',
          firstName: 'Wannabe',
          lastName: 'Admin',
          role: 'admin', // FORBIDDEN: public register rejects admin
        });

      expect(res.status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
      expect(res.body.success).toBe(false);
    });
  });

  // ============================================================================
  // 5. ADMIN MODULE - USER ACCOUNTS MANAGEMENT & SUSPENSION
  // ============================================================================
  describe('Admin User Account Management & Suspension', () => {
    it('should list all platform users with role and status filtering', async () => {
      const listSpy = vi.spyOn(ProfileRepository, 'findAllForAdmin').mockResolvedValue({
        users: [mockAlexProfile, mockSamProfile],
        total: 2,
        page: 1,
        limit: 20,
        totalPages: 1,
      });

      const res = await request(app)
        .get('/api/v1/admin/users')
        .query({ role: 'student', status: 'active' })
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(HttpStatus.OK);
      expect(listSpy).toHaveBeenCalledWith(
        expect.objectContaining({ role: 'student', status: 'active' }),
        true
      );
    });

    it('should allow admin to suspend an active student account with audit logging', async () => {
      const updateSpy = vi.spyOn(ProfileRepository, 'updateActiveStatus').mockResolvedValue({
        ...mockAlexProfile,
        is_active: false,
      });

      const res = await request(app)
        .patch(`/api/v1/admin/users/${mockAlexProfile.id}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          action: 'suspend',
          reason: 'Terms of service violation review',
        });

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.success).toBe(true);
      expect(res.body.data.isActive).toBe(false);
      expect(updateSpy).toHaveBeenCalledWith(mockAlexProfile.id, false, true);

      // Verify audit log entry was created
      const auditTrail = await AuditLogRepository.find({ action: 'SUSPEND_USER' });
      expect(auditTrail.logs.length).toBeGreaterThanOrEqual(1);
      expect(auditTrail.logs[0].action).toBe('SUSPEND_USER');
      expect(auditTrail.logs[0].entityType).toBe('profile');
      expect(auditTrail.logs[0].changes.reason).toBe('Terms of service violation review');
    });

    it('should immediately block suspended users from accessing authenticated endpoints', async () => {
      // Mock suspended profile
      vi.spyOn(ProfileRepository, 'findByUserId').mockResolvedValue({
        ...mockAlexProfile,
        is_active: false, // ACCOUNT SUSPENDED
      });

      const res = await request(app)
        .get('/api/v1/profiles/me')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(HttpStatus.FORBIDDEN);
      expect(res.body.success).toBe(false);
      expect(res.body.error.message).toContain('deactivated');
    });

    it('should allow admin to reactivate a suspended student account', async () => {
      vi.spyOn(ProfileRepository, 'updateActiveStatus').mockResolvedValue({
        ...mockAlexProfile,
        is_active: true,
      });

      const res = await request(app)
        .patch(`/api/v1/admin/users/${mockAlexProfile.id}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          action: 'reactivate',
          reason: 'Appeal approved',
        });

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.success).toBe(true);
      expect(res.body.data.isActive).toBe(true);

      const auditTrail = await AuditLogRepository.find({ action: 'REACTIVATE_USER' });
      expect(auditTrail.logs.length).toBeGreaterThanOrEqual(1);
      expect(auditTrail.logs[0].action).toBe('REACTIVATE_USER');
    });

    it('should prevent administrators from suspending their own account', async () => {
      const res = await request(app)
        .patch(`/api/v1/admin/users/${adminUser.id}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ action: 'suspend' });

      expect(res.status).toBe(HttpStatus.BAD_REQUEST);
      expect(res.body.success).toBe(false);
      expect(res.body.error.message).toContain('cannot suspend their own');
    });
  });

  // ============================================================================
  // 6. ADMIN MODULE - RECORD VERIFICATION & AUDIT TRAIL
  // ============================================================================
  describe('Admin Record Verification & Audit Logs', () => {
    it('should list pending verifications at /api/v1/admin/verifications/pending', async () => {
      vi.spyOn(ProfileRepository, 'findAllForAdmin').mockResolvedValue({
        users: [mockSamProfile],
        total: 1,
        page: 1,
        limit: 50,
        totalPages: 1,
      });

      const res = await request(app)
        .get('/api/v1/admin/verifications/pending')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.success).toBe(true);
      expect(res.body.data.items).toBeDefined();
    });

    it('should allow admin to verify a certificate with remarks and audit trail', async () => {
      vi.spyOn(CertificateRepository, 'findById').mockResolvedValue({
        id: 'cert-1',
        profile_id: mockAlexProfile.id,
        title: 'AWS Certified Solutions Architect',
        verification_status: 'pending',
      });

      vi.spyOn(CertificateRepository, 'update').mockResolvedValue({
        id: 'cert-1',
        profile_id: mockAlexProfile.id,
        title: 'AWS Certified Solutions Architect',
        verification_status: 'verified',
        verification_remarks: 'Verified against AWS certificate registry',
      });

      const res = await request(app)
        .patch('/api/v1/admin/verifications/certificates/cert-1')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          status: 'verified',
          remarks: 'Verified against AWS certificate registry',
        });

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.success).toBe(true);
      expect(res.body.data.verification_status).toBe('verified');

      const auditTrail = await AuditLogRepository.find({ action: 'VERIFY_RECORD' });
      expect(auditTrail.logs.length).toBeGreaterThanOrEqual(1);
      expect(auditTrail.logs[0].entityType).toBe('certificates');
      expect(auditTrail.logs[0].entityId).toBe('cert-1');
    });

    it('should allow admin to reject a record with required remarks', async () => {
      vi.spyOn(InternshipRepository, 'findById').mockResolvedValue({
        id: 'intern-1',
        profile_id: mockAlexProfile.id,
        company: 'Fictional Inc',
        role: 'Intern',
        verification_status: 'pending',
      });

      vi.spyOn(InternshipRepository, 'update').mockResolvedValue({
        id: 'intern-1',
        verification_status: 'rejected',
        verification_remarks: 'Invalid reference contact',
      });

      const res = await request(app)
        .patch('/api/v1/admin/verifications/internships/intern-1')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          status: 'rejected',
          remarks: 'Invalid reference contact',
        });

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.success).toBe(true);

      const auditTrail = await AuditLogRepository.find({ action: 'REJECT_RECORD' });
      expect(auditTrail.logs.length).toBeGreaterThanOrEqual(1);
      expect(auditTrail.logs[0].entityType).toBe('internships');
    });

    it('should query immutable audit log trail at /api/v1/admin/audit-logs', async () => {
      await AuditLogRepository.create({
        userId: adminUser.id,
        action: 'MANUAL_AUDIT_TEST',
        entityType: 'system',
        entityId: '00000000-0000-0000-0000-000000000000',
        changes: { test: true },
      });

      const res = await request(app)
        .get('/api/v1/admin/audit-logs')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.success).toBe(true);
      expect(res.body.data.logs).toBeDefined();
      expect(res.body.data.logs.some(l => l.action === 'MANUAL_AUDIT_TEST')).toBe(true);
    });
  });
});
