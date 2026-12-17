import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { supabase, isLocalFallbackMode } from '../config/supabase.js';
import { localStore } from '../config/localStore.js';
import { env } from '../config/env.js';
import { ProfileRepository } from '../repositories/profile.repository.js';
import { BadRequestError, UnauthorizedError, ConflictError, NotFoundError, ForbiddenError } from '../utils/apiError.js';
import { logger } from '../config/logger.js';

function issueLocalSession(user, role, rememberMe = false) {
  const expiresInSeconds = rememberMe ? 30 * 24 * 60 * 60 : 7 * 24 * 60 * 60;
  const accessToken = jwt.sign(
    { sub: user.id, email: user.email, role },
    env.JWT_SECRET,
    { expiresIn: expiresInSeconds }
  );
  return {
    accessToken,
    refreshToken: crypto.randomUUID(),
    expiresIn: expiresInSeconds,
  };
}

export class AuthService {
  /**
   * Register a new user with Supabase Auth or persistent local store
   */
  static async register({ email, password, firstName, lastName, role = 'student', headline }) {
    const assignedRole = role === 'recruiter' ? 'recruiter' : 'student';

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          first_name: firstName,
          last_name: lastName,
          role: assignedRole,
        },
      },
    });

    if (error) {
      logger.warn({ error: error.message, email }, 'Registration failed in Supabase Auth');

      if (
        error.message.toLowerCase().includes('already registered') ||
        error.message.toLowerCase().includes('already exists') ||
        error.status === 422
      ) {
        throw new ConflictError('An account with this email address already exists');
      }

      throw new BadRequestError(error.message);
    }

    if (!data?.user) {
      throw new BadRequestError('Registration completed without user confirmation');
    }

    let profile = await ProfileRepository.findByUserId(data.user.id, true);
    if (!profile) {
      const usernameBase = `${firstName}${lastName}`.toLowerCase().replace(/[^a-z0-9]/g, '') || 'user';
      const uniqueUsername = `${usernameBase}${Math.floor(100 + Math.random() * 900)}`;

      profile = await ProfileRepository.upsert(
        {
          user_id: data.user.id,
          email: data.user.email,
          username: uniqueUsername,
          role: assignedRole,
          first_name: firstName,
          last_name: lastName,
          headline: headline || (assignedRole === 'recruiter' ? 'Talent Recruiter' : 'Student Portfolio Builder'),
          avatar_url: '/images/avatar-saran.jpg',
          is_active: true,
          is_verified: false,
        },
        true
      );

      if (isLocalFallbackMode() && profile?.id) {
        await ProfileRepository.updateSettings(
          profile.id,
          {
            visibility: 'public',
            custom_slug: uniqueUsername,
            show_email: true,
            allow_recruiter_contact: true,
            theme: 'dark',
          },
          true
        );

        localStore.getTable('notifications').unshift({
          id: crypto.randomUUID(),
          user_id: data.user.id,
          title: 'Welcome to Pathfolio!',
          message: `Hi ${firstName}, start adding your projects, skills, and certificates to build your showcase.`,
          type: 'welcome',
          is_read: false,
          created_at: new Date().toISOString(),
        });
        localStore.save();
      }
    }

    let session = data.session
      ? {
          accessToken: data.session.access_token,
          refreshToken: data.session.refresh_token,
          expiresIn: data.session.expires_in,
        }
      : null;

    if (!session && isLocalFallbackMode()) {
      session = issueLocalSession(data.user, assignedRole, true);
    }

    logger.info({ userId: data.user.id, role: assignedRole }, 'User registered successfully');

    return {
      user: {
        id: data.user.id,
        email: data.user.email,
        role: assignedRole,
      },
      session,
      profile,
    };
  }

  /**
   * Authenticate user credentials
   */
  static async login({ email, password, rememberMe = false }) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data?.user) {
      logger.warn({ error: error?.message, email }, 'Login attempt failed');
      throw new UnauthorizedError('Invalid email or password');
    }

    let profile = await ProfileRepository.findByUserId(data.user.id, true);

    if (profile && profile.is_active === false) {
      await supabase.auth.signOut();
      throw new ForbiddenError('Account is deactivated. Please contact support.');
    }

    if (!profile) {
      profile = await ProfileRepository.upsert(
        {
          user_id: data.user.id,
          email: data.user.email,
          role: 'student',
          first_name: data.user.user_metadata?.first_name || 'User',
          last_name: data.user.user_metadata?.last_name || '',
          avatar_url: '/images/avatar-saran.jpg',
          is_active: true,
        },
        true
      );
    }

    const session = isLocalFallbackMode()
      ? issueLocalSession(data.user, profile.role, rememberMe)
      : {
          accessToken: data.session.access_token,
          refreshToken: data.session.refresh_token,
          expiresIn: data.session.expires_in,
        };

    logger.info({ userId: data.user.id, role: profile.role }, 'User authenticated successfully');

    return {
      user: {
        id: data.user.id,
        email: data.user.email,
        role: profile.role,
      },
      session,
      profile,
    };
  }

  /**
   * Continue with Google authentication (local OAuth simulation or Supabase OAuth)
   */
  static async googleAuth({ email, name, avatarUrl, rememberMe = true }) {
    const cleanEmail = email.trim().toLowerCase();

    if (!isLocalFallbackMode()) {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
      });
      if (error) {
        throw new BadRequestError(error.message);
      }
      return { oauthUrl: data.url };
    }

    const users = localStore.getTable('auth_users');
    let authUser = users.find((u) => u.email.toLowerCase() === cleanEmail);
    const fullName = (name || cleanEmail.split('@')[0] || 'Pathfolio User').trim();
    const parts = fullName.split(/\s+/);
    const firstName = parts[0] || 'User';
    const lastName = parts.slice(1).join(' ') || 'Member';

    if (!authUser) {
      const userId = crypto.randomUUID();
      authUser = {
        id: userId,
        email: cleanEmail,
        password_hash: null,
        provider: 'google',
        user_metadata: { first_name: firstName, last_name: lastName, role: 'student' },
        created_at: new Date().toISOString(),
      };
      users.push(authUser);
      localStore.save();
    }

    let profile = await ProfileRepository.findByUserId(authUser.id, true);
    if (profile && profile.is_active === false) {
      throw new ForbiddenError('Account is deactivated. Please contact support.');
    }

    if (!profile) {
      const slug = `${firstName}${lastName}`.toLowerCase().replace(/[^a-z0-9]/g, '') || 'user';
      profile = await ProfileRepository.upsert(
        {
          user_id: authUser.id,
          email: cleanEmail,
          username: `${slug}${Math.floor(100 + Math.random() * 900)}`,
          role: 'student',
          first_name: firstName,
          last_name: lastName,
          headline: 'Student Portfolio Builder',
          avatar_url: avatarUrl || '/images/avatar-saran.jpg',
          is_active: true,
          is_verified: true,
        },
        true
      );

      if (profile?.id) {
        await ProfileRepository.updateSettings(
          profile.id,
          {
            visibility: 'public',
            custom_slug: profile.username,
            show_email: true,
            allow_recruiter_contact: true,
            theme: 'dark',
          },
          true
        );
      }
    }

    const session = issueLocalSession(authUser, profile.role, rememberMe);

    return {
      user: {
        id: authUser.id,
        email: authUser.email,
        role: profile.role,
      },
      session,
      profile,
    };
  }

  /**
   * Request password reset code
   */
  static async forgotPassword({ email }) {
    const cleanEmail = email.trim().toLowerCase();

    if (!isLocalFallbackMode()) {
      await supabase.auth.resetPasswordForEmail(cleanEmail);
      return {
        message: 'If an account with that email exists, password reset instructions have been sent.',
      };
    }

    const users = localStore.getTable('auth_users');
    const user = users.find((u) => u.email.toLowerCase() === cleanEmail);

    if (!user) {
      return {
        message: 'If an account with that email exists, a 6-digit verification code has been generated.',
      };
    }

    const code = String(Math.floor(100000 + Math.random() * 900000));
    const resets = localStore.getTable('password_resets');
    resets.push({
      id: crypto.randomUUID(),
      email: cleanEmail,
      code,
      used: false,
      expires_at: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      created_at: new Date().toISOString(),
    });
    localStore.save();

    return {
      message: 'Verification code generated. Use the code below to reset your password.',
      ...(env.NODE_ENV !== 'production' ? { devResetCode: code } : {}),
    };
  }

  /**
   * Reset password using 6-digit verification code
   */
  static async resetPassword({ email, code, newPassword }) {
    const cleanEmail = email.trim().toLowerCase();
    const resets = localStore.getTable('password_resets');
    const now = new Date().toISOString();

    const match = [...resets]
      .reverse()
      .find((r) => r.email === cleanEmail && r.code === code.trim() && !r.used && r.expires_at > now);

    if (!match) {
      throw new BadRequestError('Invalid or expired verification code');
    }

    const users = localStore.getTable('auth_users');
    const user = users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!user) {
      throw new NotFoundError('User account not found');
    }

    user.password_hash = await bcrypt.hash(newPassword, 10);
    match.used = true;
    localStore.save();

    return { message: 'Password updated successfully. You can now sign in.' };
  }

  /**
   * Terminate active user session
   */
  static async logout() {
    try {
      await supabase.auth.signOut();
    } catch (err) {
      logger.warn({ err: err.message }, 'Non-fatal error during Supabase signOut');
    }
    return { message: 'Successfully logged out' };
  }

  /**
   * Fetch current authenticated user's profile and settings
   */
  static async getCurrentUser(userId) {
    const profile = await ProfileRepository.findByUserId(userId, true);
    if (!profile) {
      throw new NotFoundError('User profile not found');
    }

    return profile;
  }
}
