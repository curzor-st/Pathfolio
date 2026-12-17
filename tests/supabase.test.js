import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { checkSupabaseConnection } from '../src/config/supabase.js';

describe('Supabase Client and Connectivity Diagnostic', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should detect placeholder environment configuration', async () => {
    // Current .env has dummy/placeholder url
    const result = await checkSupabaseConnection();
    expect(result.status).toBe('unconfigured');
    expect(result.message).toContain('placeholder');
  });

  it('should return connected when gateway responds with 200', async () => {
    const originalFetch = global.fetch;
    global.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({}),
    });

    const result = await checkSupabaseConnection({
      url: 'https://realproject.supabase.co',
      anonKey: 'real-anon-key-12345',
      client: {},
    });

    expect(result.status).toBe('connected');
    expect(typeof result.latencyMs).toBe('number');

    global.fetch = originalFetch;
  });

  it('should handle gateway errors gracefully', async () => {
    const originalFetch = global.fetch;
    global.fetch = vi.fn().mockResolvedValueOnce({
      ok: false,
      status: 502,
    });

    const result = await checkSupabaseConnection({
      url: 'https://realproject.supabase.co',
      anonKey: 'real-anon-key-12345',
      client: {},
    });

    expect(result.status).toBe('disconnected');
    expect(result.message).toContain('502');

    global.fetch = originalFetch;
  });

  it('should handle timeout when connection aborts', async () => {
    const originalFetch = global.fetch;
    const abortErr = new Error('AbortError');
    abortErr.name = 'AbortError';
    global.fetch = vi.fn().mockRejectedValueOnce(abortErr);

    const result = await checkSupabaseConnection({
      url: 'https://realproject.supabase.co',
      anonKey: 'real-anon-key-12345',
      client: {},
    });

    expect(result.status).toBe('disconnected');
    expect(result.message).toContain('timed out');

    global.fetch = originalFetch;
  });
});
