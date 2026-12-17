import { supabase, supabaseAdmin } from '../config/supabase.js';
import { Tables } from '../models/tables.js';
import { logger } from '../config/logger.js';

export class AchievementRepository {
  static async findByProfileId(profileId, filters = {}, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    let query = client
      .from(Tables.ACHIEVEMENTS)
      .select('*')
      .eq('profile_id', profileId)
      .order('date_awarded', { ascending: false });

    if (filters.isPrivate !== undefined) {
      query = query.eq('is_private', !!filters.isPrivate);
    }
    if (filters.verificationStatus) {
      query = query.eq('verification_status', filters.verificationStatus);
    }

    const { data, error } = await query;
    if (error) {
      logger.error({ err: error.message, profileId }, 'Error fetching achievements');
      throw error;
    }
    return (data || []).map(this._normalize);
  }

  static async findById(id, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    const { data, error } = await client
      .from(Tables.ACHIEVEMENTS)
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      logger.error({ err: error.message, id }, 'Error fetching achievement by id');
      throw error;
    }
    return data ? this._normalize(data) : null;
  }

  static async create(data, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    const payload = {
      profile_id: data.profileId || data.profile_id,
      title: data.title.trim(),
      description: data.description,
      issuer: data.organization || data.issuer,
      date_awarded: data.date || data.dateAwarded,
      evidence_reference: data.evidenceReference || data.evidence_reference || data.proof_url || null,
      proof_url: data.evidenceReference || data.proof_url || null,
      verification_status: 'pending',
      is_private: data.isPrivate !== undefined ? data.isPrivate : true,
    };

    const { data: created, error } = await client
      .from(Tables.ACHIEVEMENTS)
      .insert(payload)
      .select()
      .single();

    if (error) {
      logger.error({ err: error.message, data }, 'Error creating achievement');
      throw error;
    }
    return this._normalize(created);
  }

  static async update(id, updateData, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    const payload = {};
    if (updateData.title !== undefined) payload.title = updateData.title.trim();
    if (updateData.description !== undefined) payload.description = updateData.description;
    if (updateData.organization !== undefined || updateData.issuer !== undefined) {
      payload.issuer = updateData.organization || updateData.issuer;
    }
    if (updateData.date !== undefined || updateData.dateAwarded !== undefined) {
      payload.date_awarded = updateData.date || updateData.dateAwarded;
    }
    if (updateData.evidenceReference !== undefined || updateData.proof_url !== undefined) {
      payload.evidence_reference = updateData.evidenceReference || updateData.proof_url;
      payload.proof_url = payload.evidence_reference;
    }
    if (updateData.isPrivate !== undefined || updateData.is_private !== undefined) {
      payload.is_private = updateData.isPrivate !== undefined ? updateData.isPrivate : updateData.is_private;
    }
    if (updateData.verificationStatus !== undefined || updateData.verification_status !== undefined) {
      payload.verification_status = updateData.verificationStatus || updateData.verification_status;
    }
    payload.updated_at = new Date().toISOString();

    const { data, error } = await client
      .from(Tables.ACHIEVEMENTS)
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      logger.error({ err: error.message, id, updateData }, 'Error updating achievement');
      throw error;
    }
    return this._normalize(data);
  }

  static async delete(id, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    const { error } = await client
      .from(Tables.ACHIEVEMENTS)
      .delete()
      .eq('id', id);

    if (error) {
      logger.error({ err: error.message, id }, 'Error deleting achievement');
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
      title: row.title,
      description: row.description,
      organization: row.issuer,
      issuer: row.issuer,
      date: row.date_awarded,
      dateAwarded: row.date_awarded,
      evidenceReference: row.evidence_reference || row.proof_url,
      verificationStatus: row.verification_status || 'pending',
      isPrivate: row.is_private !== undefined ? !!row.is_private : true,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}
export default AchievementRepository;
