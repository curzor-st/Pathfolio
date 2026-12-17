import { createClient } from '@supabase/supabase-js';
import { env } from './env.js';
import { logger } from './logger.js';
import { createLocalSupabaseClient } from './localStore.js';

let supabaseClient = null;
let supabaseAdminClient = null;

export function isLocalFallbackMode() {
  return Boolean(
    !process.env.VITEST &&
      (!env.SUPABASE_URL ||
        env.SUPABASE_URL.includes('placeholder') ||
        env.SUPABASE_URL.includes('dummy') ||
        !env.SUPABASE_ANON_KEY ||
        env.SUPABASE_ANON_KEY.includes('placeholder') ||
        env.SUPABASE_ANON_KEY.includes('dummy'))
  );
}

try {
  if (isLocalFallbackMode()) {
    supabaseClient = createLocalSupabaseClient(env.JWT_SECRET);
    supabaseAdminClient = supabaseClient;
    logger.info('Supabase credentials are placeholders; using persistent local JSON store (data/db.json).');
  } else {
    supabaseClient = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    supabaseAdminClient = createClient(
      env.SUPABASE_URL,
      env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_ANON_KEY,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );
  }
} catch (error) {
  logger.warn({ error: error.message }, 'Failed to initialize Supabase client');
}

export const supabase = supabaseClient;
export const supabaseAdmin = supabaseAdminClient;

/**
 * Check connectivity to the Supabase database/REST endpoint
 * Reflects actual database readiness without exposing secrets.
 *
 * @param {object} [options]
 * @param {string} [options.url]
 * @param {string} [options.anonKey]
 * @param {any} [options.client]
 * @returns {Promise<{ status: 'connected' | 'disconnected' | 'unconfigured', latencyMs?: number, message?: string }>}
 */
export async function checkSupabaseConnection(options = {}) {
  const targetUrl = options.url || env.SUPABASE_URL;
  const targetKey = options.anonKey || env.SUPABASE_ANON_KEY;
  const targetClient = options.client !== undefined ? options.client : supabase;

  if (!targetClient || !targetUrl || !targetKey) {
    return {
      status: 'unconfigured',
      message: 'Supabase client is uninitialized or missing required credentials',
    };
  }

  // Detect unconfigured placeholder values
  if (
    targetUrl.includes('placeholder') ||
    targetUrl.includes('dummy') ||
    targetKey.includes('placeholder') ||
    targetKey.includes('dummy')
  ) {
    return {
      status: 'unconfigured',
      message: 'Supabase credentials are placeholder values in .env',
    };
  }

  const startTime = Date.now();
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    const endpoint = `${targetUrl.replace(/\/+$/, '')}/rest/v1/`;
    const response = await fetch(endpoint, {
      method: 'GET',
      headers: {
        apikey: targetKey,
        Authorization: `Bearer ${targetKey}`,
      },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);
    const latencyMs = Date.now() - startTime;

    if (!response.ok && response.status >= 500) {
      return {
        status: 'disconnected',
        latencyMs,
        message: `Database gateway returned HTTP ${response.status}`,
      };
    }

    return {
      status: 'connected',
      latencyMs,
    };
  } catch (err) {
    const latencyMs = Date.now() - startTime;
    const isTimeout = err.name === 'AbortError';

    return {
      status: 'disconnected',
      latencyMs,
      message: isTimeout ? 'Database connection timed out after 5000ms' : 'Unable to connect to database gateway',
    };
  }
}
