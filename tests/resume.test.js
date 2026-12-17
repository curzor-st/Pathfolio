import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import { env } from '../src/config/env.js';
import { HttpStatus } from '../src/constants/httpStatusCodes.js';
import { ProfileRepository } from '../src/repositories/profile.repository.js';
import { EducationRepository } from '../src/repositories/education.repository.js';
import { SkillRepository } from '../src/repositories/skill.repository.js';
import { ProjectRepository } from '../src/repositories/project.repository.js';
import { InternshipRepository } from '../src/repositories/internship.repository.js';
import { CertificateRepository } from '../src/repositories/certificate.repository.js';
import { AchievementRepository } from '../src/repositories/achievement.repository.js';
import { ResumeDataService, formatDateRange, formatResumeDate } from '../src/services/resumeData.service.js';
import { HtmlResumeGenerator, escapeHtml } from '../src/services/htmlResumeGenerator.service.js';
import { PdfGeneratorService, sanitizeText } from '../src/services/pdfGenerator.service.js';

describe('Phase 7: Professional Resume Generator', () => {
  const studentUser = { id: '00000000-0000-0000-0000-000000000001', email: 'alex@example.com' };

  const studentProfile = {
    id: '11111111-1111-1111-1111-111111111111',
    user_id: studentUser.id,
    role: 'student',
    first_name: 'Alex',
    last_name: 'Rivera',
    email: studentUser.email,
    headline: 'Distributed Systems & Cloud Infrastructure Engineer',
    bio: 'Passionate computer science student experienced in designing resilient distributed systems, Go microservices, and Kubernetes clusters.',
    college: 'Stanford University',
    department: 'Computer Science',
    degree: 'B.S. in Computer Science',
    study_start_year: 2022,
    expected_graduation_year: 2026,
    phone: '+1 (555) 019-2834',
    location: 'San Francisco, CA',
    website_url: 'https://alexrivera.dev',
    github_url: 'https://github.com/alexrivera',
    linkedin_url: 'https://linkedin.com/in/alexrivera',
    avatar_url: 'https://placeholder.supabase.co/storage/v1/object/public/profile-images/alex.png',
    is_active: true,
  };

  const mockEducation = [
    {
      id: 'edu-1',
      profile_id: studentProfile.id,
      institution: 'Stanford University',
      degree: 'B.S. in Computer Science',
      field_of_study: 'Systems and Security',
      start_date: '2022-09-01',
      end_date: '2026-06-15',
      is_current: true,
      gpa: 3.92,
      max_gpa: 4.0,
      activities: 'ACM Chapter Lead, Distributed Systems Club',
      description: 'Coursework in Distributed Systems, Operating Systems, Computer Networks.',
    },
  ];

  const mockSkills = [
    { id: 'sk-1', name: 'Go', category: 'Languages', proficiency_level: 'advanced', years_of_experience: 3 },
    { id: 'sk-2', name: 'Python', category: 'Languages', proficiency_level: 'expert', years_of_experience: 4 },
    { id: 'sk-3', name: 'Kubernetes', category: 'Cloud & DevOps', proficiency_level: 'advanced', years_of_experience: 2 },
    { id: 'sk-4', name: 'Docker', category: 'Cloud & DevOps', proficiency_level: 'advanced', years_of_experience: 3 },
    { id: 'sk-5', name: 'PostgreSQL', category: 'Databases', proficiency_level: 'advanced', years_of_experience: 3 },
  ];

  const mockProjects = [
    {
      id: 'proj-1',
      profile_id: studentProfile.id,
      title: 'Distributed Raft Key-Value Store',
      tagline: 'High-availability partitioned consensus key-value store in Go',
      description: 'Implemented Raft consensus algorithm with leader election, log replication, and automated cluster recovery handling net-splits.',
      role: 'Lead Architect',
      technologies: ['Go', 'Raft', 'gRPC', 'Protobuf'],
      startDate: '2024-01-10',
      endDate: '2024-05-15',
      repositoryUrl: 'https://github.com/alexrivera/raft-kv',
      projectUrl: 'https://raft-kv.alexrivera.dev',
    },
    {
      id: 'proj-2',
      profile_id: studentProfile.id,
      title: 'Cloud Native Telemetry Mesh',
      tagline: 'OpenTelemetry agent with eBPF network tracing',
      description: 'Constructed kernel-level eBPF probes streaming TCP metrics to Prometheus with sub-millisecond overhead.',
      role: 'Core Contributor',
      technologies: ['C', 'eBPF', 'Go', 'Prometheus'],
      startDate: '2024-06-01',
      endDate: '2024-09-01',
      repositoryUrl: 'https://github.com/alexrivera/telemetry-mesh',
    },
  ];

  const mockInternships = [
    {
      id: 'intern-1',
      profile_id: studentProfile.id,
      company: 'Google',
      role: 'Software Engineering Intern',
      location: 'Mountain View, CA',
      startDate: '2024-06-01',
      endDate: '2024-08-31',
      isCurrent: false,
      description: 'Engineered distributed cache invalidation pipelines on Cloud Spanner, decreasing replication lag by 32%.',
      skillsGained: ['Go', 'Spanner', 'Distributed Systems'],
    },
  ];

  const mockCertificates = [
    {
      id: 'cert-1',
      profile_id: studentProfile.id,
      title: 'Certified Kubernetes Administrator (CKA)',
      issuer: 'Linux Foundation & CNCF',
      issueDate: '2024-03-15',
      expirationDate: '2027-03-15',
      credentialId: 'CKA-883921',
      credentialUrl: 'https://www.credly.com/badges/sample-cka',
    },
  ];

  const mockAchievements = [
    {
      id: 'ach-1',
      profile_id: studentProfile.id,
      title: '1st Place Winner - Stanford Hackathon 2024',
      organization: 'Stanford University',
      date: '2024-04-12',
      description: 'Built autonomous edge consensus robot network within 36 hours.',
    },
  ];

  let studentToken;

  beforeEach(() => {
    vi.restoreAllMocks();

    studentToken = jwt.sign(
      { sub: studentUser.id, email: studentUser.email, role: 'student' },
      env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    vi.spyOn(ProfileRepository, 'findByUserId').mockResolvedValue(studentProfile);
    vi.spyOn(EducationRepository, 'findByProfileId').mockResolvedValue(mockEducation);
    vi.spyOn(SkillRepository, 'findByProfileId').mockResolvedValue(mockSkills);
    vi.spyOn(ProjectRepository, 'findByProfileId').mockResolvedValue(mockProjects);
    vi.spyOn(InternshipRepository, 'findByProfileId').mockResolvedValue(mockInternships);
    vi.spyOn(CertificateRepository, 'findByProfileId').mockResolvedValue(mockCertificates);
    vi.spyOn(AchievementRepository, 'findByProfileId').mockResolvedValue(mockAchievements);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // ============================================================================
  // 1. Authentication & Route Guards
  // ============================================================================
  describe('Authentication & Access Control', () => {
    it('should return 401 Unauthorized when accessing /api/v1/resume/preview without token', async () => {
      const res = await request(app).get('/api/v1/resume/preview');
      expect(res.status).toBe(HttpStatus.UNAUTHORIZED);
    });

    it('should return 401 Unauthorized when accessing /api/v1/resume/view without token', async () => {
      const res = await request(app).get('/api/v1/resume/view');
      expect(res.status).toBe(HttpStatus.UNAUTHORIZED);
    });

    it('should return 401 Unauthorized when accessing /api/v1/resume/pdf without token', async () => {
      const res = await request(app).get('/api/v1/resume/pdf');
      expect(res.status).toBe(HttpStatus.UNAUTHORIZED);
    });
  });

  // ============================================================================
  // 2. Data Aggregator Service & Source of Truth
  // ============================================================================
  describe('ResumeDataService & Source of Truth', () => {
    it('should aggregate portfolio data strictly from saved database records', async () => {
      const resume = await ResumeDataService.getResumeData(studentUser.id);

      expect(resume.personalInfo.fullName).toBe('Alex Rivera');
      expect(resume.personalInfo.headline).toContain('Distributed Systems');
      expect(resume.personalInfo.email).toBe(studentProfile.email);
      expect(resume.personalInfo.phone).toBe(studentProfile.phone);

      // Verify source data
      expect(resume.data.education).toHaveLength(1);
      expect(resume.data.education[0].institution).toBe('Stanford University');
      expect(resume.data.education[0].gpa).toBe('3.92 / 4');

      expect(resume.data.projects).toHaveLength(2);
      expect(resume.data.projects[0].title).toBe('Distributed Raft Key-Value Store');
      expect(resume.data.projects[0].technologies).toContain('Go');

      expect(resume.data.internships).toHaveLength(1);
      expect(resume.data.internships[0].company).toBe('Google');

      expect(resume.data.certificates).toHaveLength(1);
      expect(resume.data.certificates[0].title).toContain('CKA');

      expect(resume.data.achievements).toHaveLength(1);
      expect(resume.data.achievements[0].title).toContain('1st Place Winner');

      // Verify skills categorized
      expect(resume.data.skillsByCategory.Languages).toHaveLength(2);
      expect(resume.data.skillsByCategory['Cloud & DevOps']).toHaveLength(2);
      expect(resume.metadata.portfolioSourceOfTruth).toBe(true);
    });

    it('should fall back gracefully to profile academic fields if education table is empty', async () => {
      vi.spyOn(EducationRepository, 'findByProfileId').mockResolvedValue([]);

      const resume = await ResumeDataService.getResumeData(studentUser.id);
      expect(resume.data.education).toHaveLength(1);
      expect(resume.data.education[0].institution).toBe('Stanford University');
      expect(resume.data.education[0].degree).toBe('B.S. in Computer Science');
      expect(resume.data.education[0].dateRange).toBe('2022 – 2026');
    });

    it('should filter items when selected IDs are specified', async () => {
      const resume = await ResumeDataService.getResumeData(studentUser.id, {
        selectedProjectIds: ['proj-1'],
        selectedSkillIds: ['sk-1', 'sk-3'],
      });

      expect(resume.data.projects).toHaveLength(1);
      expect(resume.data.projects[0].id).toBe('proj-1');

      const allSkills = Object.values(resume.data.skillsByCategory).flat();
      expect(allSkills).toHaveLength(2);
      expect(allSkills.map(s => s.name)).toContain('Go');
      expect(allSkills.map(s => s.name)).toContain('Kubernetes');
    });
  });

  // ============================================================================
  // 3. Selectable Sections & Customization
  // ============================================================================
  describe('Selectable Sections & Customization', () => {
    it('should cleanly omit sections disabled by student preference', async () => {
      const resume = await ResumeDataService.getResumeData(studentUser.id, {
        sections: {
          summary: false,
          achievements: false,
          certificates: false,
          internships: false,
        },
      });

      expect(resume.sections.summary).toBe(false);
      expect(resume.sections.achievements).toBe(false);
      expect(resume.sections.certificates).toBe(false);
      expect(resume.sections.internships).toBe(false);

      expect(resume.sections.projects).toBe(true);
      expect(resume.sections.education).toBe(true);
      expect(resume.sections.skills).toBe(true);
    });

    it('should respect contact privacy options', async () => {
      const resume = await ResumeDataService.getResumeData(studentUser.id, {
        contactOptions: {
          includePhone: false,
          includeLinks: false,
        },
      });

      expect(resume.personalInfo.phone).toBeNull();
      expect(resume.personalInfo.links).toHaveLength(0);
      expect(resume.personalInfo.email).toBe(studentProfile.email);
    });
  });

  // ============================================================================
  // 4. Graceful Handling of Missing Optional Fields
  // ============================================================================
  describe('Graceful Handling of Missing Optional Fields', () => {
    it('should handle student profile with missing headline, bio, phone, links, and GPA', async () => {
      const sparseProfile = {
        id: 'sparse-1',
        user_id: studentUser.id,
        first_name: 'Morgan',
        last_name: 'Lee',
        headline: null,
        bio: null,
        phone: null,
        location: null,
        website_url: null,
        github_url: null,
        linkedin_url: null,
      };

      vi.spyOn(ProfileRepository, 'findByUserId').mockResolvedValue(sparseProfile);
      vi.spyOn(EducationRepository, 'findByProfileId').mockResolvedValue([
        {
          id: 'edu-sparse',
          institution: 'City College',
          degree: 'Associate Degree',
          start_date: '2023-01-01',
          end_date: null,
          is_current: true,
          gpa: null,
          description: null,
        },
      ]);
      vi.spyOn(InternshipRepository, 'findByProfileId').mockResolvedValue([]);
      vi.spyOn(CertificateRepository, 'findByProfileId').mockResolvedValue([]);
      vi.spyOn(AchievementRepository, 'findByProfileId').mockResolvedValue([]);

      const resume = await ResumeDataService.getResumeData(studentUser.id);

      expect(resume.personalInfo.fullName).toBe('Morgan Lee');
      expect(resume.personalInfo.headline).toBe('');
      expect(resume.personalInfo.summary).toBeNull();
      expect(resume.personalInfo.phone).toBeNull();
      expect(resume.data.education[0].gpa).toBeNull();
      expect(resume.data.education[0].dateRange).toBe('Jan 2023 – Present');
      expect(resume.sections.certificates).toBe(false);
      expect(resume.sections.achievements).toBe(false);
    });

    it('should format date ranges accurately with formatDateRange helper', () => {
      expect(formatDateRange('2024-05-01', '2024-08-31', false)).toBe('May 2024 – Aug 2024');
      expect(formatDateRange('2023-09-01', null, true)).toBe('Sep 2023 – Present');
      expect(formatDateRange(null, null, false)).toBe('');
      expect(formatResumeDate('2024-01-15')).toBe('Jan 2024');
    });
  });

  // ============================================================================
  // 5. Special Characters & XSS Safety
  // ============================================================================
  describe('Special Characters & XSS Sanitization', () => {
    it('should sanitize HTML tags and escape dangerous characters in HTML preview', () => {
      const dangerousString = '<script>alert("XSS")</script> & "quotes" \'apostrophe\' <img src=x onerror=alert(1)>';
      const safe = escapeHtml(dangerousString);

      expect(safe).not.toContain('<script>');
      expect(safe).toContain('&lt;script&gt;');
      expect(safe).toContain('&amp;');
      expect(safe).toContain('&quot;');
      expect(safe).toContain('&#39;');
    });

    it('should sanitize raw text for PDF generation without crashing on accents, symbols, or tags', () => {
      const testString = '<b>Lead Engineer</b> & C++ / C# Specialist • Renée d\'Artois <script>alert()</script>';
      const sanitized = sanitizeText(testString);

      expect(sanitized).not.toContain('<b>');
      expect(sanitized).not.toContain('<script>');
      expect(sanitized).toContain('Lead Engineer & C++ / C# Specialist • Renée d\'Artois alert()');
    });
  });

  // ============================================================================
  // 6. Binary PDF Generation via PDFKit
  // ============================================================================
  describe('Binary PDF Generation (PdfGeneratorService)', () => {
    it('should generate valid binary vector PDF buffer with "modern" template', async () => {
      const resume = await ResumeDataService.getResumeData(studentUser.id, { template: 'modern' });
      const pdfBuffer = await PdfGeneratorService.generate(resume);

      expect(Buffer.isBuffer(pdfBuffer)).toBe(true);
      expect(pdfBuffer.length).toBeGreaterThan(1000);
      // Verify PDF standard header
      expect(pdfBuffer.slice(0, 5).toString('ascii')).toBe('%PDF-');
    });

    it('should generate valid binary vector PDF buffer with "classic" template', async () => {
      const resume = await ResumeDataService.getResumeData(studentUser.id, { template: 'classic' });
      const pdfBuffer = await PdfGeneratorService.generate(resume);

      expect(Buffer.isBuffer(pdfBuffer)).toBe(true);
      expect(pdfBuffer.length).toBeGreaterThan(1000);
      expect(pdfBuffer.slice(0, 5).toString('ascii')).toBe('%PDF-');
    });

    it('should generate valid binary vector PDF buffer with "minimal" template', async () => {
      const resume = await ResumeDataService.getResumeData(studentUser.id, { template: 'minimal' });
      const pdfBuffer = await PdfGeneratorService.generate(resume);

      expect(Buffer.isBuffer(pdfBuffer)).toBe(true);
      expect(pdfBuffer.length).toBeGreaterThan(1000);
      expect(pdfBuffer.slice(0, 5).toString('ascii')).toBe('%PDF-');
    });
  });

  // ============================================================================
  // 7. Multi-Page Resumes & Page Break Handling
  // ============================================================================
  describe('Multi-Page Resumes & Correct Page Breaks', () => {
    it('should generate multi-page PDF gracefully when student has extensive records', async () => {
      // Create 8 rich projects with extensive descriptions to trigger multiple pages
      const largeProjects = Array.from({ length: 8 }).map((_, idx) => ({
        id: `large-proj-${idx}`,
        profile_id: studentProfile.id,
        title: `Enterprise Production System #${idx + 1}`,
        role: 'Principal Staff Engineer',
        tagline: 'High throughput transactional indexing architecture',
        description: 'Designed and deployed multi-region active-active cluster processing over 250,000 transactions per second. Implemented consensus telemetry, distributed transactions, Raft state machines, and end-to-end zero-trust mutual TLS encryption across heterogeneous clouds.',
        technologies: ['Go', 'Rust', 'Kubernetes', 'Raft', 'gRPC', 'PostgreSQL', 'Prometheus'],
        startDate: '2023-01-01',
        endDate: '2023-12-31',
      }));

      const largeInternships = Array.from({ length: 4 }).map((_, idx) => ({
        id: `large-intern-${idx}`,
        profile_id: studentProfile.id,
        company: `Tech Enterprise ${idx + 1}`,
        role: 'Distributed Systems Engineer',
        location: 'Remote',
        startDate: '2022-01-01',
        endDate: '2022-08-31',
        description: 'Scaled microservices mesh across multi-tenant clusters. Automated canary deployments and automated fault injection drills.',
        skillsGained: ['Go', 'Docker', 'Kubernetes', 'Spanner'],
      }));

      vi.spyOn(ProjectRepository, 'findByProfileId').mockResolvedValue(largeProjects);
      vi.spyOn(InternshipRepository, 'findByProfileId').mockResolvedValue(largeInternships);

      const resume = await ResumeDataService.getResumeData(studentUser.id);
      const pdfBuffer = await PdfGeneratorService.generate(resume);

      expect(Buffer.isBuffer(pdfBuffer)).toBe(true);
      expect(pdfBuffer.length).toBeGreaterThan(4000);
      expect(pdfBuffer.slice(0, 5).toString('ascii')).toBe('%PDF-');
      // Assert PDF object tree contains multiple pages
      expect(pdfBuffer.toString('ascii')).toMatch(/\/Type\s*\/Pages/);
      expect(pdfBuffer.toString('ascii')).toMatch(/\/Count\s+[2-9]/);
    });
  });

  // ============================================================================
  // 8. Empty Sections
  // ============================================================================
  describe('Empty Sections Handling', () => {
    it('should generate PDF without errors when all optional sections are empty', async () => {
      vi.spyOn(EducationRepository, 'findByProfileId').mockResolvedValue([]);
      vi.spyOn(SkillRepository, 'findByProfileId').mockResolvedValue([]);
      vi.spyOn(ProjectRepository, 'findByProfileId').mockResolvedValue([]);
      vi.spyOn(InternshipRepository, 'findByProfileId').mockResolvedValue([]);
      vi.spyOn(CertificateRepository, 'findByProfileId').mockResolvedValue([]);
      vi.spyOn(AchievementRepository, 'findByProfileId').mockResolvedValue([]);

      const bareProfile = {
        id: 'bare-1',
        user_id: studentUser.id,
        first_name: 'Jordan',
        last_name: 'Taylor',
        headline: 'Student',
        bio: null,
        college: null,
      };
      vi.spyOn(ProfileRepository, 'findByUserId').mockResolvedValue(bareProfile);

      const resume = await ResumeDataService.getResumeData(studentUser.id);
      const pdfBuffer = await PdfGeneratorService.generate(resume);

      expect(Buffer.isBuffer(pdfBuffer)).toBe(true);
      expect(pdfBuffer.slice(0, 5).toString('ascii')).toBe('%PDF-');

      const html = HtmlResumeGenerator.render(resume);
      expect(html).toContain('Jordan Taylor');
      expect(html).not.toContain('class="section-projects"');
      expect(html).not.toContain('class="section-certificates"');
      expect(html).not.toContain('class="section-achievements"');
    });
  });

  // ============================================================================
  // 9. Responsive HTML Preview & Print-Friendly Layout
  // ============================================================================
  describe('Responsive HTML Preview & Print Layout', () => {
    it('should render print-friendly HTML document with media print styling', async () => {
      const resume = await ResumeDataService.getResumeData(studentUser.id, { template: 'modern' });
      const html = HtmlResumeGenerator.render(resume);

      expect(html).toContain('<!DOCTYPE html>');
      expect(html).toContain('Alex Rivera');
      expect(html).toContain('@media print');
      expect(html).toContain('page-break-inside: avoid');
      expect(html).toContain('window.print()');
      expect(html).toContain('Download Vector PDF');
    });

    it('should render classic serif template when requested', async () => {
      const resume = await ResumeDataService.getResumeData(studentUser.id, { template: 'classic' });
      const html = HtmlResumeGenerator.render(resume);

      expect(html).toContain('template-classic');
      expect(html).toContain('Georgia, "Times New Roman"');
    });
  });

  // ============================================================================
  // 10. API Endpoints Integration Tests
  // ============================================================================
  describe('API Endpoints: /api/v1/resume', () => {
    it('GET /api/v1/resume/preview should return JSON structured resume preview', async () => {
      const res = await request(app)
        .get('/api/v1/resume/preview')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.success).toBe(true);
      expect(res.body.data.personalInfo.fullName).toBe('Alex Rivera');
      expect(res.body.data.data.projects).toHaveLength(2);
    });

    it('GET /api/v1/resume/preview?format=html should return HTML preview', async () => {
      const res = await request(app)
        .get('/api/v1/resume/preview?format=html')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.headers['content-type']).toContain('text/html');
      expect(res.text).toContain('Alex Rivera - Resume');
    });

    it('POST /api/v1/resume/preview should accept custom sections and options', async () => {
      const res = await request(app)
        .post('/api/v1/resume/preview')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          template: 'classic',
          sections: {
            certificates: false,
            achievements: false,
          },
        });

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.data.template).toBe('classic');
      expect(res.body.data.sections.certificates).toBe(false);
    });

    it('GET /api/v1/resume/view should render standalone print-friendly HTML page', async () => {
      const res = await request(app)
        .get('/api/v1/resume/view?template=modern')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.headers['content-type']).toContain('text/html');
      expect(res.text).toContain('resume-sheet');
      expect(res.text).toContain('Alex Rivera');
    });

    it('GET /api/v1/resume/pdf should download valid binary vector PDF file', async () => {
      const res = await request(app)
        .get('/api/v1/resume/pdf?template=modern')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.headers['content-type']).toBe('application/pdf');
      expect(res.headers['content-disposition']).toContain('attachment');
      expect(res.headers['content-disposition']).toContain('Alex_Rivera_Resume.pdf');
      expect(res.body.slice(0, 5).toString('ascii')).toBe('%PDF-');
    });

    it('POST /api/v1/resume/pdf should generate PDF with custom section options and inline display', async () => {
      const res = await request(app)
        .post('/api/v1/resume/pdf?inline=true')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          template: 'classic',
          accentColor: '#0f766e',
          sections: {
            summary: true,
            education: true,
            skills: true,
            projects: true,
            internships: true,
            certificates: true,
            achievements: true,
            publications: false,
            patents: false,
          },
        });

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.headers['content-type']).toBe('application/pdf');
      expect(res.headers['content-disposition']).toContain('inline');
      expect(res.body.slice(0, 5).toString('ascii')).toBe('%PDF-');
    });

    it('should reject invalid template option with 422 Unprocessable Entity', async () => {
      const res = await request(app)
        .post('/api/v1/resume/preview')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          template: 'invalid-nonexistent-template',
        });

      expect(res.status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
      expect(res.body.success).toBe(false);
    });
  });
});
