import { supabase, supabaseAdmin } from '../config/supabase.js';
import { Tables } from '../models/tables.js';
import { logger } from '../config/logger.js';

export class InternshipRepository {
  static async findByProfileId(profileId, filters = {}, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    let query = client
      .from(Tables.INTERNSHIPS)
      .select('*')
      .eq('profile_id', profileId)
      .order('start_date', { ascending: false });

    if (filters.isPrivate !== undefined) {
      query = query.eq('is_private', !!filters.isPrivate);
    }
    if (filters.verificationStatus) {
      query = query.eq('verification_status', filters.verificationStatus);
    }

    const { data, error } = await query;
    if (error) {
      logger.error({ err: error.message, profileId }, 'Error fetching internships');
      throw error;
    }
    return (data || []).map(this._normalize);
  }

  static async findById(id, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    const { data, error } = await client
      .from(Tables.INTERNSHIPS)
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      logger.error({ err: error.message, id }, 'Error fetching internship by id');
      throw error;
    }
    return data ? this._normalize(data) : null;
  }

  static async create(internshipData, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    const payload = {
      profile_id: internshipData.profileId || internshipData.profile_id,
      company_name: internshipData.company || internshipData.companyName,
      role_title: internshipData.role || internshipData.roleTitle,
      description: internshipData.description,
      start_date: internshipData.startDate || internshipData.start_date,
      end_date: internshipData.endDate || internshipData.end_date || null,
      is_current: internshipData.isCurrent !== undefined ? internshipData.isCurrent : !!internshipData.is_current,
      skills_gained: internshipData.skillsGained || internshipData.skills_gained || [],
      location: internshipData.location || null,
      certificate_url: internshipData.certificateUrl || null,
      verification_status: 'pending',
      is_private: internshipData.isPrivate !== undefined ? internshipData.isPrivate : true,
    };

    const { data, error } = await client
      .from(Tables.INTERNSHIPS)
      .insert(payload)
      .select()
      .single();

    if (error) {
      logger.error({ err: error.message, internshipData }, 'Error creating internship');
      throw error;
    }
    return this._normalize(data);
  }

  static async update(id, updateData, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    const payload = {};
    if (updateData.company !== undefined || updateData.companyName !== undefined) {
      payload.company_name = updateData.company || updateData.companyName;
    }
    if (updateData.role !== undefined || updateData.roleTitle !== undefined) {
      payload.role_title = updateData.role || updateData.roleTitle;
    }
    if (updateData.description !== undefined) payload.description = updateData.description;
    if (updateData.startDate !== undefined || updateData.start_date !== undefined) {
      payload.start_date = updateData.startDate || updateData.start_date;
    }
    if (updateData.endDate !== undefined || updateData.end_date !== undefined) {
      payload.end_date = updateData.endDate || updateData.end_date;
    }
    if (updateData.isCurrent !== undefined || updateData.is_current !== undefined) {
      payload.is_current = updateData.isCurrent !== undefined ? updateData.isCurrent : updateData.is_current;
    }
    if (updateData.skillsGained !== undefined || updateData.skills_gained !== undefined) {
      payload.skills_gained = updateData.skillsGained || updateData.skills_gained;
    }
    if (updateData.location !== undefined) payload.location = updateData.location;
    if (updateData.certificateUrl !== undefined) payload.certificate_url = updateData.certificateUrl;
    if (updateData.isPrivate !== undefined || updateData.is_private !== undefined) {
      payload.is_private = updateData.isPrivate !== undefined ? updateData.isPrivate : updateData.is_private;
    }
    if (updateData.verificationStatus !== undefined || updateData.verification_status !== undefined) {
      payload.verification_status = updateData.verificationStatus || updateData.verification_status;
    }
    payload.updated_at = new Date().toISOString();

    const { data, error } = await client
      .from(Tables.INTERNSHIPS)
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      logger.error({ err: error.message, id, updateData }, 'Error updating internship');
      throw error;
    }
    return this._normalize(data);
  }

  static async delete(id, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    const { error } = await client
      .from(Tables.INTERNSHIPS)
      .delete()
      .eq('id', id);

    if (error) {
      logger.error({ err: error.message, id }, 'Error deleting internship');
      throw error;
    }
    return true;
  }

  static _normalize(row) {
    if (!row) return null;
    return {
      id: row.id,
      profileId: row.profile_id,
      profile_id: row.profile_id,
      student: row.profile_id,
      company: row.company_name,
      companyName: row.company_name,
      role: row.role_title,
      roleTitle: row.role_title,
      description: row.description,
      startDate: row.start_date,
      endDate: row.end_date,
      isCurrent: !!row.is_current,
      skillsGained: row.skills_gained || [],
      location: row.location,
      certificateUrl: row.certificate_url,
      verificationStatus: row.verification_status || 'pending',
      isPrivate: row.is_private !== undefined ? !!row.is_private : true,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}
export default InternshipRepository;
