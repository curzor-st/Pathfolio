import { describe, it, expect } from 'vitest';
import { env, envSchema } from '../src/config/env.js';

describe('Environment Configuration', () => {
  it('should have loaded valid default environment variables', () => {
    expect(env).toBeDefined();
    expect(env.NODE_ENV).toBeDefined();
    expect(typeof env.PORT).toBe('number');
    expect(env.API_PREFIX).toBe('/api/v1');
    expect(typeof env.RATE_LIMIT_WINDOW_MS).toBe('number');
    expect(typeof env.RATE_LIMIT_MAX).toBe('number');
  });

  it('should fail validation on invalid port number', () => {
    const invalidConfig = {
      PORT: 'invalid-port',
    };

    const result = envSchema.safeParse(invalidConfig);
    expect(result.success).toBe(false);
  });

  it('should validate valid configuration object', () => {
    const validConfig = {
      NODE_ENV: 'production',
      PORT: 8080,
      SUPABASE_URL: 'https://valid-project.supabase.co',
      SUPABASE_ANON_KEY: 'valid-anon-key',
      JWT_SECRET: 'super_secret_jwt_key_must_be_at_least_32_characters_long_for_security',
    };

    const result = envSchema.safeParse(validConfig);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.PORT).toBe(8080);
      expect(result.data.NODE_ENV).toBe('production');
    }
  });
});
