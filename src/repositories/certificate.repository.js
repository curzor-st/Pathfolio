import { supabase, supabaseAdmin } from '../config/supabase.js';
import { Tables } from '../models/tables.js';
import { logger } from '../config/logger.js';

export class CertificateRepository {
  static async findByProfileId(profileId, filters = {}, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    let query = client
      .from(Tables.CERTIFICATES)
      .select('*')
      .eq('profile_id', profileId)
      .order('issue_date', { ascending: false });

    if (filters.isPrivate !== undefined) {
      query = query.eq('is_private', !!filters.isPrivate);
    }
    if (filters.verificationStatus) {
      query = query.eq('verification_status', filters.verificationStatus);
    }

    const { data, error } = await query;
    if (error) {
      logger.error({ err: error.message, profileId }, 'Error fetching certificates by profile_id');
      throw error;
    }
    return (data || []).map(this._normalize);
  }

  static async findById(id, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    const { data, error } = await client
      .from(Tables.CERTIFICATES)
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      logger.error({ err: error.message, id }, 'Error fetching certificate by id');
      throw error;
    }
    return data ? this._normalize(data) : null;
  }

  static async create(certData, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    const payload = {
      profile_id: certData.profileId || certData.profile_id,
      title: certData.title.trim(),
      issuing_organization: certData.issuer || certData.issuingOrganization || certData.issuing_organization,
      issue_date: certData.issueDate || certData.issue_date,
      expiration_date: certData.expirationDate || certData.expiration_date || null,
      does_not_expire: certData.doesNotExpire !== undefined ? certData.doesNotExpire : !!certData.does_not_expire,
      credential_id: certData.credentialId || certData.credential_id || null,
      credential_url: certData.credentialUrl || certData.credential_url || null,
      document_reference: certData.documentReference || certData.document_reference || null,
      verification_status: 'pending', // always start as pending
      is_private: certData.isPrivate !== undefined ? certData.isPrivate : true,
    };

    const { data, error } = await client
      .from(Tables.CERTIFICATES)
      .insert(payload)
      .select()
      .single();

    if (error) {
      logger.error({ err: error.message, certData }, 'Error creating certificate');
      throw error;
    }
    return this._normalize(data);
  }

  static async update(id, updateData, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    const payload = {};
    if (updateData.title !== undefined) payload.title = updateData.title.trim();
    if (updateData.issuer !== undefined || updateData.issuingOrganization !== undefined) {
      payload.issuing_organization = updateData.issuer || updateData.issuingOrganization;
    }
    if (updateData.issueDate !== undefined || updateData.issue_date !== undefined) {
      payload.issue_date = updateData.issueDate || updateData.issue_date;
    }
    if (updateData.expirationDate !== undefined || updateData.expiration_date !== undefined) {
      payload.expiration_date = updateData.expirationDate || updateData.expiration_date;
    }
    if (updateData.doesNotExpire !== undefined || updateData.does_not_expire !== undefined) {
      payload.does_not_expire = updateData.doesNotExpire !== undefined ? updateData.doesNotExpire : updateData.does_not_expire;
    }
    if (updateData.credentialId !== undefined || updateData.credential_id !== undefined) {
      payload.credential_id = updateData.credentialId || updateData.credential_id;
    }
    if (updateData.credentialUrl !== undefined || updateData.credential_url !== undefined) {
      payload.credential_url = updateData.credentialUrl || updateData.credential_url;
    }
    if (updateData.documentReference !== undefined || updateData.document_reference !== undefined) {
      payload.document_reference = updateData.documentReference || updateData.document_reference;
    }
    if (updateData.isPrivate !== undefined || updateData.is_private !== undefined) {
      payload.is_private = updateData.isPrivate !== undefined ? updateData.isPrivate : updateData.is_private;
    }
    if (updateData.verificationStatus !== undefined || updateData.verification_status !== undefined) {
      payload.verification_status = updateData.verificationStatus || updateData.verification_status;
    }
    payload.updated_at = new Date().toISOString();

    const { data, error } = await client
      .from(Tables.CERTIFICATES)
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      logger.error({ err: error.message, id, updateData }, 'Error updating certificate');
      throw error;
    }
    return this._normalize(data);
  }

  static async delete(id, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    const { error } = await client
      .from(Tables.CERTIFICATES)
      .delete()
      .eq('id', id);

    if (error) {
      logger.error({ err: error.message, id }, 'Error deleting certificate');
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
      issuer: row.issuing_organization,
      issuingOrganization: row.issuing_organization,
      issueDate: row.issue_date,
      expirationDate: row.expiration_date,
      doesNotExpire: !!row.does_not_expire,
      credentialId: row.credential_id,
      credentialUrl: row.credential_url,
      documentReference: row.document_reference,
      verificationStatus: row.verification_status || 'pending',
      isPrivate: row.is_private !== undefined ? !!row.is_private : true,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}
export default CertificateRepository;
