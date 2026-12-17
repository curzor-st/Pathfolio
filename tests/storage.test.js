import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import { env } from '../src/config/env.js';
import { HttpStatus } from '../src/constants/httpStatusCodes.js';
import { StorageBuckets } from '../src/constants/storage.js';
import { FileRepository } from '../src/repositories/file.repository.js';
import { ProfileRepository } from '../src/repositories/profile.repository.js';
import { CertificateRepository } from '../src/repositories/certificate.repository.js';
import { ProjectRepository } from '../src/repositories/project.repository.js';
import { StorageService } from '../src/services/storage.service.js';
import { sniffMimeType, validateBufferAgainstBucket } from '../src/utils/fileTypeSniffer.js';
import { generateSafeStoragePath, parseStoragePath } from '../src/utils/storagePath.js';

describe('Phase 6: Supabase Secure Storage & Binary Verification', () => {
  const studentUser1 = { id: '00000000-0000-0000-0000-000000000001', email: 'alex@example.com' };
  const studentUser2 = { id: '00000000-0000-0000-0000-000000000002', email: 'sam@example.com' };
  const adminUser = { id: '00000000-0000-0000-0000-000000000099', email: 'admin@platform.com' };

  const studentProfile1 = {
    id: '11111111-1111-1111-1111-111111111111',
    user_id: studentUser1.id,
    role: 'student',
    first_name: 'Alex',
    last_name: 'Rivera',
    avatar_url: null,
    is_active: true,
  };

  const studentProfile2 = {
    id: '22222222-2222-2222-2222-222222222222',
    user_id: studentUser2.id,
    role: 'student',
    first_name: 'Sam',
    last_name: 'Curry',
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

  // Binary Mock Buffers
  const validPdfBuffer = Buffer.from('%PDF-1.4\n%âãÏÓ\n1 0 obj\n<<\n/Type /Catalog\n>>\nendobj\ntrailer\n<<\n/Root 1 0 R\n>>\n%%EOF');
  const validPngBuffer = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52]);
  const validJpgBuffer = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00]);
  const validWebpBuffer = Buffer.from([0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38]);
  const exeBuffer = Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00]);
  const shellScriptBuffer = Buffer.from('#!/bin/sh\nrm -rf /');
  const plainTextBuffer = Buffer.from('Just plain text without headers');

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
      { sub: adminUser.id, email: adminUser.email, role: 'admin' },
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

  // ============================================================================
  // 1. Binary Magic Bytes Sniffing & Anti-Spoofing (Requirement 2 & 3)
  // ============================================================================
  describe('Requirement 2 & 3: Binary Magic Bytes Inspection & Spoofing Protection', () => {
    it('should accurately detect PDF magic bytes', () => {
      const result = sniffMimeType(validPdfBuffer);
      expect(result).not.toBeNull();
      expect(result.mimeType).toBe('application/pdf');
      expect(result.extension).toBe('.pdf');
    });

    it('should accurately detect PNG magic bytes', () => {
      const result = sniffMimeType(validPngBuffer);
      expect(result).not.toBeNull();
      expect(result.mimeType).toBe('image/png');
      expect(result.extension).toBe('.png');
    });

    it('should accurately detect JPEG magic bytes', () => {
      const result = sniffMimeType(validJpgBuffer);
      expect(result).not.toBeNull();
      expect(result.mimeType).toBe('image/jpeg');
      expect(result.extension).toBe('.jpg');
    });

    it('should accurately detect WebP magic bytes', () => {
      const result = sniffMimeType(validWebpBuffer);
      expect(result).not.toBeNull();
      expect(result.mimeType).toBe('image/webp');
      expect(result.extension).toBe('.webp');
    });

    it('should detect and reject executable binaries (PE/MZ)', () => {
      const result = sniffMimeType(exeBuffer);
      expect(result).not.toBeNull();
      expect(result.mimeType).toBe('application/x-dosexec');

      expect(() => {
        validateBufferAgainstBucket({
          buffer: exeBuffer,
          bucket: StorageBuckets.PROJECT_IMAGES,
          originalFilename: 'safe-looking.png',
        });
      }).toThrow(/Executable or script binary files are strictly prohibited/i);
    });

    it('should reject plain text disguised as an image (.png extension)', () => {
      expect(() => {
        validateBufferAgainstBucket({
          buffer: plainTextBuffer,
          bucket: StorageBuckets.PROFILE_IMAGES,
          originalFilename: 'avatar.png',
          declaredMimeType: 'image/png',
        });
      }).toThrow(/Unrecognized or invalid file binary signature/i);
    });

    it('should reject a PDF uploaded to profile-images bucket (only images permitted)', () => {
      expect(() => {
        validateBufferAgainstBucket({
          buffer: validPdfBuffer,
          bucket: StorageBuckets.PROFILE_IMAGES,
          originalFilename: 'document.pdf',
        });
      }).toThrow(/Invalid file content type "application\/pdf" for bucket "profile-images"/i);
    });

    it('should reject oversized buffers according to bucket policies', () => {
      // 2MB + 1KB buffer for profile-images
      const oversizedBuffer = Buffer.concat([
        validPngBuffer,
        Buffer.alloc(2 * 1024 * 1024 + 1024),
      ]);

      expect(() => {
        validateBufferAgainstBucket({
          buffer: oversizedBuffer,
          bucket: StorageBuckets.PROFILE_IMAGES,
          originalFilename: 'huge-avatar.png',
        });
      }).toThrow(/exceeds maximum allowed size of 2.0 MB/i);
    });
  });

  // ============================================================================
  // 2. Safe Storage Paths & User ID Isolation (Requirement 4 & 10)
  // ============================================================================
  describe('Requirement 4 & 10: Safe Storage Path Namespacing & Overwrite Prevention', () => {
    it('should namespace storage paths with authenticated user ID and random UUID', () => {
      const path1 = generateSafeStoragePath({
        userId: studentUser1.id,
        bucket: StorageBuckets.PROFILE_IMAGES,
        folder: 'avatars',
        extension: '.png',
      });

      const path2 = generateSafeStoragePath({
        userId: studentUser1.id,
        bucket: StorageBuckets.PROFILE_IMAGES,
        folder: 'avatars',
        extension: '.png',
      });

      expect(path1).toMatch(new RegExp(`^${studentUser1.id}/avatars/\\d+-[0-9a-f-]+\\.png$`));
      expect(path2).toMatch(new RegExp(`^${studentUser1.id}/avatars/\\d+-[0-9a-f-]+\\.png$`));
      // Ensure filenames are cryptographically unique
      expect(path1).not.toBe(path2);
    });

    it('should reject path traversal attempts in user ID or storage paths', () => {
      expect(() => {
        parseStoragePath('../../../etc/passwd');
      }).toThrow(/Directory traversal is prohibited/i);

      expect(() => {
        parseStoragePath('/absolute/path');
      }).toThrow(/Directory traversal is prohibited/i);
    });

    it('should parse storage path components accurately', () => {
      const parsed = parseStoragePath(`${studentUser1.id}/documents/cert-123.pdf`);
      expect(parsed.userId).toBe(studentUser1.id);
      expect(parsed.folder).toBe('documents');
      expect(parsed.fileName).toBe('cert-123.pdf');
    });
  });

  // ============================================================================
  // 3. Generic File Upload Endpoint (POST /api/v1/storage/upload)
  // ============================================================================
  describe('Requirement 1, 5, 8, 11: File Upload, Permissions & Metadata Storage', () => {
    it('should return 401 Unauthorized when uploading without JWT token', async () => {
      const res = await request(app)
        .post('/api/v1/storage/upload')
        .attach('file', validPngBuffer, 'test.png');

      expect(res.status).toBe(HttpStatus.UNAUTHORIZED);
    });

    it('should return 400 Bad Request when no file is attached', async () => {
      const res = await request(app)
        .post('/api/v1/storage/upload')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .send({ bucket: StorageBuckets.PROJECT_IMAGES });

      expect(res.status).toBe(HttpStatus.BAD_REQUEST);
      expect(res.body.error.message).toContain('No file uploaded');
    });

    it('should return 400 Bad Request when requesting an invalid bucket', async () => {
      const res = await request(app)
        .post('/api/v1/storage/upload')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .field('bucket', 'unauthorized-bucket')
        .attach('file', validPngBuffer, 'test.png');

      expect(res.status).toBe(HttpStatus.BAD_REQUEST);
      expect(res.body.error.message).toContain('Invalid storage bucket');
    });

    it('should reject disguised files where binary bytes do not match allowed formats', async () => {
      const res = await request(app)
        .post('/api/v1/storage/upload')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .field('bucket', StorageBuckets.PROJECT_IMAGES)
        .attach('file', Buffer.from('malicious script code'), 'disguised.png');

      expect(res.status).toBe(HttpStatus.BAD_REQUEST);
      expect(res.body.error.message).toContain('File content inspection failed');
    });

    it('should successfully upload valid image to public project-images bucket', async () => {
      // Mock Supabase storage client upload & getPublicUrl
      const mockStorageClient = {
        upload: vi.fn().mockResolvedValue({ data: { path: 'path' }, error: null }),
        getPublicUrl: vi.fn().mockReturnValue({
          data: { publicUrl: 'https://placeholder.supabase.co/storage/v1/object/public/project-images/sample.png' },
        }),
      };
      vi.spyOn(StorageService, 'getStorageClient').mockReturnValue({
        storage: {
          from: () => mockStorageClient,
        },
      });

      // Mock database insertion in file_records
      vi.spyOn(FileRepository, 'create').mockResolvedValue({
        id: 'rec-1',
        userId: studentUser1.id,
        profileId: studentProfile1.id,
        bucket: StorageBuckets.PROJECT_IMAGES,
        storagePath: `${studentUser1.id}/projects/sample.png`,
        fileName: 'sample.png',
        originalName: 'my-project-banner.png',
        mimeType: 'image/png',
        sizeBytes: validPngBuffer.length,
        isPrivate: false,
        publicUrl: 'https://placeholder.supabase.co/storage/v1/object/public/project-images/sample.png',
        entityType: 'project_thumbnail',
        createdAt: new Date().toISOString(),
      });

      const res = await request(app)
        .post('/api/v1/storage/upload')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .field('bucket', StorageBuckets.PROJECT_IMAGES)
        .field('entityType', 'project_thumbnail')
        .attach('file', validPngBuffer, 'my-project-banner.png');

      expect(res.status).toBe(HttpStatus.CREATED);
      expect(res.body.success).toBe(true);
      expect(res.body.data.mimeType).toBe('image/png');
      expect(res.body.data.isPrivate).toBe(false);
      expect(res.body.data.publicUrl).toContain('project-images');
      expect(FileRepository.create).toHaveBeenCalled();
    });

    it('should keep private certificates private by default with no public URL', async () => {
      const mockStorageClient = {
        upload: vi.fn().mockResolvedValue({ data: { path: 'path' }, error: null }),
        createSignedUrl: vi.fn().mockResolvedValue({
          data: { signedUrl: 'https://placeholder.supabase.co/storage/v1/object/sign/certificates/sample.pdf?token=abc' },
          error: null,
        }),
      };
      vi.spyOn(StorageService, 'getStorageClient').mockReturnValue({
        storage: {
          from: () => mockStorageClient,
        },
      });

      vi.spyOn(FileRepository, 'create').mockResolvedValue({
        id: 'rec-cert-1',
        userId: studentUser1.id,
        profileId: studentProfile1.id,
        bucket: StorageBuckets.CERTIFICATES,
        storagePath: `${studentUser1.id}/documents/sample.pdf`,
        fileName: 'sample.pdf',
        originalName: 'cka-certificate.pdf',
        mimeType: 'application/pdf',
        sizeBytes: validPdfBuffer.length,
        isPrivate: true,
        publicUrl: null,
        entityType: 'certificate_document',
        createdAt: new Date().toISOString(),
      });

      const res = await request(app)
        .post('/api/v1/storage/upload')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .field('bucket', StorageBuckets.CERTIFICATES)
        .field('entityType', 'certificate_document')
        .attach('file', validPdfBuffer, 'cka-certificate.pdf');

      expect(res.status).toBe(HttpStatus.CREATED);
      expect(res.body.success).toBe(true);
      expect(res.body.data.isPrivate).toBe(true);
      expect(res.body.data.publicUrl).toBeNull();
      expect(res.body.data.signedUrl).toContain('sign/certificates');
    });
  });

  // ============================================================================
  // 4. Short-Lived Signed URLs & Cross-Student Privacy (Requirement 6 & 7)
  // ============================================================================
  describe('Requirement 6 & 7: Short-Lived Signed URLs & Cross-Student Privacy', () => {
    const student1FileRecord = {
      id: 'file-s1-cert',
      userId: studentUser1.id,
      bucket: StorageBuckets.CERTIFICATES,
      storagePath: `${studentUser1.id}/documents/diploma.pdf`,
      isPrivate: true,
    };

    it('should generate short-lived signed URL for owner student', async () => {
      vi.spyOn(FileRepository, 'findByStoragePath').mockResolvedValue(student1FileRecord);

      const mockStorageClient = {
        createSignedUrl: vi.fn().mockResolvedValue({
          data: { signedUrl: 'https://placeholder.supabase.co/storage/v1/object/sign/certificates/diploma.pdf?token=xyz' },
          error: null,
        }),
      };
      vi.spyOn(StorageService, 'getStorageClient').mockReturnValue({
        storage: {
          from: () => mockStorageClient,
        },
      });

      const res = await request(app)
        .get('/api/v1/storage/signed-url')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .query({
          bucket: StorageBuckets.CERTIFICATES,
          path: student1FileRecord.storagePath,
          expiresIn: 300,
        });

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.success).toBe(true);
      expect(res.body.data.signedUrl).toContain('sign/certificates');
      expect(res.body.data.expiresIn).toBe(300);
      expect(res.body.data.expiresAt).toBeDefined();
    });

    it('should return 403 Forbidden when Student 2 attempts to get signed URL for Student 1 document', async () => {
      vi.spyOn(FileRepository, 'findByStoragePath').mockResolvedValue(student1FileRecord);

      const res = await request(app)
        .get('/api/v1/storage/signed-url')
        .set('Authorization', `Bearer ${tokenStudent2}`)
        .query({
          bucket: StorageBuckets.CERTIFICATES,
          path: student1FileRecord.storagePath,
        });

      expect(res.status).toBe(HttpStatus.FORBIDDEN);
      expect(res.body.error.message).toContain('permission');
    });

    it('should allow platform Administrator to generate signed URL for verification inspection', async () => {
      vi.spyOn(FileRepository, 'findByStoragePath').mockResolvedValue(student1FileRecord);

      const mockStorageClient = {
        createSignedUrl: vi.fn().mockResolvedValue({
          data: { signedUrl: 'https://placeholder.supabase.co/storage/v1/object/sign/certificates/diploma.pdf?token=admin-view' },
          error: null,
        }),
      };
      vi.spyOn(StorageService, 'getStorageClient').mockReturnValue({
        storage: {
          from: () => mockStorageClient,
        },
      });

      const res = await request(app)
        .get('/api/v1/storage/signed-url')
        .set('Authorization', `Bearer ${tokenAdmin}`)
        .query({
          bucket: StorageBuckets.CERTIFICATES,
          path: student1FileRecord.storagePath,
        });

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.data.signedUrl).toBeDefined();
    });
  });

  // ============================================================================
  // 5. Safe Deletion & Cross-Student Protection (Requirement 5 & 10)
  // ============================================================================
  describe('Requirement 5 & 10: Safe Deletion & Cross-Student File Isolation', () => {
    const student1File = {
      id: 'file-del-1',
      userId: studentUser1.id,
      bucket: StorageBuckets.PROJECT_IMAGES,
      storagePath: `${studentUser1.id}/projects/old-screen.png`,
    };

    it('should block Student 2 from deleting Student 1 file (403 Forbidden)', async () => {
      vi.spyOn(FileRepository, 'findById').mockResolvedValue(student1File);

      const res = await request(app)
        .delete(`/api/v1/storage/files/${student1File.id}`)
        .set('Authorization', `Bearer ${tokenStudent2}`);

      expect(res.status).toBe(HttpStatus.FORBIDDEN);
      expect(res.body.error.message).toContain('another user');
    });

    it('should allow owner to delete their file from database and storage', async () => {
      vi.spyOn(FileRepository, 'findById').mockResolvedValue(student1File);
      vi.spyOn(FileRepository, 'delete').mockResolvedValue(true);

      const removeMock = vi.fn().mockResolvedValue({ data: {}, error: null });
      vi.spyOn(StorageService, 'getStorageClient').mockReturnValue({
        storage: {
          from: () => ({ remove: removeMock }),
        },
      });

      const res = await request(app)
        .delete(`/api/v1/storage/files/${student1File.id}`)
        .set('Authorization', `Bearer ${tokenStudent1}`);

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.success).toBe(true);
      expect(FileRepository.delete).toHaveBeenCalledWith(student1File.id, true);
      expect(removeMock).toHaveBeenCalledWith([student1File.storagePath]);
    });
  });

  // ============================================================================
  // 6. Transactional Consistency & Rollback Compensation (Requirement 9)
  // ============================================================================
  describe('Requirement 9: Database/Storage Consistency & Failure Compensation', () => {
    it('should compensate by removing uploaded storage file if database metadata write fails', async () => {
      const removeMock = vi.fn().mockResolvedValue({ data: {}, error: null });
      const uploadMock = vi.fn().mockResolvedValue({ data: { path: 'path' }, error: null });

      vi.spyOn(StorageService, 'getStorageClient').mockReturnValue({
        storage: {
          from: () => ({
            upload: uploadMock,
            remove: removeMock,
            getPublicUrl: () => ({ data: { publicUrl: 'http://url' } }),
          }),
        },
      });

      // Simulate PostgreSQL database error (e.g. connection timeout or constraint error)
      vi.spyOn(FileRepository, 'create').mockRejectedValue(new Error('PostgreSQL connection timeout'));

      const res = await request(app)
        .post('/api/v1/storage/upload')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .field('bucket', StorageBuckets.PROJECT_IMAGES)
        .attach('file', validPngBuffer, 'test.png');

      expect(res.status).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
      expect(res.body.error.message).toContain('safely rolled back');
      // Verifies transactional compensation occurred
      expect(removeMock).toHaveBeenCalled();
    });
  });

  // ============================================================================
  // 7. Integrated Profile, Certificate, and Project Endpoints
  // ============================================================================
  describe('Integrated Entity Endpoints: Avatar, Certificate Proof & Project Thumbnail', () => {
    it('should upload avatar and update profile.avatar_url', async () => {
      const mockStorageClient = {
        upload: vi.fn().mockResolvedValue({ data: { path: 'path' }, error: null }),
        getPublicUrl: vi.fn().mockReturnValue({
          data: { publicUrl: 'https://placeholder.supabase.co/storage/v1/object/public/profile-images/alex-avatar.png' },
        }),
        remove: vi.fn().mockResolvedValue({ data: {}, error: null }),
      };
      vi.spyOn(StorageService, 'getStorageClient').mockReturnValue({
        storage: {
          from: () => mockStorageClient,
        },
      });

      vi.spyOn(FileRepository, 'create').mockResolvedValue({
        id: 'file-avatar-1',
        userId: studentUser1.id,
        bucket: StorageBuckets.PROFILE_IMAGES,
        storagePath: `${studentUser1.id}/avatars/new-avatar.png`,
        fileName: 'new-avatar.png',
        mimeType: 'image/png',
        sizeBytes: validPngBuffer.length,
        isPrivate: false,
        publicUrl: 'https://placeholder.supabase.co/storage/v1/object/public/profile-images/alex-avatar.png',
      });

      vi.spyOn(ProfileRepository, 'updateByUserId').mockResolvedValue({
        ...studentProfile1,
        avatar_url: 'https://placeholder.supabase.co/storage/v1/object/public/profile-images/alex-avatar.png',
      });

      const res = await request(app)
        .post('/api/v1/profiles/me/avatar')
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .attach('file', validPngBuffer, 'alex-avatar.png');

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.success).toBe(true);
      expect(res.body.data.avatarUrl).toContain('profile-images');
    });

    it('should upload certificate document proof and update certificate record', async () => {
      const sampleCert = {
        id: 'cert-101',
        profile_id: studentProfile1.id,
        title: 'AWS Certified Solutions Architect',
        document_reference: null,
      };

      vi.spyOn(CertificateRepository, 'findById').mockResolvedValue(sampleCert);
      vi.spyOn(CertificateRepository, 'update').mockResolvedValue({
        ...sampleCert,
        document_reference: `${studentUser1.id}/documents/aws-cert.pdf`,
        is_private: true,
      });

      const mockStorageClient = {
        upload: vi.fn().mockResolvedValue({ data: { path: 'path' }, error: null }),
        createSignedUrl: vi.fn().mockResolvedValue({
          data: { signedUrl: 'https://placeholder.supabase.co/storage/v1/object/sign/certificates/aws-cert.pdf?token=123' },
          error: null,
        }),
      };
      vi.spyOn(StorageService, 'getStorageClient').mockReturnValue({
        storage: {
          from: () => mockStorageClient,
        },
      });

      vi.spyOn(FileRepository, 'create').mockResolvedValue({
        id: 'file-cert-101',
        userId: studentUser1.id,
        bucket: StorageBuckets.CERTIFICATES,
        storagePath: `${studentUser1.id}/documents/aws-cert.pdf`,
        fileName: 'aws-cert.pdf',
        mimeType: 'application/pdf',
        sizeBytes: validPdfBuffer.length,
        isPrivate: true,
        publicUrl: null,
      });

      const res = await request(app)
        .post(`/api/v1/certificates/${sampleCert.id}/document`)
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .attach('file', validPdfBuffer, 'aws-cert.pdf');

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.success).toBe(true);
      expect(res.body.data.certificate.document_reference).toContain(`${studentUser1.id}/documents/`);
    });

    it('should generate signed URL for certificate document via /api/v1/certificates/:id/document-url', async () => {
      const sampleCertWithDoc = {
        id: 'cert-102',
        profile_id: studentProfile1.id,
        title: 'GCP Cloud Engineer',
        document_reference: `${studentUser1.id}/documents/gcp-cert.pdf`,
        documentReference: `${studentUser1.id}/documents/gcp-cert.pdf`,
        isPrivate: true,
      };

      vi.spyOn(CertificateRepository, 'findById').mockResolvedValue(sampleCertWithDoc);

      const mockStorageClient = {
        createSignedUrl: vi.fn().mockResolvedValue({
          data: { signedUrl: 'https://placeholder.supabase.co/storage/v1/object/sign/certificates/gcp-cert.pdf?token=valid' },
          error: null,
        }),
      };
      vi.spyOn(StorageService, 'getStorageClient').mockReturnValue({
        storage: {
          from: () => mockStorageClient,
        },
      });

      const res = await request(app)
        .get(`/api/v1/certificates/${sampleCertWithDoc.id}/document-url`)
        .set('Authorization', `Bearer ${tokenStudent1}`);

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.data.signedUrl).toContain('sign/certificates');
    });

    it('should upload project thumbnail and update project.thumbnail_url', async () => {
      const sampleProject = {
        id: 'proj-1',
        profile_id: studentProfile1.id,
        student: studentProfile1.id,
        title: 'Distributed KV Store',
        thumbnail_url: null,
      };

      vi.spyOn(ProjectRepository, 'findById').mockResolvedValue(sampleProject);
      vi.spyOn(ProjectRepository, 'update').mockResolvedValue({
        ...sampleProject,
        thumbnail_url: 'https://placeholder.supabase.co/storage/v1/object/public/project-images/kv-store.png',
      });

      const mockStorageClient = {
        upload: vi.fn().mockResolvedValue({ data: { path: 'path' }, error: null }),
        getPublicUrl: vi.fn().mockReturnValue({
          data: { publicUrl: 'https://placeholder.supabase.co/storage/v1/object/public/project-images/kv-store.png' },
        }),
      };
      vi.spyOn(StorageService, 'getStorageClient').mockReturnValue({
        storage: {
          from: () => mockStorageClient,
        },
      });

      vi.spyOn(FileRepository, 'create').mockResolvedValue({
        id: 'file-proj-1',
        userId: studentUser1.id,
        bucket: StorageBuckets.PROJECT_IMAGES,
        storagePath: `${studentUser1.id}/projects/kv-store.png`,
        fileName: 'kv-store.png',
        mimeType: 'image/png',
        sizeBytes: validPngBuffer.length,
        isPrivate: false,
        publicUrl: 'https://placeholder.supabase.co/storage/v1/object/public/project-images/kv-store.png',
      });

      const res = await request(app)
        .post(`/api/v1/projects/${sampleProject.id}/thumbnail`)
        .set('Authorization', `Bearer ${tokenStudent1}`)
        .attach('file', validPngBuffer, 'kv-store.png');

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body.success).toBe(true);
      expect(res.body.data.thumbnailUrl).toContain('project-images');
    });
  });

  // ============================================================================
  // 8. Migration 09 Validation (Buckets, Policies & Table Definition)
  // ============================================================================
  describe('Phase 6 Database Migration 09: Storage Buckets & Policies', () => {
    const migration09Path = path.resolve('supabase/migrations/20261016140008_09_storage_buckets_and_policies.sql');

    it('should define file_records table with constraints and RLS in migration 09', () => {
      expect(fs.existsSync(migration09Path)).toBe(true);
      const sqlContent = fs.readFileSync(migration09Path, 'utf8');

      expect(sqlContent).toContain('CREATE TABLE IF NOT EXISTS file_records');
      expect(sqlContent).toContain('ALTER TABLE file_records ENABLE ROW LEVEL SECURITY');
      expect(sqlContent).toContain('check_file_bucket');
      expect(sqlContent).toContain('profile-images');
      expect(sqlContent).toContain('project-images');
      expect(sqlContent).toContain('certificates');
    });

    it('should configure RLS policies for public buckets and isolated user folders', () => {
      const sqlContent = fs.readFileSync(migration09Path, 'utf8');

      expect(sqlContent).toContain('Public bucket read access');
      expect(sqlContent).toContain('Private certificate read access');
      expect(sqlContent).toContain('Authenticated user isolated upload');
      expect(sqlContent).toContain('Authenticated user isolated delete');
    });
  });
});

