import { supabase, supabaseAdmin } from '../config/supabase.js';
import { Tables } from '../models/tables.js';
import { logger } from '../config/logger.js';

export class ProfileRepository {
  /**
   * Find profile by Supabase auth user_id
   * @param {string} userId
   * @param {boolean} [useAdmin=false]
   */
  static async findByUserId(userId, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    const { data, error } = await client
      .from(Tables.PROFILES)
      .select('*, portfolio_settings(*)')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) {
      logger.error({ err: error.message, userId }, 'Error fetching profile by user_id');
      throw error;
    }

    return data;
  }

  /**
   * Find profile by primary key UUID
   * @param {string} id
   * @param {boolean} [useAdmin=false]
   */
  static async findById(id, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    const { data, error } = await client
      .from(Tables.PROFILES)
      .select('*, portfolio_settings(*)')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      logger.error({ err: error.message, id }, 'Error fetching profile by id');
      throw error;
    }

    return data;
  }

  /**
   * Find public profile by unique username or portfolio slug
   * @param {string} identifier (username or custom_slug)
   * @param {boolean} [useAdmin=false]
   */
  static async findByUsernameOrSlug(identifier, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    const cleanIdentifier = identifier.trim().toLowerCase();

    // 1. Try finding by profiles.username
    const { data: profileByUsername, error: err1 } = await client
      .from(Tables.PROFILES)
      .select('*, portfolio_settings(*)')
      .eq('username', cleanIdentifier)
      .maybeSingle();

    if (err1) {
      logger.error({ err: err1.message, identifier }, 'Error fetching profile by username');
      throw err1;
    }

    if (profileByUsername) {
      return profileByUsername;
    }

    // 2. Fallback: Try finding by portfolio_settings.custom_slug
    const { data: settingMatch, error: err2 } = await client
      .from(Tables.PORTFOLIO_SETTINGS)
      .select('profile_id')
      .eq('custom_slug', cleanIdentifier)
      .maybeSingle();

    if (err2) {
      logger.error({ err: err2.message, identifier }, 'Error fetching setting by custom_slug');
      throw err2;
    }

    if (settingMatch?.profile_id) {
      return this.findById(settingMatch.profile_id, useAdmin);
    }

    return null;
  }

  /**
   * Check if username is already taken by another user
   * @param {string} username
   * @param {string} [excludeUserId]
   * @param {boolean} [useAdmin=true]
   */
  static async isUsernameTaken(username, excludeUserId = null, useAdmin = true) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    let query = client
      .from(Tables.PROFILES)
      .select('id, user_id')
      .ilike('username', username.trim());

    if (excludeUserId) {
      query = query.neq('user_id', excludeUserId);
    }

    const { data, error } = await query.maybeSingle();
    if (error) {
      logger.error({ err: error.message, username }, 'Error checking username uniqueness');
      throw error;
    }

    return Boolean(data);
  }

  /**
   * Check if custom slug is already taken by another profile
   * @param {string} slug
   * @param {string} [excludeProfileId]
   * @param {boolean} [useAdmin=true]
   */
  static async isSlugTaken(slug, excludeProfileId = null, useAdmin = true) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    let query = client
      .from(Tables.PORTFOLIO_SETTINGS)
      .select('id, profile_id')
      .ilike('custom_slug', slug.trim());

    if (excludeProfileId) {
      query = query.neq('profile_id', excludeProfileId);
    }

    const { data, error } = await query.maybeSingle();
    if (error) {
      logger.error({ err: error.message, slug }, 'Error checking slug uniqueness');
      throw error;
    }

    return Boolean(data);
  }

  /**
   * Upsert profile data
   * @param {object} profileData
   * @param {boolean} [useAdmin=true]
   */
  static async upsert(profileData, useAdmin = true) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    const { data, error } = await client
      .from(Tables.PROFILES)
      .upsert(profileData, { onConflict: 'user_id' })
      .select('*, portfolio_settings(*)')
      .single();

    if (error) {
      logger.error({ err: error.message }, 'Error upserting profile');
      throw error;
    }

    return data;
  }

  /**
   * Update profile by user_id
   * @param {string} userId
   * @param {object} updates
   * @param {boolean} [useAdmin=false]
   */
  static async updateByUserId(userId, updates, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    const { data, error } = await client
      .from(Tables.PROFILES)
      .update(updates)
      .eq('user_id', userId)
      .select('*, portfolio_settings(*)')
      .single();

    if (error) {
      logger.error({ err: error.message, userId }, 'Error updating profile');
      throw error;
    }

    return data;
  }

  /**
   * Update portfolio settings by profile_id
   * @param {string} profileId
   * @param {object} updates
   * @param {boolean} [useAdmin=false]
   */
  static async updateSettings(profileId, updates, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    const { data, error } = await client
      .from(Tables.PORTFOLIO_SETTINGS)
      .upsert(
        { profile_id: profileId, ...updates },
        { onConflict: 'profile_id' }
      )
      .select()
      .single();

    if (error) {
      logger.error({ err: error.message, profileId }, 'Error updating portfolio settings');
      throw error;
    }

    return data;
  }

  /**
   * Update profile by primary key ID
   * @param {string} id
   * @param {object} updates
   * @param {boolean} [useAdmin=true]
   */
  static async updateById(id, updates, useAdmin = true) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    const { data, error } = await client
      .from(Tables.PROFILES)
      .update(updates)
      .eq('id', id)
      .select('*, portfolio_settings(*)')
      .maybeSingle();

    if (error) {
      logger.error({ err: error.message, id }, 'Error updating profile by id');
      throw error;
    }

    return data;
  }

  /**
   * Update account suspension/activation status
   * @param {string} id
   * @param {boolean} isActive
   * @param {boolean} [useAdmin=true]
   */
  static async updateActiveStatus(id, isActive, useAdmin = true) {
    return this.updateById(id, { is_active: !!isActive, updated_at: new Date().toISOString() }, useAdmin);
  }

  /**
   * Update student identity verification status
   * @param {string} id
   * @param {boolean} isVerified
   * @param {boolean} [useAdmin=true]
   */
  static async updateVerificationStatus(id, isVerified, useAdmin = true) {
    return this.updateById(id, { is_verified: !!isVerified, updated_at: new Date().toISOString() }, useAdmin);
  }

  /**
   * Search public student candidates for recruiters with safe query limits and filters
   *
   * @param {object} filters
   * @param {string} [filters.query]
   * @param {string} [filters.department]
   * @param {string} [filters.degree]
   * @param {number} [filters.graduationYear]
   * @param {number} [filters.minGraduationYear]
   * @param {number} [filters.maxGraduationYear]
   * @param {boolean} [filters.isVerified]
   * @param {number} [filters.page=1]
   * @param {number} [filters.limit=10]
   * @param {boolean} [useAdmin=true]
   */
  static async searchPublicStudents(filters = {}, useAdmin = true) {
    const page = Math.max(1, parseInt(filters.page || 1, 10));
    const limit = Math.min(50, Math.max(1, parseInt(filters.limit || 10, 10)));
    const offset = (page - 1) * limit;

    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    let query = client
      .from(Tables.PROFILES)
      .select('*, portfolio_settings!inner(*)', { count: 'exact' })
      .eq('role', 'student')
      .eq('is_active', true)
      .eq('portfolio_settings.visibility', 'public');

    if (filters.department) {
      query = query.ilike('department', `%${filters.department.trim()}%`);
    }
    if (filters.degree) {
      query = query.ilike('degree', `%${filters.degree.trim()}%`);
    }
    if (filters.graduationYear) {
      query = query.eq('expected_graduation_year', parseInt(filters.graduationYear, 10));
    }
    if (filters.minGraduationYear) {
      query = query.gte('expected_graduation_year', parseInt(filters.minGraduationYear, 10));
    }
    if (filters.maxGraduationYear) {
      query = query.lte('expected_graduation_year', parseInt(filters.maxGraduationYear, 10));
    }
    if (filters.isVerified !== undefined && filters.isVerified !== null && filters.isVerified !== '') {
      const isVer = filters.isVerified === true || filters.isVerified === 'true';
      query = query.eq('is_verified', isVer);
    }
    if (filters.query) {
      const q = filters.query.trim();
      query = query.or(`first_name.ilike.%${q}%,last_name.ilike.%${q}%,headline.ilike.%${q}%,bio.ilike.%${q}%,department.ilike.%${q}%`);
    }

    query = query.order('created_at', { ascending: false }).range(offset, offset + limit - 1);

    const { data, count, error } = await query;
    if (error) {
      logger.error({ err: error.message }, 'Error searching public student profiles');
      throw error;
    }

    return {
      students: data || [],
      total: count !== null && count !== undefined ? count : (data || []).length,
      page,
      limit,
      totalPages: Math.ceil((count || (data || []).length) / limit) || 1,
    };
  }

  /**
   * List all user profiles for platform administrators with status and role filters
   *
   * @param {object} filters
   * @param {string} [filters.role]
   * @param {string} [filters.status]
   * @param {boolean} [filters.isActive]
   * @param {boolean} [filters.isVerified]
   * @param {string} [filters.search]
   * @param {number} [filters.page=1]
   * @param {number} [filters.limit=20]
   * @param {boolean} [useAdmin=true]
   */
  static async findAllForAdmin(filters = {}, useAdmin = true) {
    const page = Math.max(1, parseInt(filters.page || 1, 10));
    const limit = Math.min(100, Math.max(1, parseInt(filters.limit || 20, 10)));
    const offset = (page - 1) * limit;

    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    let query = client
      .from(Tables.PROFILES)
      .select('*, portfolio_settings(*)', { count: 'exact' });

    if (filters.role) {
      query = query.eq('role', filters.role);
    }
    if (filters.status) {
      const isActive = filters.status.toLowerCase() === 'active';
      query = query.eq('is_active', isActive);
    } else if (filters.isActive !== undefined && filters.isActive !== null && filters.isActive !== '') {
      const isActive = filters.isActive === true || filters.isActive === 'true';
      query = query.eq('is_active', isActive);
    }
    if (filters.isVerified !== undefined && filters.isVerified !== null && filters.isVerified !== '') {
      const isVer = filters.isVerified === true || filters.isVerified === 'true';
      query = query.eq('is_verified', isVer);
    }
    if (filters.search) {
      const s = filters.search.trim();
      query = query.or(`first_name.ilike.%${s}%,last_name.ilike.%${s}%,username.ilike.%${s}%,headline.ilike.%${s}%`);
    }

    query = query.order('created_at', { ascending: false }).range(offset, offset + limit - 1);

    const { data, count, error } = await query;
    if (error) {
      logger.error({ err: error.message }, 'Error listing users for admin');
      throw error;
    }

    return {
      users: data || [],
      total: count !== null && count !== undefined ? count : (data || []).length,
      page,
      limit,
      totalPages: Math.ceil((count || (data || []).length) / limit) || 1,
    };
  }
}

