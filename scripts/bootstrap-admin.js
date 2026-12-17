import { supabaseAdmin } from '../src/config/supabase.js';
import { env } from '../src/config/env.js';
import { logger } from '../src/config/logger.js';
import { Tables } from '../src/models/tables.js';

/**
 * Secure First-Admin Bootstrap CLI Script
 *
 * This script runs strictly in a privileged server terminal environment using
 * the server-only SUPABASE_SERVICE_ROLE_KEY. It safely provisions the initial
 * system administrator without exposing admin self-assignment endpoints to the public.
 *
 * Usage:
 *   node scripts/bootstrap-admin.js --email=admin@platform.com --password=SecurePassword123! --first=System --last=Admin
 */
async function bootstrapAdmin() {
  const args = process.argv.slice(2).reduce((acc, curr) => {
    const [key, val] = curr.replace(/^--/, '').split('=');
    acc[key] = val;
    return acc;
  }, {});

  const email = args.email || process.env.BOOTSTRAP_ADMIN_EMAIL;
  const password = args.password || process.env.BOOTSTRAP_ADMIN_PASSWORD;
  const firstName = args.first || 'System';
  const lastName = args.last || 'Admin';

  if (!email || !password) {
    logger.error('Missing required arguments. Usage: node scripts/bootstrap-admin.js --email=admin@example.com --password=SecurePassword123! [--first=System] [--last=Admin]');
    process.exit(1);
  }

  if (password.length < 8) {
    logger.error('Admin password must be at least 8 characters long.');
    process.exit(1);
  }

  if (!supabaseAdmin) {
    logger.error('Supabase admin client uninitialized. Ensure SUPABASE_SERVICE_ROLE_KEY is set in .env.');
    process.exit(1);
  }

  logger.info({ email }, 'Initiating secure admin bootstrap...');

  // 1. Create or retrieve auth user via Supabase Auth Admin API
  let userId;
  const { data: newUser, error: createError } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      role: 'admin',
      first_name: firstName,
      last_name: lastName,
    },
  });

  if (createError) {
    if (createError.message.toLowerCase().includes('already registered') || createError.status === 422) {
      logger.info('User already exists in Supabase Auth. Upgrading role to admin in profiles table...');
      // Lookup existing user id
      const { data: existingUser } = await supabaseAdmin
        .from(Tables.PROFILES)
        .select('id, user_id')
        .eq('user_id', newUser?.user?.id)
        .maybeSingle();

      userId = existingUser?.user_id;
    } else {
      logger.error({ err: createError.message }, 'Failed to create admin in Supabase Auth');
      process.exit(1);
    }
  } else {
    userId = newUser.user.id;
  }

  if (userId) {
    // 2. Set authoritative role = 'admin' in profiles table using service role
    const { error: profileError } = await supabaseAdmin
      .from(Tables.PROFILES)
      .upsert({
        user_id: userId,
        role: 'admin',
        first_name: firstName,
        last_name: lastName,
        headline: 'Platform Administrator',
        is_verified: true,
        is_active: true,
      }, { onConflict: 'user_id' });

    if (profileError) {
      logger.error({ err: profileError.message }, 'Failed to set admin role in profiles table');
      process.exit(1);
    }
  }

  logger.info({ email, role: 'admin' }, '✅ Administrator provisioned successfully. Safe to log in via /api/v1/auth/login');
}

bootstrapAdmin().catch(err => {
  logger.error({ err: err.message }, 'Unexpected bootstrap failure');
  process.exit(1);
});
