import { supabase, supabaseAdmin } from '../config/supabase.js';
import { StorageTables } from '../constants/storage.js';
import { logger } from '../config/logger.js';
import { env } from '../config/env.js';

export class FileRepository {
  /**
   * Insert a new file reference and metadata record into PostgreSQL
   *
   * @param {object} recordData
   * @param {boolean} [useAdmin=true]
   */
  static async create(recordData, useAdmin = true) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;

    const payload = {
      user_id: recordData.userId || recordData.user_id,
      profile_id: recordData.profileId || recordData.profile_id || null,
      bucket: recordData.bucket,
      storage_path: recordData.storagePath || recordData.storage_path,
      file_name: recordData.fileName || recordData.file_name,
      original_name: recordData.originalName || recordData.original_name,
      mime_type: recordData.mimeType || recordData.mime_type,
      size_bytes: recordData.sizeBytes || recordData.size_bytes || recordData.size,
      is_private: recordData.isPrivate !== undefined ? !!recordData.isPrivate : !!recordData.is_private,
      public_url: recordData.publicUrl || recordData.public_url || null,
      entity_type: recordData.entityType || recordData.entity_type || 'general',
      entity_id: recordData.entityId || recordData.entity_id || null,
      metadata: recordData.metadata || {},
    };

    const { data, error } = await client
      .from(StorageTables.FILE_RECORDS)
      .insert(payload)
      .select()
      .single();

    if (error) {
      logger.error({ err: error.message, recordData }, 'Error creating file_records entry');
      throw error;
    }

    return this._normalize(data);
  }

  /**
   * Find a file record by primary key UUID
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
      .from(StorageTables.FILE_RECORDS)
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      logger.error({ err: error.message, id }, 'Error finding file record by id');
      throw error;
    }

    return data ? this._normalize(data) : null;
  }

  /**
   * Find a file record by bucket and storage path
   *
   * @param {string} bucket
   * @param {string} storagePath
   * @param {boolean} [useAdmin=false]
   */
  static async findByStoragePath(bucket, storagePath, useAdmin = false) {
    if (env.SUPABASE_URL.includes('placeholder') || env.SUPABASE_URL.includes('dummy')) {
      return null;
    }

    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;

    const { data, error } = await client
      .from(StorageTables.FILE_RECORDS)
      .select('*')
      .eq('bucket', bucket)
      .eq('storage_path', storagePath)
      .maybeSingle();

    if (error) {
      logger.error({ err: error.message, bucket, storagePath }, 'Error finding file record by storage path');
      throw error;
    }

    return data ? this._normalize(data) : null;
  }

  /**
   * Find file records by user ID
   *
   * @param {string} userId
   * @param {object} [filters={}]
   * @param {boolean} [useAdmin=false]
   */
  static async findByUserId(userId, filters = {}, useAdmin = false) {
    if (env.SUPABASE_URL.includes('placeholder') || env.SUPABASE_URL.includes('dummy')) {
      return [];
    }

    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;

    let query = client
      .from(StorageTables.FILE_RECORDS)
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (filters.bucket) {
      query = query.eq('bucket', filters.bucket);
    }
    if (filters.entityType) {
      query = query.eq('entity_type', filters.entityType);
    }
    if (filters.isPrivate !== undefined) {
      query = query.eq('is_private', !!filters.isPrivate);
    }

    const { data, error } = await query;

    if (error) {
      logger.error({ err: error.message, userId }, 'Error finding file records by user_id');
      throw error;
    }

    return (data || []).map(this._normalize);
  }

  /**
   * Delete file record by primary key UUID
   *
   * @param {string} id
   * @param {boolean} [useAdmin=true]
   */
  static async delete(id, useAdmin = true) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;

    const { error } = await client
      .from(StorageTables.FILE_RECORDS)
      .delete()
      .eq('id', id);

    if (error) {
      logger.error({ err: error.message, id }, 'Error deleting file record');
      throw error;
    }

    return true;
  }

  /**
   * Delete file record by bucket and storage path
   *
   * @param {string} bucket
   * @param {string} storagePath
   * @param {boolean} [useAdmin=true]
   */
  static async deleteByStoragePath(bucket, storagePath, useAdmin = true) {
    const client = useAdmin && supabaseAdmin ? supabaseAdmin : supabase;

    const { error } = await client
      .from(StorageTables.FILE_RECORDS)
      .delete()
      .eq('bucket', bucket)
      .eq('storage_path', storagePath);

    if (error) {
      logger.error({ err: error.message, bucket, storagePath }, 'Error deleting file record by path');
      throw error;
    }

    return true;
  }

  static _normalize(row) {
    if (!row) return null;
    return {
      id: row.id,
      userId: row.user_id,
      user_id: row.user_id,
      profileId: row.profile_id,
      profile_id: row.profile_id,
      bucket: row.bucket,
      storagePath: row.storage_path,
      storage_path: row.storage_path,
      fileName: row.file_name,
      file_name: row.file_name,
      originalName: row.original_name,
      original_name: row.original_name,
      mimeType: row.mime_type,
      mime_type: row.mime_type,
      sizeBytes: Number(row.size_bytes),
      size_bytes: Number(row.size_bytes),
      isPrivate: !!row.is_private,
      is_private: !!row.is_private,
      publicUrl: row.public_url,
      public_url: row.public_url,
      entityType: row.entity_type,
      entity_type: row.entity_type,
      entityId: row.entity_id,
      entity_id: row.entity_id,
      metadata: row.metadata || {},
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}

export default FileRepository;
