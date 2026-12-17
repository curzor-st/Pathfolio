import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import { env } from '../src/config/env.js';
import { ProfileRepository } from '../src/repositories/profile.repository.js';
import { HttpStatus } from '../src/constants/httpStatusCodes.js';

describe('Phase 5: File Upload & Evidence Storage Protection', () => {
  const studentUser1 = { id: '00000000-0000-0000-0000-000000000001', email: 'alex@example.com' };
  const studentProfile1 = { id: 'p1', user_id: studentUser1.id, role: 'student', is_active: true };

  let tokenStudent1;

  beforeEach(() => {
    vi.restoreAllMocks();

    tokenStudent1 = jwt.sign(
      { sub: studentUser1.id, email: studentUser1.email },
      env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    vi.spyOn(ProfileRepository, 'findByUserId').mockResolvedValue(studentProfile1);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should return 401 Unauthorized when uploading without token', async () => {
    const res = await request(app)
      .post('/api/upload')
      .attach('file', Buffer.from('dummy content'), 'test.pdf');

    expect(res.status).toBe(HttpStatus.UNAUTHORIZED);
  });

  it('should return 400 Bad Request when no file is attached', async () => {
    const res = await request(app)
      .post('/api/upload')
      .set('Authorization', `Bearer ${tokenStudent1}`);

    expect(res.status).toBe(HttpStatus.BAD_REQUEST);
  });

  it('should successfully upload valid PDF with generated safe filename and file reference', async () => {
    const pdfBuffer = Buffer.from('%PDF-1.4 sample pdf content for certificate proof');

    const res = await request(app)
      .post('/api/upload')
      .set('Authorization', `Bearer ${tokenStudent1}`)
      .attach('file', pdfBuffer, { filename: 'malicious;path/traversal..test.pdf', contentType: 'application/pdf' });

    expect(res.status).toBe(HttpStatus.CREATED);
    expect(res.body.success).toBe(true);
    expect(res.body.data.fileUrl).toMatch(/^\/uploads\/\d+-[0-9a-f-]+.pdf$/i);
    expect(res.body.data.fileName).not.toContain('..');
    expect(res.body.data.fileName).not.toContain('/');
    expect(res.body.data.mimeType).toBe('application/pdf');
    expect(res.body.data.uploadedBy).toBe(studentUser1.id);
  });

  it('should successfully upload valid image file (PNG/JPEG)', async () => {
    const imgBuffer = Buffer.from('fake-png-binary-data');

    const res = await request(app)
      .post('/api/upload')
      .set('Authorization', `Bearer ${tokenStudent1}`)
      .attach('file', imgBuffer, { filename: 'award-proof.png', contentType: 'image/png' });

    expect(res.status).toBe(HttpStatus.CREATED);
    expect(res.body.success).toBe(true);
    expect(res.body.data.fileUrl).toMatch(/^\/uploads\/.*\.png$/);
  });

  it('should reject invalid file types (e.g. text/plain, executables)', async () => {
    const txtBuffer = Buffer.from('plain text note');

    const res = await request(app)
      .post('/api/upload')
      .set('Authorization', `Bearer ${tokenStudent1}`)
      .attach('file', txtBuffer, { filename: 'notes.txt', contentType: 'text/plain' });

    expect(res.status).toBe(HttpStatus.BAD_REQUEST);
    expect(res.body.success).toBe(false);
    expect(res.body.error.message).toContain('Invalid file type');
  });

  it('should reject files exceeding 5MB size limit', async () => {
    // 5MB + 1KB buffer
    const largeBuffer = Buffer.alloc(5 * 1024 * 1024 + 1024);

    const res = await request(app)
      .post('/api/upload')
      .set('Authorization', `Bearer ${tokenStudent1}`)
      .attach('file', largeBuffer, { filename: 'huge-certificate.pdf', contentType: 'application/pdf' });

    expect(res.status).toBeGreaterThanOrEqual(400);
  });
});
