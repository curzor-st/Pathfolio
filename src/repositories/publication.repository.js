import { supabase, supabaseAdmin } from '../config/supabase.js';
import { Tables } from '../models/tables.js';
import { logger } from '../config/logger.js';

export class PublicationRepository {
  static async findByProfileId(profileId, filters = {}, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    let query = client
      .from(Tables.PUBLICATIONS)
      .select('*')
      .eq('profile_id', profileId)
      .order('publication_date', { ascending: false });

    if (filters.isPrivate !== undefined) {
      query = query.eq('is_private', !!filters.isPrivate);
    }
    if (filters.verificationStatus) {
      query = query.eq('verification_status', filters.verificationStatus);
    }

    const { data, error } = await query;
    if (error) {
      logger.error({ err: error.message, profileId }, 'Error fetching publications');
      throw error;
    }
    return (data || []).map(this._normalize);
  }

  static async findById(id, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    const { data, error } = await client
      .from(Tables.PUBLICATIONS)
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      logger.error({ err: error.message, id }, 'Error fetching publication by id');
      throw error;
    }
    return data ? this._normalize(data) : null;
  }

  static async create(data, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    const authorsStr = Array.isArray(data.authors) ? data.authors.join(', ') : data.authors;

    const payload = {
      profile_id: data.profileId || data.profile_id,
      title: data.title.trim(),
      authors: authorsStr,
      publisher_or_journal: data.venue || data.publisher,
      venue: data.venue || data.publisher,
      publication_date: data.date || data.publicationDate,
      doi_or_issn: data.doiUrl || data.doi || null,
      publication_url: data.doiUrl || data.publicationUrl || null,
      abstract: data.abstract || null,
      verification_status: 'pending',
      is_private: data.isPrivate !== undefined ? data.isPrivate : true,
    };

    const { data: created, error } = await client
      .from(Tables.PUBLICATIONS)
      .insert(payload)
      .select()
      .single();

    if (error) {
      logger.error({ err: error.message, data }, 'Error creating publication');
      throw error;
    }
    return this._normalize(created);
  }

  static async update(id, updateData, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    const payload = {};
    if (updateData.title !== undefined) payload.title = updateData.title.trim();
    if (updateData.authors !== undefined) {
      payload.authors = Array.isArray(updateData.authors) ? updateData.authors.join(', ') : updateData.authors;
    }
    if (updateData.venue !== undefined || updateData.publisher !== undefined) {
      payload.publisher_or_journal = updateData.venue || updateData.publisher;
      payload.venue = payload.publisher_or_journal;
    }
    if (updateData.date !== undefined || updateData.publicationDate !== undefined) {
      payload.publication_date = updateData.date || updateData.publicationDate;
    }
    if (updateData.doiUrl !== undefined || updateData.doi !== undefined) {
      payload.doi_or_issn = updateData.doiUrl || updateData.doi;
      payload.publication_url = payload.doi_or_issn;
    }
    if (updateData.abstract !== undefined) payload.abstract = updateData.abstract;
    if (updateData.isPrivate !== undefined || updateData.is_private !== undefined) {
      payload.is_private = updateData.isPrivate !== undefined ? updateData.isPrivate : updateData.is_private;
    }
    if (updateData.verificationStatus !== undefined || updateData.verification_status !== undefined) {
      payload.verification_status = updateData.verificationStatus || updateData.verification_status;
    }
    payload.updated_at = new Date().toISOString();

    const { data, error } = await client
      .from(Tables.PUBLICATIONS)
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      logger.error({ err: error.message, id, updateData }, 'Error updating publication');
      throw error;
    }
    return this._normalize(data);
  }

  static async delete(id, useAdmin = false) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;
    const { error } = await client
      .from(Tables.PUBLICATIONS)
      .delete()
      .eq('id', id);

    if (error) {
      logger.error({ err: error.message, id }, 'Error deleting publication');
      throw error;
    }
    return true;
  }

  static _normalize(row) {
    if (!row) return null;
    const rawAuthors = row.authors || '';
    const authorsArr = Array.isArray(rawAuthors)
      ? rawAuthors
      : rawAuthors.split(',').map(a => a.trim()).filter(Boolean);

    return {
      id: row.id,
      profileId: row.profile_id,
      profile_id: row.profile_id,
      student: row.profile_id,
      title: row.title,
      authors: authorsArr,
      venue: row.venue || row.publisher_or_journal,
      publisher: row.publisher_or_journal,
      date: row.publication_date,
      publicationDate: row.publication_date,
      doiUrl: row.doi_or_issn || row.publication_url,
      abstract: row.abstract,
      verificationStatus: row.verification_status || 'pending',
      isPrivate: row.is_private !== undefined ? !!row.is_private : true,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}
export default PublicationRepository;
