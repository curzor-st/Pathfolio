import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { HttpStatus } from '../src/constants/httpStatusCodes.js';
import { ErrorCode } from '../src/constants/errorCodes.js';
import * as supabaseConfig from '../src/config/supabase.js';
import { checkMongoConnection } from '../src/config/mongodb.js';
import { mongoSanitize } from '../src/middleware/mongoSanitize.js';

describe('Phase 10: Final Security, Resilience, & Deployment Verification', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // ============================================================================
  // 1. HTTP Security Headers (Helmet) & CORS
  // ============================================================================
  describe('Security Headers & CORS Policies', () => {
    it('should set essential HTTP security headers on responses', async () => {
      const res = await request(app).get('/');

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.headers).toHaveProperty('x-content-type-options', 'nosniff');
      expect(res.headers).toHaveProperty('x-dns-prefetch-control', 'off');
      expect(res.headers).toHaveProperty('x-frame-options');
      expect(res.headers).toHaveProperty('content-security-policy');
    });

    it('should handle CORS preflight requests properly', async () => {
      const res = await request(app)
        .options('/api/v1/auth/login')
        .set('Origin', 'http://localhost:3000')
        .set('Access-Control-Request-Method', 'POST');

      expect(res.status).toBe(HttpStatus.NO_CONTENT);
      expect(res.headers).toHaveProperty('access-control-allow-origin');
      expect(res.headers['access-control-allow-methods']).toContain('POST');
    });
  });

  // ============================================================================
  // 2. NoSQL Injection & Query Validation
  // ============================================================================
  describe('NoSQL Operator Injection Protection', () => {
    it('should strip operator keys starting with $ or containing . from body', () => {
      const req = {
        body: {
          username: 'student1',
          $where: 'sleep(5000)',
          nested: {
            $gt: '',
            validField: 'validValue',
            'dotted.key': 'attack',
          },
        },
      };

      mongoSanitize(req, {}, () => {});

      expect(req.body.username).toBe('student1');
      expect(req.body.$where).toBeUndefined();
      expect(req.body.nested.$gt).toBeUndefined();
      expect(req.body.nested.validField).toBe('validValue');
      expect(req.body.nested['dotted.key']).toBeUndefined();
    });

    it('should sanitize arrays containing injection objects', () => {
      const req = {
        body: {
          items: [{ name: 'item1' }, { $ne: null, name: 'item2' }],
        },
      };

      mongoSanitize(req, {}, () => {});

      expect(req.body.items[0]).toEqual({ name: 'item1' });
      expect(req.body.items[1].$ne).toBeUndefined();
      expect(req.body.items[1].name).toBe('item2');
    });
  });

  // ============================================================================
  // 3. Database Failure Handling & Readiness Resilience
  // ============================================================================
  describe('Database Resilience & Readiness Probe', () => {
    it('should return 503 SERVICE UNAVAILABLE when database dependency is down', async () => {
      vi.spyOn(supabaseConfig, 'checkSupabaseConnection').mockResolvedValueOnce({
        status: 'disconnected',
        error: 'Connection timeout',
      });

      const res = await request(app).get('/api/v1/ready');

      expect(res.status).toBe(HttpStatus.SERVICE_UNAVAILABLE);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('database dependency is unavailable');
      expect(res.body.data.status).toBe('not_ready');
      expect(res.body.data.database.status).toBe('disconnected');

      // Verify no passwords or keys leaked in failure response
      const bodyStr = JSON.stringify(res.body);
      expect(bodyStr).not.toContain('postgresql://');
      expect(bodyStr).not.toContain('secret');
    });

    it('should report MongoDB status gracefully via checkMongoConnection', async () => {
      const status = await checkMongoConnection();
      expect(status).toHaveProperty('status');
      expect(['connected', 'disconnected', 'not_configured']).toContain(status.status);
    });
  });

  // ============================================================================
  // 4. Request Error Handling: Malformed Payloads & 404 Routing
  // ============================================================================
  describe('Input Validation & Robust Error Handling', () => {
    it('should catch malformed JSON bodies with 400 Bad Request', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .set('Content-Type', 'application/json')
        .send('{"email": "alex@example.com", "password": }'); // invalid json syntax

      expect(res.status).toBe(HttpStatus.BAD_REQUEST);
      expect(res.body.success).toBe(false);
      expect(res.body.error.message).toContain('Malformed JSON payload');
    });

    it('should catch undefined routes with structured 404 API error', async () => {
      const res = await request(app).get('/api/v1/non-existent-route-xyz');

      expect(res.status).toBe(HttpStatus.NOT_FOUND);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe(ErrorCode.NOT_FOUND);
      expect(res.body.error.message).toContain('Cannot GET');
    });
  });

  // ============================================================================
  // 5. Secret Protection & Privacy Isolation
  // ============================================================================
  describe('Secret Isolation & Response Leak Prevention', () => {
    it('should never expose JWT secret or database credentials in base route or health probes', async () => {
      const endpoints = ['/', '/api/v1/health'];

      for (const ep of endpoints) {
        const res = await request(app).get(ep);
        const text = JSON.stringify(res.body);

        expect(text).not.toContain('JWT_SECRET');
        expect(text).not.toContain('SUPABASE_ANON_KEY');
        expect(text).not.toContain('SUPABASE_SERVICE_ROLE_KEY');
        expect(text).not.toContain('MONGODB_URI');
      }
    });
  });
});
