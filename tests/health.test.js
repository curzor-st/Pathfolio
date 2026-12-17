import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import * as supabaseConfig from '../src/config/supabase.js';
import { HttpStatus } from '../src/constants/httpStatusCodes.js';
import { ErrorCode } from '../src/constants/errorCodes.js';

describe('Health and Readiness Probes', () => {
  it('GET / should return platform overview and documentation link', async () => {
    const res = await request(app).get('/');

    expect(res.status).toBe(HttpStatus.OK);
    expect(res.body).toHaveProperty('name');
    expect(res.body).toHaveProperty('version');
    expect(res.body).toHaveProperty('documentation', '/api-docs');
    expect(res.body).toHaveProperty('status', 'online');
  });

  describe('GET /api/v1/health (Liveness Probe)', () => {
    it('should return 200 and healthy status without exposing secrets', async () => {
      const res = await request(app).get('/api/v1/health');

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body).toHaveProperty('success', true);
      expect(res.body).toHaveProperty('message');
      expect(res.body.data).toHaveProperty('status', 'healthy');
      expect(res.body.data).toHaveProperty('uptimeSeconds');
      expect(res.body.data).toHaveProperty('memory');
      expect(res.headers).toHaveProperty('x-request-id');

      // Verify no secrets are exposed in response
      const responseString = JSON.stringify(res.body);
      expect(responseString).not.toContain('secret');
      expect(responseString).not.toContain('jwt');
      expect(responseString).not.toContain('apikey');
      expect(responseString).not.toContain('SUPABASE_ANON_KEY');
      expect(responseString).not.toContain('SUPABASE_SERVICE_ROLE_KEY');
    });
  });

  describe('GET /api/v1/ready (Readiness Probe)', () => {
    it('should return 200 OK when database is connected', async () => {
      const spy = vi.spyOn(supabaseConfig, 'checkSupabaseConnection').mockResolvedValueOnce({
        status: 'connected',
        latencyMs: 32,
      });

      const res = await request(app).get('/api/v1/ready');

      expect(res.status).toBe(HttpStatus.OK);
      expect(res.body).toHaveProperty('success', true);
      expect(res.body.data).toHaveProperty('status', 'ready');
      expect(res.body.data.database).toHaveProperty('status', 'connected');
      expect(res.body.data.database).toHaveProperty('latencyMs', 32);

      // Verify no secrets are leaked
      const responseString = JSON.stringify(res.body);
      expect(responseString).not.toContain('secret');
      expect(responseString).not.toContain('apikey');

      spy.mockRestore();
    });

    it('should return 503 SERVICE UNAVAILABLE when database is disconnected or unconfigured', async () => {
      const spy = vi.spyOn(supabaseConfig, 'checkSupabaseConnection').mockResolvedValueOnce({
        status: 'disconnected',
        latencyMs: 120,
        message: 'Database connection timed out',
      });

      const res = await request(app).get('/api/v1/ready');

      expect(res.status).toBe(HttpStatus.SERVICE_UNAVAILABLE);
      expect(res.body).toHaveProperty('success', false);
      expect(res.body.data).toHaveProperty('status', 'not_ready');
      expect(res.body.data.database).toHaveProperty('status', 'disconnected');
      expect(res.body.data.database).toHaveProperty('message', 'Database connection timed out');

      spy.mockRestore();
    });
  });

  describe('Security and Error Middleware', () => {
    it('GET unknown route should return 404 with standardized error format', async () => {
      const res = await request(app).get('/api/v1/non-existent-route');

      expect(res.status).toBe(HttpStatus.NOT_FOUND);
      expect(res.body).toEqual({
        success: false,
        error: {
          code: ErrorCode.NOT_FOUND,
          message: 'Cannot GET /api/v1/not-found-endpoint'.replace('not-found-endpoint', 'non-existent-route'),
          details: null,
        },
      });
    });

    it('should include Helmet security headers in HTTP response', async () => {
      const res = await request(app).get('/api/v1/health');

      expect(res.headers).toHaveProperty('x-content-type-options', 'nosniff');
      expect(res.headers).toHaveProperty('x-frame-options', 'SAMEORIGIN');
    });
  });
});
