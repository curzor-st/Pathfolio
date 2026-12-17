import { supabase, supabaseAdmin } from '../config/supabase.js';
import { Tables } from '../models/tables.js';
import { logger } from '../config/logger.js';
import { Skill } from '../models/skill.model.js';

export class SkillRepository {
  /**
   * Find all skills belonging to a student profile
   * @param {string} profileId
   * @param {object} [filters={}]
   * @param {boolean} [useAdmin=false]
   */
  static async findByProfileId(profileId, filters = {}, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    let query = client
      .from(Tables.SKILLS)
      .select('*')
      .eq('profile_id', profileId)
      .order('created_at', { ascending: false });

    if (filters.category) {
      query = query.eq('category', filters.category.toLowerCase());
    }

    if (filters.proficiencyLevel) {
      query = query.eq('proficiency_level', filters.proficiencyLevel.toLowerCase());
    }

    const { data, error } = await query;

    if (error) {
      logger.error({ err: error.message, profileId }, 'Error fetching skills by profile_id');
      throw error;
    }

    return data || [];
  }

  /**
   * Find single skill by its unique ID
   * @param {string} id
   * @param {boolean} [useAdmin=false]
   */
  static async findById(id, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    const { data, error } = await client
      .from(Tables.SKILLS)
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      logger.error({ err: error.message, id }, 'Error fetching skill by id');
      throw error;
    }

    return data;
  }

  /**
   * Find skill by name for a specific student to check duplicates
   * @param {string} profileId
   * @param {string} name
   * @param {boolean} [useAdmin=false]
   */
  static async findByNameAndProfile(profileId, name, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    const { data, error } = await client
      .from(Tables.SKILLS)
      .select('*')
      .eq('profile_id', profileId)
      .ilike('name', name.trim())
      .maybeSingle();

    if (error) {
      logger.error({ err: error.message, profileId, name }, 'Error fetching skill by name and profile');
      throw error;
    }

    return data;
  }

  /**
   * Create a new skill record
   * @param {object} skillData
   * @param {boolean} [useAdmin=false]
   */
  static async create(skillData, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    const { data, error } = await client
      .from(Tables.SKILLS)
      .insert({
        profile_id: skillData.profileId || skillData.profile_id,
        name: skillData.name.trim(),
        category: skillData.category.toLowerCase(),
        proficiency_level: skillData.proficiencyLevel || skillData.proficiency_level || 'intermediate',
        years_of_experience: skillData.yearsOfExperience !== undefined ? skillData.yearsOfExperience : (skillData.years_of_experience || null),
        ...(skillData.proficiencyScore !== undefined ? { proficiency_score: skillData.proficiencyScore } : {}),
      })
      .select()
      .single();

    if (error) {
      logger.error({ err: error.message, skillData }, 'Error creating skill record');
      throw error;
    }

    return data;
  }

  /**
   * Update an existing skill
   * @param {string} id
   * @param {object} updateData
   * @param {boolean} [useAdmin=false]
   */
  static async update(id, updateData, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;

    const payload = {};
    if (updateData.name !== undefined) payload.name = updateData.name.trim();
    if (updateData.category !== undefined) payload.category = updateData.category.toLowerCase();
    if (updateData.proficiencyLevel !== undefined || updateData.proficiency_level !== undefined) {
      payload.proficiency_level = (updateData.proficiencyLevel || updateData.proficiency_level).toLowerCase();
    }
    if (updateData.yearsOfExperience !== undefined || updateData.years_of_experience !== undefined) {
      payload.years_of_experience = updateData.yearsOfExperience !== undefined ? updateData.yearsOfExperience : updateData.years_of_experience;
    }
    if (updateData.proficiencyScore !== undefined && updateData.proficiencyScore !== null) {
      payload.proficiency_score = updateData.proficiencyScore;
    }
    payload.updated_at = new Date().toISOString();

    const { data, error } = await client
      .from(Tables.SKILLS)
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      logger.error({ err: error.message, id, updateData }, 'Error updating skill record');
      throw error;
    }

    return data;
  }

  /**
   * Delete skill by ID
   * @param {string} id
   * @param {boolean} [useAdmin=false]
   */
  static async delete(id, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    const { error } = await client
      .from(Tables.SKILLS)
      .delete()
      .eq('id', id);

    if (error) {
      logger.error({ err: error.message, id }, 'Error deleting skill record');
      throw error;
    }

    return true;
  }
}
export default SkillRepository;
