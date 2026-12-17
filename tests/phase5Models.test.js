import { describe, it, expect } from 'vitest';
import { Certificate } from '../src/models/certificate.model.js';
import { Internship } from '../src/models/internship.model.js';
import { Achievement } from '../src/models/achievement.model.js';
import { Publication } from '../src/models/publication.model.js';
import { Patent } from '../src/models/patent.model.js';

describe('Phase 5 Mongoose Models Schema & Validation', () => {
  describe('Certificate Model', () => {
    it('should validate valid certificate successfully with defaults', async () => {
      const cert = new Certificate({
        student: 's1',
        title: 'CKA: Certified Kubernetes Administrator',
        issuer: 'Cloud Native Computing Foundation',
        issueDate: '2025-01-10',
        expirationDate: '2028-01-10',
        credentialUrl: 'https://www.credly.com/badges/sample',
        documentReference: '/uploads/cka.pdf',
      });

      const err = await cert.validate().catch(e => e);
      expect(err).toBeUndefined();
      expect(cert.isPrivate).toBe(true); // Private by default
      expect(cert.verificationStatus).toBe('pending'); // Never claimed authentic without verification
    });

    it('should reject expirationDate prior to issueDate', async () => {
      const cert = new Certificate({
        student: 's1',
        title: 'Cert',
        issuer: 'Issuer',
        issueDate: '2025-06-01',
        expirationDate: '2024-01-01',
      });

      const err = await cert.validate().catch(e => e);
      expect(err).toBeDefined();
      expect(err.errors.expirationDate).toBeDefined();
    });
  });

  describe('Internship Model', () => {
    it('should validate valid internship successfully', async () => {
      const intern = new Internship({
        student: 's1',
        company: 'Google',
        role: 'Software Engineering Intern',
        description: 'Designed distributed indexing pipeline using Spanner and Go.',
        startDate: '2025-05-01',
        endDate: '2025-08-01',
        skillsGained: ['Go', 'Spanner'],
      });

      const err = await intern.validate().catch(e => e);
      expect(err).toBeUndefined();
      expect(intern.isPrivate).toBe(true);
      expect(intern.verificationStatus).toBe('pending');
    });

    it('should require company, role, description, and startDate', async () => {
      const intern = new Internship({ student: 's1' });
      const err = await intern.validate().catch(e => e);
      expect(err).toBeDefined();
      expect(err.errors.company).toBeDefined();
      expect(err.errors.role).toBeDefined();
      expect(err.errors.description).toBeDefined();
      expect(err.errors.startDate).toBeDefined();
    });
  });

  describe('Achievement Model', () => {
    it('should validate valid achievement successfully', async () => {
      const ach = new Achievement({
        student: 's1',
        title: 'National Merit Scholar',
        description: 'Ranked in the top 0.5% nationally for academic distinction.',
        organization: 'National Merit Scholarship Corporation',
        date: '2024-10-15',
        evidenceReference: '/uploads/merit-cert.pdf',
      });

      const err = await ach.validate().catch(e => e);
      expect(err).toBeUndefined();
      expect(ach.isPrivate).toBe(true);
      expect(ach.verificationStatus).toBe('pending');
    });
  });

  describe('Publication Model', () => {
    it('should validate valid publication with authors', async () => {
      const pub = new Publication({
        student: 's1',
        title: 'Resilient Microservice Orchestration',
        authors: ['Alex Rivera', 'Dr. Smith'],
        venue: 'ACM SIGOPS Operating Systems Review',
        date: '2025-03-20',
        doiUrl: 'https://doi.org/10.1145/sample',
      });

      const err = await pub.validate().catch(e => e);
      expect(err).toBeUndefined();
      expect(pub.isPrivate).toBe(true);
      expect(pub.authors).toHaveLength(2);
    });

    it('should reject publication without authors', async () => {
      const pub = new Publication({
        student: 's1',
        title: 'Title',
        authors: [],
        venue: 'Venue',
        date: '2025-01-01',
      });

      const err = await pub.validate().catch(e => e);
      expect(err).toBeDefined();
      expect(err.errors.authors).toBeDefined();
    });
  });

  describe('Patent Model', () => {
    it('should validate valid patent with inventors and status', async () => {
      const pat = new Patent({
        student: 's1',
        title: 'Low-Power Edge Encryption Hardware Accelerator',
        inventors: ['Alex Rivera'],
        patentNumber: 'US-2025-998877',
        filingDate: '2025-02-01',
        status: 'applied',
      });

      const err = await pat.validate().catch(e => e);
      expect(err).toBeUndefined();
      expect(pat.isPrivate).toBe(true);
      expect(pat.status).toBe('applied');
    });

    it('should reject grantDate prior to filingDate', async () => {
      const pat = new Patent({
        student: 's1',
        title: 'Patent',
        inventors: ['Alex'],
        patentNumber: '123',
        filingDate: '2025-06-01',
        grantDate: '2024-01-01',
      });

      const err = await pat.validate().catch(e => e);
      expect(err).toBeDefined();
      expect(err.errors.grantDate).toBeDefined();
    });
  });
});
