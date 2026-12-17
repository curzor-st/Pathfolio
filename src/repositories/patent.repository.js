import { supabase, supabaseAdmin } from '../config/supabase.js';
import { Tables } from '../models/tables.js';
import { logger } from '../config/logger.js';

export class PatentRepository {
  static async findByProfileId(profileId, filters = {}, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    let query = client
      .from(Tables.PATENTS)
      .select('*')
      .eq('profile_id', profileId)
      .order('filing_date', { ascending: false });

    if (filters.isPrivate !== undefined) {
      query = query.eq('is_private', !!filters.isPrivate);
    }
    if (filters.verificationStatus) {
      query = query.eq('verification_status', filters.verificationStatus);
    }

    const { data, error } = await query;
    if (error) {
      logger.error({ err: error.message, profileId }, 'Error fetching patents');
      throw error;
    }
    return (data || []).map(this._normalize);
  }

  static async findById(id, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    const { data, error } = await client
      .from(Tables.PATENTS)
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      logger.error({ err: error.message, id }, 'Error fetching patent by id');
      throw error;
    }
    return data ? this._normalize(data) : null;
  }

  static async create(data, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    const inventorsStr = Array.isArray(data.inventors) ? data.inventors.join(', ') : data.inventors;

    const payload = {
      profile_id: data.profileId || data.profile_id,
      title: data.title.trim(),
      patent_office: data.patentOffice || 'USPTO / Global',
      application_number: data.patentNumber || data.applicationNumber,
      patent_number: data.patentNumber || null,
      status: data.status || 'applied',
      filing_date: data.filingDate || data.filing_date,
      grant_date: data.grantDate || data.grant_date || null,
      inventors: inventorsStr,
      patent_url: data.officialReference || data.official_reference || data.patent_url || null,
      official_reference: data.officialReference || data.official_reference || null,
      description: data.description || null,
      verification_status: 'pending',
      is_private: data.isPrivate !== undefined ? data.isPrivate : true,
    };

    const { data: created, error } = await client
      .from(Tables.PATENTS)
      .insert(payload)
      .select()
      .single();

    if (error) {
      logger.error({ err: error.message, data }, 'Error creating patent');
      throw error;
    }
    return this._normalize(created);
  }

  static async update(id, updateData, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    const payload = {};
    if (updateData.title !== undefined) payload.title = updateData.title.trim();
    if (updateData.inventors !== undefined) {
      payload.inventors = Array.isArray(updateData.inventors) ? updateData.inventors.join(', ') : updateData.inventors;
    }
    if (updateData.patentNumber !== undefined || updateData.applicationNumber !== undefined) {
      payload.application_number = updateData.patentNumber || updateData.applicationNumber;
      payload.patent_number = payload.application_number;
    }
    if (updateData.filingDate !== undefined || updateData.filing_date !== undefined) {
      payload.filing_date = updateData.filingDate || updateData.filing_date;
    }
    if (updateData.grantDate !== undefined || updateData.grant_date !== undefined) {
      payload.grant_date = updateData.grantDate || updateData.grant_date;
    }
    if (updateData.status !== undefined) payload.status = updateData.status;
    if (updateData.officialReference !== undefined || updateData.patent_url !== undefined) {
      payload.patent_url = updateData.officialReference || updateData.patent_url;
      payload.official_reference = payload.patent_url;
    }
    if (updateData.description !== undefined) payload.description = updateData.description;
    if (updateData.isPrivate !== undefined || updateData.is_private !== undefined) {
      payload.is_private = updateData.isPrivate !== undefined ? updateData.isPrivate : updateData.is_private;
    }
    if (updateData.verificationStatus !== undefined || updateData.verification_status !== undefined) {
      payload.verification_status = updateData.verificationStatus || updateData.verification_status;
    }
    payload.updated_at = new Date().toISOString();

    const { data, error } = await client
      .from(Tables.PATENTS)
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      logger.error({ err: error.message, id, updateData }, 'Error updating patent');
      throw error;
    }
    return this._normalize(data);
  }

  static async delete(id, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    const { error } = await client
      .from(Tables.PATENTS)
      .delete()
      .eq('id', id);

    if (error) {
      logger.error({ err: error.message, id }, 'Error deleting patent');
      throw error;
    }
    return true;
  }

  static _normalize(row) {
    if (!row) return null;
    const rawInventors = row.inventors || '';
    const inventorsArr = Array.isArray(rawInventors)
      ? rawInventors
      : rawInventors.split(',').map(i => i.trim()).filter(Boolean);

    return {
      id: row.id,
      profileId: row.profile_id,
      profile_id: row.profile_id,
      student: row.profile_id,
      title: row.title,
      inventors: inventorsArr,
      patentNumber: row.application_number || row.patent_number,
      filingDate: row.filing_date,
      grantDate: row.grant_date,
      status: row.status,
      officialReference: row.official_reference || row.patent_url,
      description: row.description,
      verificationStatus: row.verification_status || 'pending',
      isPrivate: row.is_private !== undefined ? !!row.is_private : true,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}
export default PatentRepository;
