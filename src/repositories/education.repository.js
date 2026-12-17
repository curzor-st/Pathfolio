import { supabase, supabaseAdmin } from '../config/supabase.js';
import { Tables } from '../models/tables.js';
import { logger } from '../config/logger.js';
import { env } from '../config/env.js';

export class EducationRepository {
  /**
   * Find all education records for a student profile
   *
   * @param {string} profileId
   * @param {object} [filters={}]
   * @param {boolean} [useAdmin=false]
   */
  static async findByProfileId(profileId, filters = {}, useAdmin = false) {
    if (env.SUPABASE_URL.includes('placeholder') || env.SUPABASE_URL.includes('dummy')) {
      return [];
    }

    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    let query = client
      .from(Tables.EDUCATION)
      .select('*')
      .eq('profile_id', profileId)
      .order('start_date', { ascending: false });

    if (filters.isCurrent !== undefined) {
      query = query.eq('is_current', !!filters.isCurrent);
    }

    const { data, error } = await query;

    if (error) {
      logger.error({ err: error.message, profileId }, 'Error fetching education records by profile_id');
      throw error;
    }

    return (data || []).map(this._normalize);
  }

  /**
   * Find single education record by ID
   *
   * @param {string} id
   * @param {boolean} [useAdmin=false]
   */
  static async findById(id, useAdmin = false) {
    if (env.SUPABASE_URL.includes('placeholder') || env.SUPABASE_URL.includes('dummy')) {
      return null;
    }

    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    const { data, error } = await client
      .from(Tables.EDUCATION)
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      logger.error({ err: error.message, id }, 'Error fetching education record by id');
      throw error;
    }

    return data ? this._normalize(data) : null;
  }

  /**
   * Create an education record
   */
  static async create(educationData, useAdmin = true) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    const payload = {
      profile_id: educationData.profileId || educationData.profile_id,
      institution: educationData.institution.trim(),
      degree: educationData.degree || 'bachelors',
      field_of_study: educationData.fieldOfStudy || educationData.field_of_study || '',
      start_date: educationData.startDate || educationData.start_date,
      end_date: educationData.endDate || educationData.end_date || null,
      is_current: !!educationData.isCurrent,
      gpa: educationData.gpa !== undefined ? educationData.gpa : null,
      max_gpa: educationData.maxGpa || educationData.max_gpa || 4.0,
      description: educationData.description || null,
      activities: educationData.activities || null,
    };

    const { data, error } = await client
      .from(Tables.EDUCATION)
      .insert(payload)
      .select()
      .single();

    if (error) {
      logger.error({ err: error.message, educationData }, 'Error creating education record');
      throw error;
    }

    return this._normalize(data);
  }

  static _normalize(row) {
    if (!row) return null;
    return {
      id: row.id,
      profileId: row.profile_id,
      profile_id: row.profile_id,
      institution: row.institution,
      degree: row.degree,
      fieldOfStudy: row.field_of_study,
      field_of_study: row.field_of_study,
      startDate: row.start_date,
      start_date: row.start_date,
      endDate: row.end_date,
      end_date: row.end_date,
      isCurrent: !!row.is_current,
      is_current: !!row.is_current,
      gpa: row.gpa !== null ? Number(row.gpa) : null,
      maxGpa: row.max_gpa !== null ? Number(row.max_gpa) : null,
      description: row.description,
      activities: row.activities,
      verificationStatus: row.verification_status,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}

export default EducationRepository;
